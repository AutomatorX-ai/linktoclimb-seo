#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { auditHtml, loadPublic } from "./page-audit.mjs";

function pageKey(input) {
  const url = new URL(input);
  if (!/^https?:$/.test(url.protocol) || url.username || url.password)
    throw Error("Expected HTTP(S) page URLs without credentials");
  url.hash = "";
  return url.href;
}

// Use explicit URLs only. Offline captures contain HTML strings, never instructions to open files.
export async function collect(inputs, load = loadPublic) {
  if (!Array.isArray(inputs) || inputs.length < 1 || inputs.length > 30) throw Error("Choose 1–30 pages");
  const keys = inputs.map((input) => pageKey(typeof input === "string" ? input : input.url));
  if (new Set(keys).size !== keys.length) throw Error("Repeated URL in sample");
  const pages = [];
  for (const [i, input] of inputs.entries()) {
    const url = keys[i];
    try {
      const response = typeof input === "string" ? await load(url) : input;
      if (typeof response.html !== "string" || Buffer.byteLength(response.html) > 3_000_000)
        throw Error("Expected HTML up to 3 MB");
      const final = pageKey(response.final ?? response.url);
      const status = response.status ?? null;
      if (status !== null && (!Number.isInteger(status) || status < 100 || status > 599))
        throw Error("Invalid HTTP status");
      const type = response.headers?.["content-type"];
      if (type && !/text\/html|application\/xhtml\+xml/i.test(type) && status < 400)
        throw Error("Response was not HTML");
      const facts = auditHtml(response.html, final);
      pages.push({ ...facts, url, final, status, x_robots_tag: response.headers?.["x-robots-tag"] ?? null });
    } catch (e) {
      pages.push({ url, error: e.message });
    }
  }
  return pages;
}

const usable = (p) => !p.error && (p.status == null || p.status === 200) && p.final === p.url;
export function snapshot(pages) {
  const findings = [];
  const incoming = new Map(pages.map((p) => [p.url, new Set()]));
  const add = (p, check, evidence, priority = "Review") =>
    findings.push({ url: p.url, check, evidence, priority });
  for (const p of pages) {
    if (p.error) {
      add(p, "Unchecked", p.error);
      continue;
    }
    if (p.status >= 400) {
      add(p, "HTTP error", String(p.status), "First");
      continue;
    }
    if (p.final !== p.url) {
      add(p, "Redirect", p.final);
      continue;
    }
    if (!usable(p)) {
      add(p, "Unexpected status", String(p.status));
      continue;
    }
    const directives = [p.meta_robots, p.x_robots_tag].filter(Boolean).join(", ");
    if (/\b(noindex|none)\b/i.test(directives)) add(p, "Indexing directive", directives, "First");
    if (!p.title) add(p, "Missing title", "Empty or absent title element", "First");
    if (!p.meta_description) add(p, "Missing description", "No description in source");
    if (!p.h1.some(Boolean)) add(p, "Missing main heading", "No non-empty H1 in source");
    if (p.canonical_count > 1) add(p, "Multiple canonicals", String(p.canonical_count), "First");
    if (p.canonical_count && p.canonical_url !== p.url)
      add(p, "Check canonical", p.canonical_url ?? "Invalid or empty URL");
    if (p.structured_data.parse_errors.length) add(p, "Invalid JSON-LD", p.structured_data.parse_errors[0]);
    if (p.images.missing_alt) add(p, "Missing alt attribute", p.images.missing_alt + " image(s)");
    for (const target of p.internal_urls) {
      if (p.url !== target) incoming.get(target)?.add(p.url);
    }
  }
  const checked = pages.filter(usable);
  for (const field of ["title", "meta_description"]) {
    const groups = new Map();
    for (const p of checked) {
      const key = p[field]?.trim().toLowerCase();
      if (key) groups.set(key, [...(groups.get(key) ?? []), p]);
    }
    for (const group of groups.values())
      if (group.length > 1) {
        for (const p of group)
          add(
            p,
            field === "title" ? "Duplicate title" : "Duplicate description",
            p[field] +
              " — shared with " +
              group
                .filter((x) => x !== p)
                .map((x) => x.url)
                .join(", "),
          );
      }
  }
  for (const p of pages) {
    const refs = [...incoming.get(p.url)];
    if (usable(p) && checked.length > 1 && !refs.length && new URL(p.url).pathname !== "/")
      add(p, "No incoming links in sample", checked.length + " pages checked");
    if (p.status >= 400 && refs.length) add(p, "Links to failed URL", refs.join(", "), "First");
  }
  findings.sort((a, b) => a.priority.localeCompare(b.priority));
  return { format: "llx-audit-1", pages, findings };
}

export function compare(before, after) {
  if (before.format !== "llx-audit-1" || !Array.isArray(before.pages))
    throw Error("Expected a site-audit JSON baseline");
  const eligible = (s) => new Set(s.pages.filter(usable).map((p) => p.url));
  const old = eligible(before),
    now = eligible(after);
  const shared = (url) => old.has(url) && now.has(url);
  const changed = [...old].some((url) => !now.has(url)) || [...now].some((url) => !old.has(url));
  const previous = new Map(before.pages.map((p) => [p.url, p]));
  const latest = new Map(after.pages.map((p) => [p.url, p]));
  const comparable = (f) => {
    const a = previous.get(f.url),
      b = latest.get(f.url);
    if (!a || !b || a.error || b.error) return false;
    if (["HTTP error", "Unexpected status", "Links to failed URL"].includes(f.check)) {
      return (
        a.status != null &&
        b.status != null &&
        (f.check !== "Links to failed URL" || !changed || b.status === 200)
      );
    }
    if (f.check === "Redirect") return a.status != null && b.status != null && b.status < 400;
    if (f.check === "Indexing directive" && a.x_robots_tag && b.status == null) return false;
    return shared(f.url) && !(changed && /^(Duplicate|No incoming)/.test(f.check));
  };
  const metadata = [];
  for (const [url, page] of latest) {
    if (!shared(url)) continue;
    const prior = previous.get(url);
    for (const field of ["title", "meta_description", "canonical_url", "h1", "meta_robots", "x_robots_tag"]) {
      if (field === "x_robots_tag" && (prior.status == null || page.status == null)) continue;
      if (JSON.stringify(prior[field]) !== JSON.stringify(page[field])) {
        metadata.push({
          url,
          check: field,
          evidence: JSON.stringify(prior[field]) + " → " + JSON.stringify(page[field]),
        });
      }
    }
  }
  const id = (f) => JSON.stringify([f.url, f.check]);
  const past = new Map(before.findings.map((f) => [id(f), f]));
  const current = new Map(after.findings.map((f) => [id(f), f]));
  return {
    metadata,
    new: after.findings.filter((f) => comparable(f) && !past.has(id(f))),
    changed: after.findings.filter(
      (f) => comparable(f) && past.has(id(f)) && past.get(id(f)).evidence !== f.evidence,
    ),
    cleared: before.findings.filter((f) => comparable(f) && !current.has(id(f))),
    unverified: before.findings.filter((f) => !comparable(f)),
    coverage_changed: changed,
    omitted: before.pages.filter((p) => !after.pages.some((q) => q.url === p.url)).map((p) => p.url),
  };
}

const clean = (text) =>
  String(text)
    .replace(/[\x00-\x1f\x7f]/g, " ")
    .replace(/[\\`*_<>{}\[\]|]/g, "\\$&");
export function report(result) {
  const { pages, findings, comparison } = result;
  const lines = [
    "# SEO release check",
    "",
    pages.filter(usable).length +
      " of " +
      pages.length +
      " pages inspected for HTML issues. Static source only.",
  ];
  const section = (name, items) => {
    lines.push("", "## " + name + " (" + items.length + ")");
    for (const f of items)
      lines.push("- **" + clean(f.check) + "** · " + clean(f.url) + " — " + clean(f.evidence));
  };
  if (comparison) {
    if (comparison.coverage_changed)
      lines.push("", "Coverage changed. Cross-page findings need a matched sample.");
    for (const url of comparison.omitted) lines.push("- Omitted · " + clean(url));
    section("New", comparison.new);
    section("Changed evidence", comparison.changed);
    section("Cleared in source", comparison.cleared);
    section("Cannot verify", comparison.unverified);
    section("Page changes", comparison.metadata);
  }
  section(
    "Investigate first",
    findings.filter((f) => f.priority === "First"),
  );
  section(
    "Review",
    findings.filter((f) => f.priority === "Review"),
  );
  lines.push(
    "",
    "Confirm intended indexing and canonical targets. Sample link counts do not establish that a page is orphaned.",
  );
  return lines.join("\n");
}

async function main(args) {
  const flag = (name) => {
    const i = args.indexOf(name);
    if (i < 0) return;
    const value = args.splice(i, 2)[1];
    if (!value || value.startsWith("--")) throw Error("Missing path for " + name);
    return value;
  };
  const json = args.includes("--json");
  if (json) args.splice(args.indexOf("--json"), 1);
  const file = flag("--offline"),
    baseline = flag("--compare");
  if ((file && args.length) || (!file && !args.length))
    throw Error("Use URL ... or --offline pages.json [--compare previous.json] [--json]");
  const inputs = file ? JSON.parse(await readFile(file, "utf8")) : args;
  if (file && (!Array.isArray(inputs) || inputs.some((p) => !p || typeof p.html !== "string")))
    throw Error("Offline mode requires captured HTML for every page");
  const result = snapshot(await collect(inputs));
  if (baseline) result.comparison = compare(JSON.parse(await readFile(baseline, "utf8")), result);
  console.log(json ? JSON.stringify(result, null, 2) : report(result));
  if (result.pages.some((p) => p.error)) process.exitCode = 2;
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
