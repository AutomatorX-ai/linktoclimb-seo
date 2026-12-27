import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compareLatest, init, save } from "../skills/linktoclimb-seo/scripts/history.mjs";
import { collect, collectAll, compare, comparisonKey, parseRobots, report, snapshot } from "../skills/linktoclimb-seo/scripts/site-audit.mjs";

async function tempRepo(t, prefix) {
  const root = await mkdtemp(join(tmpdir(), prefix));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, ".git"));
  return root;
}

const nav = (n) => Array.from({ length: n }, (_, i) => `<a href="/p${i}">p${i}</a>`).join(" ");
const page = ({ words = 200, links = 6, ld = "", h2 = ["One"] } = {}) =>
  `<title>T</title><meta name="description" content="d"><link rel="canonical" href="https://a.example/x"><h1>H</h1>${h2.map((h) => `<h2>${h}</h2>`).join("")}${ld}<p>${"word ".repeat(words)}</p>${nav(links)}`;
const ld = (type) => `<script type="application/ld+json">{"@type":"${type}"}</script>`;
const scan = async (html, robots) => {
  const inputs = [{ url: "https://a.example/x", html }, ...(robots === undefined ? [] : [{ url: "https://a.example/robots.txt", text: robots }])];
  const c = await collectAll(inputs);
  return snapshot(c.pages, c.robots);
};

test("compare flags lost schema, shrunken content and dropped links, and ignores small edits", async () => {
  const before = await scan(page({ ld: ld("Product") }));
  const gutted = compare(before, await scan(page({ words: 20, links: 1, h2: [] })));
  const checks = gutted.metadata.map((m) => m.check);
  for (const c of ["structured data removed", "content shrank", "internal links dropped", "h2 headings"]) assert.ok(checks.includes(c), c);
  assert.ok(gutted.metadata.filter((m) => m.priority === "First").length >= 3);
  assert.match(report({ ...(await scan(page())), comparison: gutted }), /Lost markup, content or links/);
  const tweaked = compare(before, await scan(page({ words: 180, links: 5, ld: ld("Product") })));
  assert.deepEqual(tweaked.metadata, []);
  const added = compare(await scan(page()), await scan(page({ ld: ld("Article") })));
  assert.equal(added.metadata[0].check, "structured data added");
  assert.equal(added.metadata[0].priority, undefined);
});

test("robots.txt: blocking everything is First, AI crawlers are information, missing baseline is unverified", async () => {
  const ok = "User-agent: *\nDisallow: /cart\nSitemap: https://a.example/sitemap.xml\n";
  const staging = "User-agent: *\nDisallow: /\n";
  const before = await scan(page(), ok);
  const after = await scan(page(), staging);
  assert.equal(after.robots_findings[0].priority, "First");
  const diff = compare(before, after);
  assert.equal(diff.robots[0].check, "robots.txt now blocks crawling");
  assert.ok(diff.robots.some((r) => r.check === "robots.txt rules changed"));
  assert.ok(diff.robots.some((r) => r.check === "Sitemap lines changed"));
  const ai = compare(before, await scan(page(), ok + "User-agent: GPTBot\nDisallow: /\n"));
  assert.deepEqual(ai.robots.find((r) => r.check === "AI crawlers newly blocked").evidence, "gptbot");
  assert.equal(ai.robots.some((r) => r.priority === "First"), false);
  const noBaseline = compare(await scan(page()), after);
  assert.equal(noBaseline.robots_unverified, true);
  assert.deepEqual(noBaseline.robots, []);
});

test("parseRobots follows group and Allow rules, and a missing file is not an issue", async () => {
  assert.equal(parseRobots("User-agent: *\nDisallow: /\nAllow: /").blocks_all, false);
  assert.equal(parseRobots("User-agent: *\nDisallow: /\nUser-agent: Googlebot\nDisallow: /private").blocks_all, false);
  assert.equal(parseRobots("User-agent: Googlebot\nUser-agent: Bingbot\nDisallow: /").blocks_all, true);
  assert.equal(parseRobots("User-agent: *\nDisallow:").blocks_all, false);
  const live = await collectAll(["https://a.example/x"], async (u) =>
    u.endsWith("/robots.txt") ? { url: u, status: 404, html: "" } : { url: u, status: 200, html: page() });
  assert.equal(live.robots["https://a.example"].blocks_all, false);
  assert.equal(snapshot(live.pages, live.robots).robots_findings.length, 0);
  const failed = await collectAll(["https://a.example/x"], async (u) => {
    if (u.endsWith("/robots.txt")) throw Error("timeout");
    return { url: u, status: 200, html: page() };
  });
  assert.equal(failed.robots["https://a.example"].error, "timeout");
});

test("a production baseline compares with a preview on another host, and two previews do not compare with each other", async (t) => {
  const root = await tempRepo(t, "ltc-cross-");
  const site = (origin, { noindex = false } = {}) =>
    collect(["/", "/guide"].map((p) => ({ url: origin + p, status: 200, html: `<title>${p}</title><meta name="description" content="d"><link rel="canonical" href="${origin}${p}"><h1>H</h1>${noindex && p === "/guide" ? '<meta name="robots" content="noindex">' : ""}` }))).then((pages) => snapshot(pages));
  const prod = "https://example.com", prev = "https://preview.example.com";
  const at = (d) => ({ now: new Date(d) });
  await init(root, "example.com", { approved: true });
  await save(root, "example.com", await site(prod), { label: "baseline", environment: "production", ...at("2026-01-01") });
  await save(root, "example.com", await site(prev, { noindex: true }), { label: "preview", environment: "preview", ...at("2026-01-02") });
  const rb = { against: "production", rebase: `${prev}=${prod}` };

  // Without a host mapping the pages never meet: nothing is matched, so the change is missed.
  const unmapped = await compareLatest(root, "example.com", "preview", { against: "production" });
  assert.equal(unmapped.new.some((f) => f.check === "Indexing directive"), false);
  // With it, the noindex on /guide is a new finding and the canonicals still match.
  const mapped = await compareLatest(root, "example.com", "preview", rb);
  assert.equal(mapped.against, "production");
  assert.ok(mapped.new.some((f) => f.check === "Indexing directive" && f.url === prev + "/guide"));
  assert.ok(!mapped.metadata_changes.some((m) => m.check === "canonical_url"));

  // A second preview is compared with the production baseline, not with the first preview.
  await save(root, "example.com", await site(prev), { label: "preview-2", environment: "preview", ...at("2026-01-03") });
  const second = await compareLatest(root, "example.com", "preview", rb);
  assert.equal(second.new.some((f) => f.check === "Indexing directive"), false);
  assert.deepEqual((await compareLatest(root, "example.com", "preview")).environment, "preview");
  assert.equal((await compareLatest(root, "example.com", "local", rb)).baseline_only, true);
  assert.throws(() => comparisonKey("preview.example.com=example.com"), /origins only/);
});

test("host mapping preserves observed titles, URLs, redirect destinations and canonical evidence", async () => {
  const prod = "https://shop.example", prev = "https://preview.shop.example";
  const path = "/guide";
  const audit = async (origin, { canonical = origin + path, final = origin + path } = {}) =>
    snapshot(await collect([{
      url: origin + path,
      final,
      status: 200,
      html: `<title>${origin} product guide</title><link rel="canonical" href="${canonical}"><h1>Guide</h1>`,
    }]));
  const before = await audit(prod);
  const after = await audit(prev);
  const opts = { rebase: `${prev}=${prod}` };
  const key = comparisonKey(opts.rebase);
  assert.equal(key(prev + path + "?"), prod + path + "?");
  assert.equal(key("blob:" + prev + path), "blob:" + prev + path);
  const mapped = compare(before, after, opts);
  assert.equal(mapped.coverage_changed, false);
  assert.deepEqual(mapped.metadata.find((m) => m.check === "title"), {
    url: prev + path,
    check: "title",
    evidence: `"${prod} product guide" → "${prev} product guide"`,
  });
  assert.ok(!mapped.metadata.some((m) => m.check === "canonical_url"));

  const unrelated = prev + ".docs.example" + path;
  const foreign = compare(before, await audit(prev, { canonical: unrelated }), opts);
  assert.equal(foreign.new.find((f) => f.check === "Check canonical")?.evidence, unrelated);
  assert.ok(foreign.metadata.find((m) => m.check === "canonical_url")?.evidence.includes(unrelated));
  const canonicalToProd = compare(before, await audit(prev, { canonical: prod + path }), opts);
  assert.equal(canonicalToProd.new.find((f) => f.check === "Check canonical")?.evidence, prod + path);
  assert.ok(canonicalToProd.metadata.some((m) => m.check === "canonical_url"));

  const redirected = compare(before, await audit(prev, { final: prod + path }), opts);
  assert.deepEqual(redirected.new.find((f) => f.check === "Redirect"), {
    url: prev + path, check: "Redirect", evidence: prod + path, priority: "Review",
  });
  assert.equal(redirected.coverage_changed, true);
  assert.equal(after.pages[0].url, prev + path);
});

test("robots comparison identifies independently unverified origins and keeps verified changes", async () => {
  const a = "https://a.example", b = "https://b.example", c = "https://c.example", d = "https://d.example";
  const policy = "User-agent: *\nDisallow: /cart\nSitemap: https://a.example/sitemap.xml";
  const collected = await collectAll([a + "/x", b + "/x"], async (url) => {
    if (url === b + "/robots.txt") throw Error("timeout");
    if (url === a + "/robots.txt") return { url, status: 503, html: "Temporary outage" };
    return { url, status: 200, html: page() };
  });
  const statuses = (status, text) => ({ url: a + "/robots.txt", status, text });
  const doc = await collectAll([{ url: a + "/x", html: page() }, statuses(200, policy)]);
  const valid = doc.robots[a];
  const old = snapshot(doc.pages, { [a]: valid, [b]: valid, [c]: { status: 404 }, [d]: { error: "old timeout" } });
  const current = snapshot(collected.pages, { ...collected.robots, [c]: { ...valid, blocks_all: true }, [d]: valid });
  const diff = compare(old, current);
  assert.ok(diff.robots.every((r) => r.url === c + "/robots.txt"));
  assert.ok(diff.robots.some((r) => r.check === "robots.txt now blocks crawling"));
  assert.deepEqual(diff.robots_unverified_origins.map((r) => [r.url, r.baseline_state, r.current_state]), [
    [a + "/robots.txt", "present", "unavailable"],
    [b + "/robots.txt", "present", "unavailable"],
    [d + "/robots.txt", "unavailable", "present"],
  ]);
  assert.match(report({ ...current, comparison: diff }), /current unavailable \(HTTP 503\)/);
  assert.match(report(current), /robots\.txt unavailable/);
  assert.ok(compare(old, snapshot(doc.pages, { [a]: valid })).robots_unverified_origins.some(
    (r) => r.url === b + "/robots.txt" && r.current_state === "not captured",
  ));

  for (const status of [404, 410]) {
    const result = await collectAll([{ url: a + "/x", html: page() }, statuses(status, "")]);
    const removed = compare(snapshot(doc.pages, doc.robots), snapshot(result.pages, result.robots));
    assert.equal(removed.robots_unverified, false);
    assert.ok(removed.robots.some((f) => f.check === "Sitemap lines changed"));
  }
});

test("robots failure status and side are preserved by the offline and history CLIs", async (t) => {
  const root = await tempRepo(t, "ltc-robots-");
  const prod = "https://shop.example", prev = "https://preview.shop.example";
  const before = [
    { url: prod + "/guide", status: 200, html: "<title>Products</title><h1>Products</h1>" },
    { url: prod + "/robots.txt", status: 200, text: "User-agent: *\nDisallow: /cart" },
  ];
  const after = [
    { url: prev + "/guide", status: 200, html: "<title>Products</title><h1>Products</h1>" },
    { url: prev + "/robots.txt", status: 503, text: "Service temporarily unavailable" },
  ];
  const run = (script, ...args) => spawnSync(process.execPath, [
    fileURLToPath(new URL(`../skills/linktoclimb-seo/scripts/${script}.mjs`, import.meta.url)), ...args,
  ], { cwd: root, encoding: "utf8" });
  const snapshotFor = async (capture) => {
    const { pages, robots } = await collectAll(capture);
    return snapshot(pages, robots);
  };
  const old = await snapshotFor(before);
  const current = await snapshotFor(after);
  await writeFile(join(root, "baseline.json"), JSON.stringify(old));
  await writeFile(join(root, "capture.json"), JSON.stringify(after));
  const standAlone = run("site-audit", "--offline", "capture.json");
  assert.equal(standAlone.status, 2, standAlone.stderr);
  assert.match(standAlone.stdout, /unavailable \(HTTP 503\)/);
  const args = ["--rebase", prev + "=" + prod];
  const direct = run("site-audit", "--offline", "capture.json", "--compare", "baseline.json", ...args, "--json");
  assert.equal(direct.status, 2, direct.stderr);
  const response = JSON.parse(direct.stdout);
  assert.equal(response.pages[0].url, prev + "/guide");
  assert.deepEqual(response.comparison.robots, []);
  const expected = {
    url: prev + "/robots.txt", check: "robots.txt could not be compared",
    evidence: "Baseline present (HTTP 200); current unavailable (HTTP 503)",
    baseline_url: prod + "/robots.txt", current_url: prev + "/robots.txt",
    baseline_state: "present", current_state: "unavailable",
  };
  assert.deepEqual(response.comparison.robots_unverified_origins, [expected]);

  await init(root, "shop.example", { approved: true });
  await save(root, "shop.example", old, { label: "baseline", environment: "production" });
  await save(root, "shop.example", current, { label: "preview", environment: "preview" });
  const history = run("history", "compare", "shop.example", "--env", "preview", "--against", "production", ...args);
  assert.equal(history.status, 2, history.stderr);
  const restored = JSON.parse(history.stdout);
  assert.deepEqual(restored.robots_changes, []);
  assert.equal(restored.robots_unverified, true);
  assert.deepEqual(restored.robots_unverified_origins, [expected]);
});
