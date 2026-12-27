import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, mkdir, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const skill = await realpath(fileURLToPath(new URL("../skills/linktoclimb-seo/", import.meta.url)));
const fixtures = fileURLToPath(new URL("../examples/", import.meta.url));
const page = fileURLToPath(new URL("fixtures/page.html", import.meta.url));
const scripts = ["page-audit", "site-audit", "search-console", "history", "client-report"];

async function setup(t) {
  const root = await realpath(await mkdtemp(join(tmpdir(), "ltc-cli-entry-")));
  t.after(() => rm(root, { recursive: true, force: true }));
  const linked = join(root, "installed-skill");
  await symlink(skill, linked, "junction");
  return { root, linked };
}

function run(location, script, args, cwd, nodeFlags = []) {
  const result = spawnSync(process.execPath, [...nodeFlags, join(location, "scripts", script + ".mjs"), ...args], {
    cwd,
    encoding: "utf8",
    timeout: 30_000,
  });
  assert.ifError(result.error);
  return result;
}

function success(run) {
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stderr, "");
  assert.ok(run.stdout.trim(), "CLI must produce a result, not silently exit");
  return JSON.parse(run.stdout);
}

test("all five CLIs execute through a symlinked skill directory", async (t) => {
  const { root, linked } = await setup(t);
  const input = join(root, "report.json");
  await writeFile(input, JSON.stringify({ title: "Synthetic SEO report", site: "garden.example" }));
  // Execute from outside the skill; each invocation has real offline inputs.
  for (const [name, location, flags] of [
    ["canonical", skill, []],
    ["linked", linked, []],
    ["preserve-symlinks-main", linked, ["--preserve-symlinks-main"]],
  ]) {
    const exec = (script, args) => success(run(location, script, args, root, flags));
    const facts = exec("page-audit", [page, "--json"]);
    assert.ok(facts.title);
    const audit = exec("site-audit", ["--offline", join(fixtures, "before.json"), "--json"]);
    assert.equal(audit.pages.length, 2);
    const trends = exec("search-console", [join(fixtures, "earlier.csv"), join(fixtures, "later.csv"), "--json"]);
    assert.equal(trends.matched_click_delta, -70);
    const historyRoot = join(root, "history-" + name);
    await mkdir(join(historyRoot, ".git"), { recursive: true });
    const auditFile = join(root, "audit-" + name + ".json");
    await writeFile(auditFile, JSON.stringify(audit));
    const unapproved = run(location, "history", ["init", "garden.example", "--root", historyRoot], root, flags);
    assert.equal(unapproved.status, 1);
    assert.match(unapproved.stderr, /Ask before/);
    assert.equal(existsSync(join(historyRoot, ".linktoclimb")), false);
    exec("history", ["init", "garden.example", "--approve-history", "--root", historyRoot]);
    exec("history", ["save", "garden.example", auditFile, "--root", historyRoot]);
    assert.equal(exec("history", ["list", "garden.example", "--root", historyRoot]).length, 1);
    const html = join(root, "report-" + name + ".html");
    assert.equal(exec("client-report", [input, "--html", html]).html, html);
    assert.match(await readFile(html, "utf8"), /<title>Synthetic SEO report<\/title>/);
  }
});

test("all five CLIs report real input errors through canonical and symlinked paths", async (t) => {
  const { root, linked } = await setup(t);
  const missing = join(root, "missing-input");
  const report = join(root, "never-created.html");
  const invalid = join(root, "invalid.json");
  await writeFile(invalid, "not JSON");
  for (const location of [skill, linked]) {
    const badInputs = [
      ["page-audit", [missing, "--json"]],
      ["site-audit", ["--offline", invalid, "--json"]],
      ["search-console", [missing, missing, "--json"]],
      ["history", ["save", "garden.example", missing, "--root", root]],
      ["client-report", [invalid, "--html", report]],
    ];
    for (const [script, args] of badInputs) {
      const result = run(location, script, args, root);
      assert.equal(result.status, 1, script);
      assert.ok(result.stderr.trim(), script + " must explain the input error");
      assert.equal(result.stdout.trim(), "", script + " must not report success");
    }
    assert.ok(!existsSync(report), "invalid report must not produce output");
  }
});

test("importing CLIs through canonical and symlinked paths does not run them", async (t) => {
  const { root, linked } = await setup(t);
  const importer = join(root, "importer.mjs");
  for (const location of [skill, linked]) {
    await writeFile(importer, scripts.map((script) =>
      `await import(${JSON.stringify(pathToFileURL(join(location, "scripts", script + ".mjs")).href)});`
    ).join("\n") + '\nconsole.log("imported");\n');
    for (const args of [[importer], ["--input-type=module", "-"]]) {
      const result = spawnSync(process.execPath, args, {
        input: await readFile(importer, "utf8"),
        cwd: root,
        encoding: "utf8",
        timeout: 30_000,
      });
      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout.trim(), "imported");
      assert.equal(result.stderr, "");
    }
  }
  assert.ok(!existsSync(join(root, "seo-report.html")));
  assert.ok(!existsSync(join(root, ".linktoclimb")));
});
