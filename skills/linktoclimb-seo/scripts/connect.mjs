#!/usr/bin/env node
/**
 * Connects this computer to LinkToClimb and calls its tools from any chat that can run commands, so the user never
 * has to edit client settings or reload the chat. No dependencies. Needs Node 20 or later.
 *
 *   node connect.mjs status
 *   node connect.mjs login
 *   node connect.mjs tools [tool_name]
 *   node connect.mjs call <tool_name> [--input file.json | --input -]
 *   node connect.mjs logout
 *
 * The user signs in and approves access in their own browser (OAuth 2.1 with PKCE). The sign-in is kept in one file
 * that only this user can read, is sent to LinkToClimb alone and is never printed.
 */
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { chmod, mkdir, open, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { isCliEntry } from "./cli-entry.mjs";
import { page } from "./page.mjs";

const MCP_URL = "https://mcp.linktoclimb.com/mcp";
const AUTH_ORIGIN = "https://app.linktoclimb.com";
// Everything the exchange needs, so the user approves once. offline_access keeps them signed in.
const SCOPES = ["account:read", "marketplace:read", "marketplace:write", "offline_access"];
const PROTOCOL = "2025-11-25";
const LOGIN_MS = 10 * 60_000;
const CALL_MS = 90_000;
// One sign-in serves every agent on this computer, so it is not named after the one that happened to start it.
const CLIENT_NAME = "LinkToClimb skill";
const HEADERS = { "user-agent": "linktoclimb-seo-skill" };

export class ConnectError extends Error {
  constructor(code, message, nextAction) {
    super(message);
    this.code = code;
    this.nextAction = nextAction;
  }
}
const signInAgain = (message = "Sign in to LinkToClimb first.") => new ConnectError("sign_in_required", message, "login");
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Production addresses are fixed. Tests may point at this computer only, so a sign-in can never go elsewhere. */
export function endpoints(env = process.env) {
  if (!env.LINKTOCLIMB_TEST_MCP_URL && !env.LINKTOCLIMB_TEST_AUTH_ORIGIN) return { mcp: MCP_URL, auth: AUTH_ORIGIN };
  const local = [env.LINKTOCLIMB_TEST_MCP_URL, env.LINKTOCLIMB_TEST_AUTH_ORIGIN].every((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname) && !url.username;
    } catch {
      return false;
    }
  });
  if (!local) throw new ConnectError("invalid_address", "Test addresses must be on this computer.");
  return { mcp: env.LINKTOCLIMB_TEST_MCP_URL, auth: new URL(env.LINKTOCLIMB_TEST_AUTH_ORIGIN).origin };
}

export function storePath(env = process.env) {
  if (env.LINKTOCLIMB_CONFIG_DIR) return join(env.LINKTOCLIMB_CONFIG_DIR, "connection.json");
  const base =
    process.platform === "win32"
      ? (env.APPDATA ?? join(homedir(), "AppData", "Roaming"))
      : (env.XDG_CONFIG_HOME ?? join(homedir(), ".config"));
  return join(base, "linktoclimb", "connection.json");
}

async function load(file) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

async function save(file, value) {
  await mkdir(dirname(file), { recursive: true, mode: 0o700 });
  const draft = `${file}.${process.pid}.tmp`;
  await writeFile(draft, JSON.stringify(value, null, 2), { mode: 0o600 });
  await chmod(draft, 0o600);
  await rename(draft, file);
}

/** Refresh tokens work once, so two commands running together must take turns. */
async function locked(file, work) {
  const lock = `${file}.lock`;
  await mkdir(dirname(file), { recursive: true, mode: 0o700 });
  const deadline = Date.now() + 45_000;
  for (;;) {
    try {
      await (await open(lock, "wx", 0o600)).close();
      break;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      const age = await stat(lock).then((s) => Date.now() - s.mtimeMs, () => 0);
      if (age > 40_000) await rm(lock, { force: true });
      else if (Date.now() > deadline) throw new ConnectError("busy", "Another LinkToClimb command is still running. Try again.");
      else await sleep(100);
    }
  }
  try {
    return await work();
  } finally {
    await rm(lock, { force: true });
  }
}

async function request(url, init = {}, timeout = 30_000) {
  try {
    return await fetch(url, {
      ...init,
      headers: { ...HEADERS, ...init.headers },
      redirect: "error",
      signal: AbortSignal.timeout(timeout),
    });
  } catch (error) {
    throw new ConnectError(
      "network_error",
      error.name === "TimeoutError"
        ? "LinkToClimb did not answer in time. For an action, check whether it happened before trying again."
        : "LinkToClimb could not be reached. Check the internet connection and whether this app may use the network.",
    );
  }
}

const post = (url, fields) =>
  request(url, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams(fields),
  });

function toConnection(client, token, previous = {}) {
  return {
    client,
    access_token: token.access_token,
    refresh_token: token.refresh_token ?? previous.refresh_token ?? null,
    scope: token.scope ?? previous.scope ?? SCOPES.join(" "),
    expires_at: Date.now() + Number(token.expires_in ?? 3600) * 1000,
  };
}

function listen(server, port) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      server.off("error", reject);
      resolve(server.address().port);
    });
  });
}

function openBrowser(url) {
  const [command, args] =
    process.platform === "darwin"
      ? ["open", [url]]
      : process.platform === "win32"
        ? ["rundll32", ["url.dll,FileProtocolHandler", url]]
        : ["xdg-open", [url]];
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: "ignore", detached: true });
    child.once("error", () => resolve(false));
    child.once("exit", (code) => resolve(code === 0));
    // Some Linux openers stay running with the browser.
    setTimeout(() => resolve(true), 3000).unref();
    child.unref();
  });
}

export async function login({ env = process.env, browser = openBrowser, say = console.log, wait = LOGIN_MS } = {}) {
  const { mcp, auth } = endpoints(env);
  const file = storePath(env);
  const before = await load(file);
  const issuer = `${auth}/api/auth`;
  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  let finish;
  const answer = new Promise((resolve) => {
    finish = resolve;
  });
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const reply = (status, title, text, options) =>
      res
        .writeHead(status, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer", connection: "close" })
        .end(page(title, text, options));
    if (url.pathname !== "/callback") return reply(404, "Not found", "This page is only used while signing in.");
    // Anything on this computer can call this address, so ignore answers that do not carry our own state.
    if (url.searchParams.get("state") !== state) return reply(400, "Sign-in not recognised", "Go back to your chat and start again.");
    const iss = url.searchParams.get("iss");
    if (iss && iss !== issuer) return reply(400, "Sign-in not recognised", "Go back to your chat and start again.");
    const code = url.searchParams.get("code");
    if (code) reply(200, "Agent connected", "You can close this tab and return to your chat to continue.", { success: true });
    else reply(200, "LinkToClimb was not connected", "Nothing changed. Go back to your chat to try again.");
    finish(code ? { code } : { denied: true });
  });

  // Keep one entry under AI Agents in the dashboard: reuse this computer's registration while its port is free.
  let client = before?.client?.auth === auth ? before.client : null;
  let port;
  try {
    port = await listen(server, client?.port ?? 0);
  } catch {
    client = null;
    port = await listen(server, 0);
  }
  const redirect = `http://127.0.0.1:${port}/callback`;
  let timer;
  try {
    if (!client) {
      const registered = await request(`${issuer}/oauth2/register`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          client_name: CLIENT_NAME,
          redirect_uris: [redirect],
          token_endpoint_auth_method: "none",
          grant_types: ["authorization_code", "refresh_token"],
          response_types: ["code"],
          scope: SCOPES.join(" "),
        }),
      });
      if (!registered.ok) throw new ConnectError("sign_in_unavailable", `LinkToClimb could not start sign-in (HTTP ${registered.status}).`);
      client = { id: (await registered.json()).client_id, port, auth };
    }
    const authorize = new URL(`${issuer}/oauth2/authorize`);
    authorize.search = new URLSearchParams({
      response_type: "code",
      client_id: client.id,
      redirect_uri: redirect,
      scope: SCOPES.join(" "),
      state,
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      code_challenge_method: "S256",
      resource: mcp,
      prompt: "consent",
    });
    if (await browser(authorize.href)) say("The LinkToClimb sign-in page is open in the browser. Waiting for approval.");
    else say(`No browser could be opened. On this computer, open:\n${authorize.href}`);
    const result = await Promise.race([
      answer,
      new Promise((resolve) => {
        timer = setTimeout(() => resolve({ timeout: true }), wait);
      }),
    ]);
    if (result.timeout) throw new ConnectError("sign_in_timeout", "Nobody approved the sign-in in time. Nothing changed.", "login");
    if (result.denied) throw new ConnectError("sign_in_declined", "The sign-in was not approved. Nothing changed.");
    const response = await post(`${issuer}/oauth2/token`, {
      grant_type: "authorization_code",
      code: result.code,
      redirect_uri: redirect,
      client_id: client.id,
      code_verifier: verifier,
      resource: mcp,
    });
    if (!response.ok) throw new ConnectError("sign_in_failed", `LinkToClimb did not complete the sign-in (HTTP ${response.status}).`, "login");
    const connection = toConnection(client, await response.json());
    await locked(file, () => save(file, connection));
    return { connected: true, permissions: connection.scope.split(" ") };
  } finally {
    clearTimeout(timer);
    server.close();
    server.closeAllConnections();
  }
}

/** A usable access token. `rejected` is one the server just refused, so another process may already have replaced it. */
async function accessToken(env, rejected) {
  const { mcp, auth } = endpoints(env);
  const file = storePath(env);
  const fresh = (c) => c.access_token !== rejected && c.expires_at > Date.now() + 60_000;
  const current = await load(file);
  if (!current || current.client?.auth !== auth) throw signInAgain();
  if (fresh(current)) return current.access_token;
  return locked(file, async () => {
    const latest = await load(file);
    if (!latest) throw signInAgain();
    if (fresh(latest)) return latest.access_token;
    if (!latest.refresh_token) throw signInAgain("The LinkToClimb sign-in has expired. Sign in again.");
    const response = await post(`${auth}/api/auth/oauth2/token`, {
      grant_type: "refresh_token",
      refresh_token: latest.refresh_token,
      client_id: latest.client.id,
      resource: mcp,
    });
    if (response.status === 400 || response.status === 401)
      throw signInAgain("The LinkToClimb sign-in has expired or was revoked. Sign in again.");
    if (!response.ok) throw new ConnectError("unavailable", `LinkToClimb is not available right now (HTTP ${response.status}).`);
    const next = toConnection(latest.client, await response.json(), latest);
    await save(file, next);
    return next.access_token;
  });
}

/** The reply to request `id`, from plain JSON or a server-sent event stream. */
export function readReply(text, type, id) {
  const messages = /text\/event-stream/i.test(type ?? "")
    ? text
        .split(/\r?\n\r?\n/)
        .map((event) =>
          event
            .split(/\r?\n/)
            .filter((line) => line.startsWith("data:"))
            .map((line) => line.slice(5).trimStart())
            .join("\n"),
        )
        .filter(Boolean)
        .map((data) => JSON.parse(data))
    : [JSON.parse(text)];
  const reply = messages.flat().find((m) => m.id === id);
  if (!reply) throw new ConnectError("bad_reply", "LinkToClimb sent an unexpected answer.");
  if (reply.error) throw new ConnectError("request_refused", reply.error.message ?? "LinkToClimb refused the request.");
  return reply.result;
}

async function rpc(env, method, params) {
  const { mcp } = endpoints(env);
  let token = await accessToken(env);
  let session = null;
  let version = null;
  let id = 0;
  const send = async (body, retry = true) => {
    const response = await request(
      mcp,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          authorization: `Bearer ${token}`,
          ...(session ? { "mcp-session-id": session } : {}),
          ...(version ? { "mcp-protocol-version": version } : {}),
        },
        body: JSON.stringify({ jsonrpc: "2.0", ...body }),
      },
      CALL_MS,
    );
    // A 401 is refused before any tool runs, so sending the same request again is safe.
    if (response.status === 401 && retry) {
      token = await accessToken(env, token);
      return send(body, false);
    }
    if (response.status === 401) throw signInAgain("LinkToClimb no longer accepts this sign-in. Sign in again.");
    if (response.status === 429)
      throw new ConnectError("rate_limited", `Too many requests. Wait ${response.headers.get("retry-after") ?? "60"} seconds.`);
    if (!response.ok) throw new ConnectError("unavailable", `LinkToClimb answered with HTTP ${response.status}.`);
    session = response.headers.get("mcp-session-id") ?? session;
    return response;
  };
  const ask = async (name, args) => {
    const current = ++id;
    const response = await send({ id: current, method: name, params: args });
    return readReply(await response.text(), response.headers.get("content-type"), current);
  };
  const hello = await ask("initialize", {
    protocolVersion: PROTOCOL,
    capabilities: {},
    clientInfo: { name: "linktoclimb-seo-skill", version: "1.0.0" },
  });
  version = hello.protocolVersion;
  await (await send({ method: "notifications/initialized" })).body?.cancel();
  return ask(method, params);
}

export async function tools(name, env = process.env) {
  const all = [];
  let cursor;
  do {
    const result = await rpc(env, "tools/list", cursor ? { cursor } : {});
    all.push(...result.tools);
    cursor = result.nextCursor;
  } while (cursor);
  if (!name) return all.map((t) => ({ name: t.name, title: t.title ?? t.annotations?.title }));
  const tool = all.find((t) => t.name === name);
  if (!tool) throw new ConnectError("unknown_tool", `LinkToClimb has no tool called ${name}.`, "tools");
  return { name: tool.name, description: tool.description, input: tool.inputSchema };
}

export async function call(name, args = {}, env = process.env) {
  const result = await rpc(env, "tools/call", { name, arguments: args });
  const text = (result.content ?? []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
  return { ok: !result.isError, value: result.structuredContent ?? text };
}

export async function status(env = process.env) {
  const { auth } = endpoints(env);
  const saved = await load(storePath(env));
  if (!saved || saved.client?.auth !== auth) return { connected: false, next_action: "login" };
  const account = await call("get_account", {}, env);
  return { connected: account.ok, ...(typeof account.value === "object" ? account.value : { message: account.value }) };
}

export async function logout(env = process.env) {
  const { auth } = endpoints(env);
  const file = storePath(env);
  return locked(file, async () => {
    const saved = await load(file);
    let revoked = false;
    if (saved?.refresh_token && saved.client?.auth === auth)
      revoked = await post(`${auth}/api/auth/oauth2/revoke`, {
        token: saved.refresh_token,
        token_type_hint: "refresh_token",
        client_id: saved.client.id,
      }).then((r) => r.ok, () => false);
    await rm(file, { force: true });
    return { connected: false, revoked };
  });
}

const INPUT_HELP = "Save the JSON to a file and pass its path with --input file.json, or pipe it in with --input -.";

async function readInput(source) {
  if (!source) return {};
  let text = "";
  if (source === "-") for await (const chunk of process.stdin) text += chunk;
  // Never read as JSON here: text on the command line can be changed by the shell and seen by other programs.
  else if (/^\s*[[{]/.test(source)) throw new ConnectError("invalid_input", `--input takes a file path, not the JSON itself. ${INPUT_HELP}`);
  else
    try {
      text = await readFile(source, "utf8");
    } catch (error) {
      const reason = error.code === "ENOENT" ? "The input file was not found." : "The input file could not be read.";
      throw new ConnectError("invalid_input", `${reason} ${INPUT_HELP}`);
    }
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ConnectError("invalid_input", "The input is not valid JSON.");
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ConnectError("invalid_input", "The input must be a JSON object.");
  return value;
}

async function main(argv) {
  const args = [...argv];
  const option = (name) => {
    const at = args.indexOf(name);
    if (at < 0) return undefined;
    const [, value] = args.splice(at, 2);
    if (!value || (value.startsWith("--") && value !== "-")) throw new ConnectError("usage", `${name} needs a value.`);
    return value;
  };
  const input = option("--input");
  const [command, name, ...extra] = args;
  const print = (value) => console.log(JSON.stringify(value, null, 2));
  if (extra.length) throw new ConnectError("usage", "Pass tool input with --input file.json, or --input - to read it from standard input.");
  if (command === "login") print(await login());
  else if (command === "status") print(await status());
  else if (command === "tools") print(await tools(name));
  else if (command === "logout") print(await logout());
  else if (command === "call" && name) {
    const result = await call(name, await readInput(input));
    print(result.value);
    if (!result.ok) process.exitCode = 2;
  } else throw new ConnectError("usage", "Use: connect.mjs status | login | tools [name] | call <tool> [--input file|-] | logout");
}

if (isCliEntry(import.meta.url))
  main(process.argv.slice(2)).catch((error) => {
    const known = error instanceof ConnectError;
    console.error(
      JSON.stringify({
        code: known ? error.code : "failed",
        message: known ? error.message : "The command failed.",
        ...(error.nextAction ? { next_action: error.nextAction } : {}),
      }),
    );
    process.exitCode = 1;
  });
