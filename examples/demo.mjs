import { readFile } from "node:fs/promises";
import { collect, snapshot, compare, report } from "../skills/linktoclimb-seo/scripts/site-audit.mjs";
import { trends, render } from "../skills/linktoclimb-seo/scripts/search-console.mjs";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const sample = async (path) => snapshot(await collect(JSON.parse(await read(path))));
const before = await sample("before.json"),
  after = await sample("after.json");
console.log("Synthetic release example\n");
console.log(report({ ...after, comparison: compare(before, after) }));
console.log("\nSeparate synthetic traffic example\n");
console.log(render(trends(await read("earlier.csv"), await read("later.csv"))));
