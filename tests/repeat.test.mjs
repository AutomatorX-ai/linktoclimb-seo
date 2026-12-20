import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { auditHtml, loadPublic } from "../skills/linktoclimb-seo/scripts/page-audit.mjs";
import { collect, snapshot, compare, report } from "../skills/linktoclimb-seo/scripts/site-audit.mjs";
import { trends, render } from "../skills/linktoclimb-seo/scripts/search-console.mjs";

const read = (path) => readFile(new URL("../examples/" + path, import.meta.url), "utf8");
const scan = async (pages) => snapshot(await collect(pages));
const url = "https://garden.example/compost";
const good = {
  url,
  status: 200,
  html: "<title>Composting</title><h1>Guide</h1><meta name=description content=Guide>",
};
test("offline release comparison reports source changes and sample link loss", async () => {
  const before = await scan(JSON.parse(await read("before.json")));
  const after = await scan(JSON.parse(await read("after.json")));
  const diff = compare(before, after);
  assert.deepEqual(
    diff.cleared.map((f) => f.check),
    ["Missing description"],
  );
  assert.equal(diff.new.filter((f) => f.check === "Duplicate title").length, 2);
  assert.ok(diff.new.some((f) => f.check === "No incoming links in sample" && f.url === url));
  assert.match(report({ ...after, comparison: diff }), /noindex/);
  assert.ok(
    diff.metadata.some((f) => f.check === "title" && f.evidence.includes("Compost in a small garden")),
  );
});
test("an HTTP failure never clears a content issue and a recovery is detectable", async () => {
  const old = await scan([{ ...good, html: "" }]),
    failed = await scan([{ ...good, status: 404 }]);
  const diff = compare(old, failed);
  assert.equal(diff.cleared.length, 0);
  assert.equal(diff.new[0].check, "HTTP error");
  assert.ok(diff.unverified.some((f) => f.check === "Missing title"));
  assert.equal(compare(failed, await scan([good])).cleared[0].check, "HTTP error");
  const timeout = snapshot(
    await collect([url], async () => {
      throw Error("timeout");
    }),
  );
  assert.equal(compare(failed, timeout).cleared.length, 0);
  assert.equal(compare(failed, await scan([{ ...good, status: null }])).cleared.length, 0);
});
test("reduced coverage does not silently fix duplicate titles", async () => {
  const other = { ...good, url: "https://garden.example/bins" };
  const diff = compare(await scan([good, other]), await scan([good]));
  assert.equal(diff.cleared.length, 0);
  assert.equal(diff.omitted[0], other.url);
  assert.equal(diff.unverified.filter((f) => f.check === "Duplicate title").length, 2);
});
test("links resolve against base and ignore scripts, comments, fragments and lookalike attributes", () => {
  const facts = auditHtml(
    `<base href="/blog/"><!-- <title>fake</title> --><script>let html='<a href="/fake">'</script>
 <a data-href="/fake">x</a><a href="bins?a=1&amp;b=2#abc">Bins</a><img data-alt="skip"><link rel=canonical href="../compost">`,
    url,
  );
  assert.equal(facts.title, null);
  assert.deepEqual(facts.internal_urls, ["https://garden.example/blog/bins?a=1&b=2"]);
  assert.equal(facts.canonical_url, url);
  assert.equal(facts.images.missing_alt, 1);
});
test("the release helper recognizes header and Googlebot directives", async () => {
  const result = await scan([
    {
      ...good,
      headers: { "x-robots-tag": "noindex" },
      html: good.html + "<meta name=googlebot content=none>",
    },
  ]);
  assert.match(result.findings[0].evidence, /none, noindex/);
});
test("private hosts and unsupported protocols fail before a request", async () => {
  for (const address of [
    "http://127.0.0.1",
    "http://[::1]",
    "http://localhost.",
    "file:///tmp/page",
    "https://user:pass@example.com",
  ])
    await assert.rejects(loadPublic(address), /public HTTP/);
});
test("matched click delta excludes missing rows and distinguishes CTR and impression changes", async () => {
  const result = trends(await read("earlier.csv"), await read("later.csv"));
  assert.equal(result.matched_click_delta, -70);
  assert.equal(result.rows[0].ctr_component, -54);
  assert.equal(result.rows[1].impression_component, -16);
  assert.equal(result.onlyPrevious.length, 1);
  assert.equal(result.onlyCurrent.length, 1);
  assert.match(render(result), /2 matched rows/);
});
test("quoted query keys, BOM, grouped numbers, zero impressions and invalid inputs", () => {
  const a = '\uFEFFTop queries,Clicks,Impressions\r\n"bin, ""small""",0,0\r\n';
  const b = 'Top queries,Clicks,Impressions\n"bin, ""small""",2,"1,234"';
  const row = trends(a, b).rows[0];
  assert.equal(row.key, 'bin, "small"');
  assert.equal(row.now.impressions, 1234);
  assert.equal(row.ctr_component, null);
  assert.throws(() => trends(a, b.replace("queries", "pages")), /same dimension/);
  assert.throws(() => trends(a, a + "x,0,0\nx,1,2"), /duplicate/);
  assert.throws(() => trends(a, b.replace(",2,", ",NaN,")), /Invalid clicks/);
});
test("offline CLI works from outside the skill folder without account setup", () => {
  const script = fileURLToPath(new URL("../skills/linktoclimb-seo/scripts/site-audit.mjs", import.meta.url));
  const capture = fileURLToPath(new URL("../examples/after.json", import.meta.url));
  const run = spawnSync(process.execPath, [script, "--offline", capture, "--json"], {
    env: {},
    encoding: "utf8",
  });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(JSON.parse(run.stdout).pages.length, 2);
});
