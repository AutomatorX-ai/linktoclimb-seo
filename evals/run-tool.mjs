#!/usr/bin/env node
// Deterministic eval: how many planted regressions does site-audit.mjs surface? Runs offline in seconds, no cost.
//   node evals/run-tool.mjs [--json]
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { capture } from "./fixtures/redesign.mjs";
import { scoreFindings, toolViews } from "./score.mjs";
import { collectAll, compare, snapshot } from "../skills/linktoclimb-seo/scripts/site-audit.mjs";

export async function runToolEval() {
  const truth = JSON.parse(await readFile(new URL("./truth.json", import.meta.url), "utf8"));
  const run = async (side) => {
    const { pages, robots } = await collectAll(capture(side));
    return snapshot(pages, robots);
  };
  const before = await run("before");
  const after = await run("after");
  after.comparison = compare(before, after);
  const views = toolViews(after);
  return {
    scenario: truth.scenario,
    planted: truth.defects.length,
    strict: scoreFindings(views.strict, truth, { source: "tool" }),
    report: scoreFindings(views.report, truth, { source: "tool" }),
    coverage_changed: after.comparison.coverage_changed,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = await runToolEval();
  if (process.argv.includes("--json")) console.log(JSON.stringify(r, null, 2));
  else {
    const pct = (x) => (x === null ? "n/a" : Math.round(x * 100) + "%");
    console.log(`Scenario ${r.scenario}: ${r.planted} planted regressions, 1 decoy (intentional noindex on /checkout)\n`);
    for (const [name, label] of [["strict", "Labelled new/changed by the comparison"], ["report", "Anywhere in the report"]]) {
      const s = r[name];
      console.log(`${label}\n  found ${s.found.length}/${r.planted} (${pct(s.recall)}) · precision ${pct(s.precision)} · decoy flagged: ${s.false_positives.length ? "yes" : "no"}`);
      if (s.missed.length) console.log(`  missed: ${s.missed.join(", ")}`);
    }
    if (r.coverage_changed) console.log("\nCoverage changed (a page now returns an error), so the comparison holds back cross-page findings.");
  }
}
