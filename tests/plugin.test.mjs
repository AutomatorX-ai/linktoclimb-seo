import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const json = async (p) => JSON.parse(await readFile(join(root, p), "utf8"));

test("plugin manifests agree with package.json", async () => {
  const pkg = await json("package.json");
  const claude = await json(".claude-plugin/plugin.json");
  const market = await json(".claude-plugin/marketplace.json");
  const codex = await json(".codex-plugin/plugin.json");
  for (const m of [claude, codex, market.plugins[0]]) {
    assert.equal(m.name, pkg.name);
    assert.equal(m.version, pkg.version);
  }
  assert.match(await readFile(join(root, "RELEASE.md"), "utf8"), new RegExp(`^LinkToClimb Team · v${pkg.version}\\n`));
  assert.equal(market.plugins[0].source, "./");
  assert.equal(codex.skills, "./skills/");
  assert.ok(existsSync(join(root, "skills", pkg.name, "SKILL.md")));
});

test("slash commands have a description and point to real scripts", async () => {
  const names = await readdir(join(root, "commands"));
  assert.deepEqual(names.sort(), ["seo-audit.md", "seo-baseline.md", "seo-compare.md", "seo-report.md"]);
  for (const n of names) {
    const text = await readFile(join(root, "commands", n), "utf8");
    const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
    assert.ok(fm && /^description: .{10,}/m.test(fm[1]), `${n} frontmatter`);
    assert.match(text, /linktoclimb-seo skill/);
    assert.doesNotMatch(text, /earn credits|reserve|request a backlink/i, `${n} stays SEO-only`);
    for (const [, s] of text.matchAll(/\b([a-z-]+\.mjs)\b/g)) {
      assert.ok(existsSync(join(root, "skills/linktoclimb-seo/scripts", s)), `${n} references ${s}`);
    }
  }
});
