import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { call, endpoints, login, logout, readReply, status, tools } from "../skills/linktoclimb-seo/scripts/connect.mjs";

const script = fileURLToPath(new URL("../skills/linktoclimb-seo/scripts/connect.mjs", import.meta.url));
let server, origin, env, dir, seen, valid, refresh, challenge, answers;

// A stand-in for LinkToClimb: single-use refresh tokens, PKCE and event-stream replies like the real server.
before(async () => {
  server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const url = new URL(req.url, origin);
    const json = (code, value) => res.writeHead(code, { "content-type": "application/json" }).end(JSON.stringify(value));
    const issue = () => {
      const n = ++seen.issued;
      valid = `access-${n}`;
      refresh = `refresh-${n}`;
      json(200, { access_token: valid, refresh_token: refresh, expires_in: 3600, scope: "account:read marketplace:read marketplace:write offline_access" });
    };
    if (url.pathname.endsWith("/register")) {
      seen.registered.push(JSON.parse(body));
      return json(201, { client_id: "client-1" });
    }
    if (url.pathname.endsWith("/revoke")) return (seen.revoked = new URLSearchParams(body).get("token")), json(200, {});
    if (url.pathname.endsWith("/token")) {
      const form = new URLSearchParams(body);
      if (form.get("grant_type") === "authorization_code") {
        const proof = createHash("sha256").update(form.get("code_verifier")).digest("base64url");
        return proof === challenge && form.get("code") === "good" ? issue() : json(400, {});
      }
      if (form.get("refresh_token") !== refresh) return json(400, { error: "invalid_grant" });
      refresh = null;
      await new Promise((r) => setTimeout(r, 50));
      return issue();
    }
    if (req.headers.authorization !== `Bearer ${valid}`) return json(401, {});
    const message = JSON.parse(body);
    if (message.method === "notifications/initialized") return res.writeHead(202).end();
    seen.methods.push(message.method);
    const result = {
      initialize: { protocolVersion: "2025-11-25" },
      "tools/list": { tools: [{ name: "get_account", title: "Account", description: "Reads it", inputSchema: { type: "object" } }] },
      "tools/call": answers[message.params?.name]?.(message.params.arguments),
    }[message.method];
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end(`event: message\ndata: ${JSON.stringify({ jsonrpc: "2.0", id: message.id, result })}\n\n`);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  origin = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(async (t) => {
  dir = await mkdtemp(join(tmpdir(), "ltc-connect-"));
  t.after?.(() => rm(dir, { recursive: true, force: true }));
  seen = { registered: [], methods: [], issued: 0, revoked: null };
  valid = refresh = challenge = null;
  answers = {
    get_account: () => ({ structuredContent: { account: { name: "Garden" } }, content: [] }),
    echo: (args) => ({ structuredContent: args, content: [] }),
    refuse: () => ({ isError: true, structuredContent: { code: "assessment_not_approved" }, content: [] }),
  };
  env = { LINKTOCLIMB_TEST_MCP_URL: `${origin}/mcp`, LINKTOCLIMB_TEST_AUTH_ORIGIN: origin, LINKTOCLIMB_CONFIG_DIR: dir };
});

const approve = (change = (q) => q) => async (href) => {
  const q = new URL(href).searchParams;
  challenge = q.get("code_challenge");
  seen.authorize = q;
  const back = new URL(q.get("redirect_uri"));
  back.search = new URLSearchParams(change({ code: "good", state: q.get("state"), iss: `${origin}/api/auth` }));
  seen.page = await fetch(back);
  return true;
};
const signIn = (options = {}) => login({ env, browser: approve(), say: () => {}, ...options });
const saved = async () => JSON.parse(await readFile(join(dir, "connection.json"), "utf8"));

test("one approval covers every permission and the tools work straight away", async () => {
  assert.deepEqual(await status(env), { connected: false, next_action: "login" });
  const result = await signIn();
  assert.equal(seen.authorize.get("scope"), "account:read marketplace:read marketplace:write offline_access");
  assert.equal(seen.authorize.get("code_challenge_method"), "S256");
  assert.deepEqual(result.permissions, seen.authorize.get("scope").split(" "));
  assert.equal((await status(env)).account.name, "Garden");
  assert.deepEqual(await call("echo", { note: "it's “fine”; $(x)" }, env), { ok: true, value: { note: "it's “fine”; $(x)" } });
  assert.equal((await call("refuse", {}, env)).ok, false);
  assert.equal((await tools(undefined, env))[0].name, "get_account");
  assert.deepEqual((await tools("get_account", env)).input, { type: "object" });
});

test("the sign-in is private to this user and never printed", { skip: process.platform === "win32" }, async () => {
  const lines = [];
  const result = await signIn({ say: (line) => lines.push(line) });
  assert.equal((await stat(join(dir, "connection.json"))).mode & 0o777, 0o600);
  assert.doesNotMatch(JSON.stringify(result) + lines.join(), /access-|refresh-|code_challenge/);
});

test("a forged or declined answer never connects", async () => {
  await assert.rejects(signIn({ browser: approve((q) => ({ ...q, state: "other" })), wait: 100 }), { code: "sign_in_timeout" });
  await assert.rejects(signIn({ browser: approve((q) => ({ ...q, iss: "https://evil.example" })), wait: 100 }), { code: "sign_in_timeout" });
  await assert.rejects(signIn({ browser: approve(({ state }) => ({ error: "access_denied", state })) }), { code: "sign_in_declined" });
  assert.equal((await status(env)).connected, false);
});

test("commands running together refresh an expired sign-in once", async () => {
  await signIn();
  const { writeFile } = await import("node:fs/promises");
  await writeFile(join(dir, "connection.json"), JSON.stringify({ ...(await saved()), expires_at: 0 }));
  const all = await Promise.all([1, 2, 3, 4].map((n) => call("echo", { n }, env)));
  assert.ok(all.every((r) => r.ok));
  assert.equal(seen.issued, 2);
});

test("a refused token is refreshed, and a revoked sign-in asks to sign in again", async () => {
  await signIn();
  valid = "rotated";
  assert.equal((await call("echo", {}, env)).ok, true);
  valid = refresh = "revoked";
  await assert.rejects(call("echo", {}, env), { code: "sign_in_required", nextAction: "login" });
});

test("signing in again keeps one connection, and logout revokes it", async () => {
  await signIn();
  await signIn();
  assert.equal(seen.registered.length, 1);
  const { refresh_token } = await saved();
  assert.deepEqual(await logout(env), { connected: false, revoked: true });
  assert.equal(seen.revoked, refresh_token);
  assert.equal((await status(env)).connected, false);
});

test("the sign-in can only go to LinkToClimb", () => {
  assert.deepEqual(endpoints({}), { mcp: "https://mcp.linktoclimb.com/mcp", auth: "https://app.linktoclimb.com" });
  for (const url of ["https://evil.example/mcp", "http://127.0.0.1.evil.example/", "http://x@localhost/"])
    assert.throws(() => endpoints({ LINKTOCLIMB_TEST_MCP_URL: url, LINKTOCLIMB_TEST_AUTH_ORIGIN: url }), { code: "invalid_address" });
  assert.throws(() => endpoints({ LINKTOCLIMB_TEST_MCP_URL: "http://localhost:1/mcp" }), { code: "invalid_address" });
});

test("the command reads input from a pipe and reports refusals", async () => {
  await signIn();
  const run = (args, input) =>
    new Promise((resolve) => {
      const child = execFile(process.execPath, [script, ...args], { env: { ...process.env, ...env } }, (error, stdout, stderr) =>
        resolve({ code: error?.code ?? 0, stdout, stderr }),
      );
      child.stdin.end(input);
    });
  assert.deepEqual(JSON.parse((await run(["call", "echo", "--input", "-"], '{"a":"$HOME"}')).stdout), { a: "$HOME" });
  assert.equal((await run(["call", "refuse"], "")).code, 2);
  assert.equal(JSON.parse((await run(["call", "echo", "--input", "-"], "[1]")).stderr).code, "invalid_input");
  assert.equal(JSON.parse((await run(["call", "echo", '{"a":1}'], "")).stderr).code, "usage");
  // JSON passed straight to --input, a missing file and a folder each say what to do instead.
  for (const [source, words] of [
    ['{"secret":"value"}', /takes a file path, not the JSON itself/],
    [' [1]', /takes a file path, not the JSON itself/],
    ["no-such-file.json", /was not found/],
    [".", /could not be read/],
  ]) {
    const { code, stdout, stderr } = await run(["call", "echo", "--input", source], "");
    const failed = JSON.parse(stderr);
    assert.equal(code, 1);
    assert.equal(stdout, "");
    assert.equal(failed.code, "invalid_input");
    assert.match(failed.message, words);
    assert.match(failed.message, /--input file\.json, or pipe it in with --input -/);
    assert.doesNotMatch(stderr, /secret/);
  }
});

test("replies are read from JSON and event streams", () => {
  assert.equal(readReply('{"id":1,"result":2}', "application/json", 1), 2);
  assert.equal(readReply('data: {"method":"x"}\r\n\r\ndata: {"id":1,"result":3}\r\n\r\n', "text/event-stream; charset=utf-8", 1), 3);
  assert.throws(() => readReply('{"id":1,"error":{"message":"No"}}', "application/json", 1), { code: "request_refused" });
});
