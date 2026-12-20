import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { renderReport } from "../skills/linktoclimb-seo/scripts/client-report.mjs";
import { check, compareLatest, due, init, list, save, shown } from "../skills/linktoclimb-seo/scripts/history.mjs";
import { collect, snapshot } from "../skills/linktoclimb-seo/scripts/site-audit.mjs";

const repo = async () => {
  const root = await mkdtemp(join(tmpdir(), "llx-history-"));
  await mkdir(join(root, ".git"));
  return root;
};
const page = (url, html) => ({ url, status: 200, html });
const audit = (pages) => collect(pages).then(snapshot);

test("LLX-040: history needs a repository, stays out of Git and keeps sites apart", async () => {
  const bare = await mkdtemp(join(tmpdir(), "llx-nogit-"));
  await assert.rejects(init(bare, "example.com"), /No repository/);
  const root = await repo();
  assert.deepEqual((await init(root, "example.com")).gitignore_updated, true);
  assert.equal((await init(root, "example.com")).gitignore_updated, false);
  assert.match(await readFile(join(root, ".gitignore"), "utf8"), /^\.linktoclimb\/$/m);
  await assert.rejects(init(root, "../etc"), /bare domain/);
  const a = await audit([page("https://example.com/", "<title>A</title><h1>A</h1>")]);
  await save(root, "example.com", a, { label: "baseline", now: new Date("2026-01-01T00:00:00Z") });
  await save(root, "other.org", a, { label: "baseline", now: new Date("2026-01-01T00:00:00Z") });
  assert.equal((await list(root, "example.com")).length, 1);
  assert.equal((await list(root, "other.org")).length, 1);
});

test("LLX-040: repeat runs show new, persistent, resolved and unverified issues and strip private URLs", async () => {
  const root = await repo();
  const before = await audit([
    page("https://example.com/", "<title>Home</title><h1>Home</h1>"),
    page("https://example.com/guide?session=abc", "<title>Guide</title>"),
  ]);
  const after = await audit([
    page("https://example.com/", "<title>Home</title><h1>Home</h1><meta name=robots content=noindex>"),
    page("https://example.com/guide?session=abc", "<title>Guide</title><h1>Guide</h1><meta name=description content=Guide>"),
  ]);
  const first = await save(root, "example.com", before, { label: "baseline", now: new Date("2026-01-01T00:00:00Z") });
  assert.doesNotMatch(await readFile(first.file, "utf8"), /session=abc/);
  assert.deepEqual(await compareLatest(root, "example.com"), { baseline_only: true, runs: 1, environment: "production" });
  await save(root, "example.com", after, { label: "release", now: new Date("2026-02-01T00:00:00Z") });
  const diff = await compareLatest(root, "example.com");
  assert.ok(diff.new.some((f) => f.check === "Indexing directive"));
  assert.ok(diff.resolved.some((f) => f.url.endsWith("/guide")));
  assert.ok(Array.isArray(diff.persistent) && Array.isArray(diff.unverified));
  // Environments are compared separately.
  assert.equal((await compareLatest(root, "example.com", "local")).baseline_only, true);
});

test("LLX-068: routine summaries at most once a week per site", async () => {
  const root = await repo();
  assert.equal((await due(root, "example.com", new Date("2026-03-01T00:00:00Z"))).due, true);
  await shown(root, "example.com", new Date("2026-03-01T00:00:00Z"));
  assert.equal((await due(root, "example.com", new Date("2026-03-05T00:00:00Z"))).due, false);
  assert.equal((await due(root, "example.com", new Date("2026-03-08T00:00:00Z"))).due, true);
  assert.equal((await due(root, "other.org", new Date("2026-03-05T00:00:00Z"))).due, true);
});

test("LLX-070: roadmap items need a topic, priority and one of four statuses, without duplicates", async () => {
  const root = await repo();
  const { dir } = await init(root, "example.com");
  await writeFile(join(dir, "roadmap.json"), JSON.stringify({ items: [
    { topic: "Compost bins for balconies", priority: "high", status: "Planned" },
    { topic: "compost bins for balconies", priority: "low", status: "Done" },
  ] }));
  const r = await check(root, "example.com");
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => /status/.test(p)));
  assert.ok(r.problems.some((p) => /repeated/.test(p)));
});

test("LLX-041: client reports escape content, validate branding and compare only comparable metrics", () => {
  const html = renderReport({
    title: "Monthly SEO report",
    site: "example.com",
    agency: { name: "Acme <SEO>", logo: "javascript:alert(1)", colors: { primary: "red;}</style><script>", accent: "#112233" } },
    summary: "<script>alert('x')</script> Fixed the noindex.",
    findings: [{ priority: "First", area: "Technical", url: "/guide", evidence: "noindex", recommendation: "Remove it", verify: "Recheck" }],
    metrics: [{ label: "Clicks", before: 100, after: 120, period: "28 days", source: "Search Console" }, { label: "Impressions", after: 900 }],
    verified_changes: [{ change: "Removed noindex", evidence: "Live HTML", where: "live" }],
  });
  assert.doesNotMatch(html, /<script>alert/);
  assert.doesNotMatch(html, /javascript:alert/);
  assert.match(html, /--primary:#1f3a5f/);
  assert.match(html, /--accent:#112233/);
  assert.match(html, /Acme &lt;SEO&gt;/);
  assert.match(html, /<td>Clicks<\/td><td>100<\/td><td>120<\/td>/);
  assert.match(html, /<td>Impressions<\/td><td>900<\/td>/);
  assert.match(html, /Live site/);
  assert.match(html, /@media print/);
  const empty = renderReport({ title: "Audit", site: "example.com", findings: [] });
  assert.match(empty, /No performance data was supplied/);
});

test("upgrades reuse the old site's reports without copying or hiding them", async () => {
  const root = await repo();
  const legacy = join(root, ".linkloopx", "sites", "example.com");
  const reports = join(legacy, "reports");
  await mkdir(reports, { recursive: true });
  const before = await audit([page("https://example.com/", "<title>Original</title>")]);
  await writeFile(join(reports, "2026-01-01-old.json"), JSON.stringify({
    format: "llx-history-1", domain: "example.com", saved_at: "2026-01-01T00:00:00Z",
    label: "baseline", environment: "production", audit: before
  }));
  assert.equal((await init(root, "example.com")).dir, legacy);
  assert.equal((await list(root, "example.com"))[0].label, "baseline");
  await save(root, "example.com", before, { label: "follow-up" });
  assert.equal((await list(root, "example.com")).length, 2);
  assert.equal((await init(root, "new.org")).dir, join(root, ".linktoclimb", "sites", "new.org"));
  const ignore = await readFile(join(root, ".gitignore"), "utf8");
  for (const name of [".linkloopx/", ".linktoclimb/"]) assert.ok(ignore.split("\n").includes(name));
  await mkdir(join(root, ".linktoclimb", "sites", "example.com"), { recursive: true });
  await assert.rejects(init(root, "example.com"), /Two history folders/);
  assert.ok(await readFile(join(reports, "2026-01-01-old.json"), "utf8"));
});
