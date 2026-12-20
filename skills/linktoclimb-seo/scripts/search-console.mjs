#!/usr/bin/env node
// Local, two-period Google Search Console exports. No network or third-party modules.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

function parseCSV(text) {
  const rows = [];
  let row = [],
    value = "",
    quoted = false;
  text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (ch === "," || ch === "\n")) {
      row.push(value.trim());
      value = "";
      if (ch === "\n") {
        if (row.length > 1 || row[0]) rows.push(row);
        row = [];
      }
    } else value += ch;
  }
  if (quoted) throw Error("Unclosed CSV field");
  if (row.length || value.trim()) rows.push([...row, value.trim()]);
  return rows;
}

export function readExport(text) {
  const [header, ...rows] = parseCSV(text);
  const fields = header?.map((h) => h.toLowerCase().replace(/^top /, "")) ?? [];
  const dimension = fields.includes("pages") ? "pages" : fields.includes("queries") ? "queries" : null;
  if (
    !dimension ||
    !rows.length ||
    !fields.includes("clicks") ||
    !fields.includes("impressions") ||
    (fields.includes("queries") && fields.includes("pages"))
  ) {
    throw Error("Use separate English Pages.csv or Queries.csv exports with Clicks and Impressions");
  }
  const result = new Map();
  for (const row of rows) {
    const get = (field) => row[fields.indexOf(field)];
    const key = get(dimension);
    if (row.length !== fields.length || !key || result.has(key))
      throw Error("Malformed or duplicate row. Use one row per page or query");
    const count = (field) => {
      const raw = get(field);
      if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw)) throw Error("Invalid " + field + " count");
      const n = Number(raw.replaceAll(",", ""));
      if (!Number.isSafeInteger(n)) throw Error("Count out of range");
      return n;
    };
    const clicks = count("clicks"),
      impressions = count("impressions");
    if (clicks > impressions) throw Error("Clicks exceed impressions. Check the source export");
    const position = get("position");
    result.set(key, {
      clicks,
      impressions,
      ctr: impressions ? clicks / impressions : null,
      position: position && /^\d+(\.\d+)?$/.test(position) ? Number(position) : null,
    });
  }
  return { dimension, result };
}

export function trends(previous, current) {
  const a = readExport(previous),
    b = readExport(current);
  if (a.dimension !== b.dimension) throw Error("Compare the same dimension in both exports");
  const rows = [],
    onlyCurrent = [],
    onlyPrevious = [];
  for (const [key, now] of b.result) {
    const then = a.result.get(key);
    if (!then) {
      onlyCurrent.push(key);
      continue;
    }
    const delta = now.clicks - then.clicks;
    const volume =
      then.ctr === null || now.ctr === null ? null : (now.impressions - then.impressions) * then.ctr;
    rows.push({
      key,
      then,
      now,
      delta,
      impression_component: volume,
      ctr_component: volume === null ? null : delta - volume,
    });
  }
  for (const key of a.result.keys()) if (!b.result.has(key)) onlyPrevious.push(key);
  rows.sort((x, y) => x.delta - y.delta || y.now.impressions - x.now.impressions);
  return {
    dimension: a.dimension,
    matched: rows.length,
    matched_click_delta: rows.reduce((n, r) => n + r.delta, 0),
    onlyCurrent,
    onlyPrevious,
    rows,
  };
}

const pct = (x) => (x === null ? "n/a" : (x * 100).toFixed(2) + "%");
export function render(data) {
  const out = [
    "Search Console · " + data.dimension,
    data.matched + " matched rows · " + data.matched_click_delta + " net clicks on matched rows",
    data.onlyPrevious.length +
      " only in earlier export · " +
      data.onlyCurrent.length +
      " only in later export",
  ];
  for (const [name, group] of [
    ["Largest losses", data.rows.filter((x) => x.delta < 0)],
    ["Largest gains", data.rows.filter((x) => x.delta > 0).reverse()],
  ]) {
    out.push("", name);
    for (const r of group.slice(0, 10)) {
      const { then: a, now: b } = r;
      out.push(
        JSON.stringify(r.key) +
          "  " +
          a.clicks +
          " → " +
          b.clicks +
          " clicks (" +
          r.delta +
          ") · " +
          a.impressions +
          " → " +
          b.impressions +
          " impressions · CTR " +
          pct(a.ctr) +
          " → " +
          pct(b.ctr) +
          " · average position " +
          (a.position ?? "n/a") +
          " → " +
          (b.position ?? "n/a"),
      );
    }
    if (!group.length) out.push("No matched rows in this group.");
  }
  out.push(
    "",
    "Unmatched rows are unknown. Check dates, filters, seasonality and page changes before attributing causes.",
  );
  return out.join("\n");
}

async function main(args) {
  const files = args.filter((x) => x !== "--json");
  if (files.length !== 2) throw Error("Usage: node search-console.mjs earlier.csv later.csv [--json]");
  const result = trends(...(await Promise.all(files.map((f) => readFile(f, "utf8")))));
  console.log(args.includes("--json") ? JSON.stringify(result, null, 2) : render(result));
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
