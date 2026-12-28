#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { isCliEntry } from "./cli-entry.mjs";
import { auditHtml, loadPublic } from "./page-audit.mjs";

import { auditIndex, sourceBody } from "./llms-index.mjs";

function pageKey(input) {
  const url = new URL(input);
  if (!/^https?:$/.test(url.protocol) || url.username || url.password)
    throw Error("Expected HTTP(S) page URLs without credentials");
  url.hash = "";
  return url.href;
}

// Use explicit URLs only. Offline captures contain HTML strings, never instructions to open files.
export async function collect(inputs, load = loadPublic, { aiSearch = false } = {}) {
  if (!Array.isArray(inputs) || inputs.length < 1 || inputs.length > 30) throw Error("Choose 1–30 pages");
  const keys = inputs.map((input) => pageKey(typeof input === "string" ? input : input.url));
  if (new Set(keys).size !== keys.length) throw Error("Repeated URL in sample");
  const pages = [];
  for (const [i, input] of inputs.entries()) {
    const url = keys[i];
    try {
      const response = typeof input === "string" ? (aiSearch ? await load(url, { followRedirects: false }) : await load(url)) : input;
      const body = aiSearch ? (response.html ?? response.text) : response.html;
      if (typeof body !== "string" || Buffer.byteLength(body) > 3_000_000)
        throw Error("Expected HTML up to 3 MB");
      const final = pageKey(response.final ?? response.url);
      const status = response.status ?? null;
      if (status !== null && (!Number.isInteger(status) || status < 100 || status > 599))
        throw Error("Invalid HTTP status");
      const type = response.headers?.["content-type"];
      const markdown = aiSearch && status === 200 && (
        /^text\/(?:markdown|x-markdown)\b/i.test(type ?? "") ||
        (/\.md$/i.test(new URL(final).pathname) && (!type || /^text\/plain\b/i.test(type)))
      );
      if (markdown) {
        pages.push({ url, final, status, content_kind: "markdown", source_body: body.trim() ? "Markdown text present" : "empty Markdown body", x_robots_tag: response.headers?.["x-robots-tag"] ?? null });
        continue;
      }
      if (type && !/text\/html|application\/xhtml\+xml/i.test(type) && status < (aiSearch ? 300 : 400))
        throw Error("Response was not HTML");
      const facts = auditHtml(body, final);
      pages.push({ ...facts, ...(aiSearch && status === 200 ? { source_body: sourceBody(body) } : {}), url, final, status, x_robots_tag: response.headers?.["x-robots-tag"] ?? null });
    } catch (e) {
      pages.push({ url, error: e.message });
    }
  }
  return pages;
}


const AI_CRAWLERS = ["gptbot", "oai-searchbot", "claudebot", "perplexitybot", "google-extended"];

/** Parses robots.txt into the facts a redesign check needs. Only exact `Disallow: /` counts as blocking everything. */
export function parseRobots(text) {
  const groups = [];
  const sitemaps = [];
  let current = null;
  let lastWasAgent = false;
  for (const raw of String(text).split(/\r?\n/)) {
    const m = raw.replace(/#.*/, "").trim().match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === "sitemap") sitemaps.push(value);
    else if (key === "user-agent") {
      if (!current || !lastWasAgent) groups.push((current = { agents: [], rules: [] }));
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (current && (key === "disallow" || key === "allow")) current.rules.push({ type: key, path: value });
    }
  }
  const blocksAll = (rules) =>
    rules.some((r) => r.type === "disallow" && r.path === "/") &&
    !rules.some((r) => r.type === "allow" && r.path === "/");
  const named = (agent) => groups.filter((g) => g.agents.includes(agent)).flatMap((g) => g.rules);
  const effective = (agent) => {
    const own = named(agent);
    return own.length ? own : named("*");
  };
  return {
    status: 200,
    blocks_all: blocksAll(effective("googlebot")),
    ai_blocked: AI_CRAWLERS.filter((a) => blocksAll(named(a))),
    sitemaps: [...new Set(sitemaps)].slice(0, 20),
    rules: groups.flatMap((g) => g.rules.map((r) => `${g.agents.join(",")} ${r.type}: ${r.path}`)).slice(0, 200),
  };
}

// Also classify old snapshots that stored only an HTTP status or a fetch error.
function robotsState(facts) {
  if (!facts) return "not captured";
  if (facts.error) return "unavailable";
  if (facts.status === 404 || facts.status === 410) return "missing";
  return facts.status === 200 ? "present" : "unavailable";
}

function robotsFacts(status, text) {
  if (status !== 200) return { status, blocks_all: false, ai_blocked: [], sitemaps: [], rules: [] };
  if (typeof text !== "string") return { status, error: "No robots.txt body was captured" };
  return parseRobots(text);
}

function robotsEvidence(facts) {
  const state = robotsState(facts);
  if (facts?.error) return state + " (" + facts.error + ")";
  return facts?.status == null ? state : state + " (HTTP " + facts.status + ")";
}

function robotsFailures(robots) {
  return Object.entries(robots ?? {})
    .filter(([, facts]) => robotsState(facts) === "unavailable")
    .map(([origin, facts]) => ({
      url: origin + "/robots.txt",
      check: "robots.txt unavailable",
      evidence: robotsEvidence(facts),
    }));
}

// Offline captures may include an item whose URL path is /robots.txt (body in `text` or `html`). Live runs fetch
// /robots.txt once per origin. Sitemap files are not fetched: only `Sitemap:` lines in robots.txt are compared.
export async function collectAll(inputs, load = loadPublic, { aiSearch = false } = {}) {
  if (!Array.isArray(inputs)) throw Error("Choose 1–30 pages");
  const isRobots = (i) => typeof i !== "string" && new URL(i.url).pathname === "/robots.txt";
  const isIndex = (i) => aiSearch && typeof i !== "string" && new URL(i.url).href === new URL(i.url).origin + "/llms.txt";
  const rest = inputs.filter((i) => !isRobots(i) && !isIndex(i));
  const origins = new Set(rest.map(i => new URL(typeof i === "string" ? i : i.url).origin));
  if (aiSearch && origins.size !== 1) throw Error("--llms needs a page sample from one site origin");
  if (aiSearch && inputs.filter(isIndex).length > 1) throw Error("Supply one root llms.txt capture");
  const pages = await collect(rest, load, { aiSearch });
  const robots = {};
  for (const r of inputs.filter(isRobots)) robots[new URL(r.url).origin] = robotsFacts(r.status ?? 200, r.text ?? r.html);
  if (rest.some((i) => typeof i === "string")) {
    for (const origin of new Set(pages.map((p) => new URL(p.url).origin))) {
      if (robots[origin]) continue;
      try {
        const r = aiSearch ? await load(origin + "/robots.txt", { followRedirects: false }) : await load(origin + "/robots.txt");
        robots[origin] = robotsFacts(r.status, r.html);
      } catch (e) {
        robots[origin] = { error: e.message };
      }
    }
  }
  if (!aiSearch) return { pages, robots };
  const [origin] = origins;
  const capture = inputs.find(i => isIndex(i) && new URL(i.url).origin === origin);
  const llms_index = await auditIndex({ origin, capture, live: rest.some(i => typeof i === "string"), robots: robots[origin], pages, load });
  return { pages, robots, llms_index };
}

const usable = (p) => !p.error && !p.content_kind && (p.status == null || p.status === 200) && p.final === p.url;
export function snapshot(pages, robots = {}) {
  const findings = [];
  const incoming = new Map(pages.map((p) => [p.url, new Set()]));
  const add = (p, check, evidence, priority = "Review") =>
    findings.push({ url: p.url, check, evidence, priority });
  for (const p of pages) {
    if (p.content_kind === "markdown") continue; // Evidence for the optional index, not an HTML page.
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
    if (p.needs_javascript)
      add(p, "Almost no text in source", `${p.word_count} words and no links before JavaScript runs. Check the rendered page`, "First");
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
  const robots_findings = Object.entries(robots)
    .filter(([, r]) => r.blocks_all)
    .map(([origin]) => ({ url: origin + "/robots.txt", check: "robots.txt blocks crawling", evidence: "Disallow: / applies to Googlebot", priority: "First" }));
  return { format: "ltc-audit-1", pages, findings, robots, robots_findings, robots_unavailable: robotsFailures(robots) };
}

export function compare(before, after, { rebase } = {}) {
  if (before.format !== "ltc-audit-1" || !Array.isArray(before.pages))
    throw Error("Expected a site-audit JSON baseline");
  const currentKey = comparisonKey(rebase);
  const eligible = (s, key = (url) => url) => new Set(s.pages.filter(usable).map((p) => key(p.url)));
  const old = eligible(before),
    now = eligible(after, currentKey);
  const shared = (key) => old.has(key) && now.has(key);
  const changed = [...old].some((key) => !now.has(key)) || [...now].some((key) => !old.has(key));
  const previous = new Map(before.pages.map((p) => [p.url, p]));
  const latest = new Map(after.pages.map((p) => [currentKey(p.url), p]));
  if (rebase && latest.size < new Set(after.pages.map((p) => p.url)).size)
    throw Error("The preview and production sample contain overlapping page URLs after --rebase");
  const comparable = (f, key = f.url) => {
    const a = previous.get(key),
      b = latest.get(key);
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
    return shared(key) && !(changed && /^(Duplicate|No incoming)/.test(f.check));
  };
  const metadata = [];
  for (const [key, page] of latest) {
    if (!shared(key)) continue;
    const prior = previous.get(key);
    const { url } = page;
    const lost = (prior.structured_data?.types ?? []).filter((t) => !(page.structured_data?.types ?? []).includes(t));
    const gained = (page.structured_data?.types ?? []).filter((t) => !(prior.structured_data?.types ?? []).includes(t));
    if (lost.length) metadata.push({ url, check: "structured data removed", evidence: lost.join(", "), priority: "First" });
    if (gained.length) metadata.push({ url, check: "structured data added", evidence: gained.join(", ") });
    const h2 = (p) => (p.outline ?? []).filter((l) => /^ {2}h2 /.test(l));
    if (JSON.stringify(h2(prior)) !== JSON.stringify(h2(page)))
      metadata.push({ url, check: "h2 headings", evidence: `${h2(prior).length} → ${h2(page).length} headings` });
    const words = [prior.word_count ?? 0, page.word_count ?? 0];
    if (words[0] >= 100 && words[1] < words[0] * 0.6)
      metadata.push({ url, check: "content shrank", evidence: `${words[0]} → ${words[1]} words`, priority: "First" });
    const links = [prior.links?.internal ?? 0, page.links?.internal ?? 0];
    if (links[0] >= 4 && links[1] <= links[0] / 2)
      metadata.push({ url, check: "internal links dropped", evidence: `${links[0]} → ${links[1]} links`, priority: "First" });
    for (const field of ["title", "meta_description", "canonical_url", "h1", "meta_robots", "x_robots_tag"]) {
      if (field === "x_robots_tag" && (prior.status == null || page.status == null)) continue;
      let canonicalContext = "";
      if (field === "canonical_url" && key !== url && prior[field] && page[field]) {
        const wasOnSite = onSameOrigin(prior.url, prior[field]);
        const onSite = onSameOrigin(url, page[field]);
        // Equivalent same-origin canonicals are unchanged across environments. A canonical pointing
        // from preview to production instead of to the preview itself must still be visible.
        if (wasOnSite && onSite && prior[field] === currentKey(page[field])) continue;
        if (wasOnSite !== onSite) canonicalContext = onSite ? " (now same-origin)" : " (now cross-origin)";
      }
      if (canonicalContext || JSON.stringify(prior[field]) !== JSON.stringify(page[field])) {
        metadata.push({
          url,
          check: field,
          evidence: JSON.stringify(prior[field]) + " → " + JSON.stringify(page[field]) + canonicalContext,
        });
      }
    }
  }
  const robots = [];
  const robotsUnverified = [];
  const beforeRobots = before.robots ?? {};
  const afterRobots = new Map(Object.entries(after.robots ?? {}).map(([origin, facts]) => [currentKey(origin), { origin, facts }]));
  if (afterRobots.size !== Object.keys(after.robots ?? {}).length)
    throw Error("The preview and production sample contain overlapping robots.txt origins after --rebase");
  for (const key of new Set([...Object.keys(beforeRobots), ...afterRobots.keys()])) {
    const previous = beforeRobots[key];
    const observed = afterRobots.get(key);
    const latest = observed?.facts;
    const url = (observed?.origin ?? key) + "/robots.txt";
    const beforeState = robotsState(previous), afterState = robotsState(latest);
    if (["not captured", "unavailable"].some((state) => state === beforeState || state === afterState)) {
      robotsUnverified.push({
        url,
        check: "robots.txt could not be compared",
        evidence: "Baseline " + robotsEvidence(previous) + "; current " + robotsEvidence(latest),
        baseline_url: previous ? key + "/robots.txt" : null,
        current_url: observed ? url : null,
        baseline_state: beforeState,
        current_state: afterState,
      });
      continue;
    }
    // 404 and 410 are confirmed absent, unlike a failed capture, and can be compared to a present file.
    const was = beforeState === "present" ? previous : { rules: [], ai_blocked: [], sitemaps: [] };
    const now_ = afterState === "present" ? latest : { rules: [], ai_blocked: [], sitemaps: [] };
    if (now_.blocks_all && !was.blocks_all)
      robots.push({ url, check: "robots.txt now blocks crawling", evidence: "Disallow: / applies to Googlebot", priority: "First" });
    const newlyBlocked = now_.ai_blocked.filter((a) => !was.ai_blocked.includes(a));
    if (newlyBlocked.length) robots.push({ url, check: "AI crawlers newly blocked", evidence: newlyBlocked.join(", ") });
    const added = now_.rules.filter((r) => !was.rules.includes(r)).slice(0, 5);
    const removed = was.rules.filter((r) => !now_.rules.includes(r)).slice(0, 5);
    if (added.length || removed.length)
      robots.push({ url, check: "robots.txt rules changed", evidence: [...added.map((r) => "+ " + r), ...removed.map((r) => "- " + r)].join("; ") });
    if (JSON.stringify(was.sitemaps) !== JSON.stringify(now_.sitemaps.map(currentKey)))
      robots.push({ url, check: "Sitemap lines changed", evidence: `${was.sitemaps.length} → ${now_.sitemaps.length} sitemap(s)` });
  }
  const id = (f, key = f.url) => JSON.stringify([key, f.check]);
  const past = new Map(before.findings.map((f) => [id(f), f]));
  const current = new Map(after.findings.map((f) => [id(f, currentKey(f.url)), f]));
  return {
    metadata,
    robots,
    robots_unverified: robotsUnverified.length > 0,
    robots_unverified_origins: robotsUnverified,
    new: after.findings.filter((f) => comparable(f, currentKey(f.url)) && !past.has(id(f, currentKey(f.url)))),
    changed: after.findings.filter((f) => {
      const key = currentKey(f.url);
      return comparable(f, key) && past.has(id(f, key)) && past.get(id(f, key)).evidence !== f.evidence;
    }),
    cleared: before.findings.filter((f) => comparable(f) && !current.has(id(f))),
    unverified: before.findings.filter((f) => !comparable(f)),
    coverage_changed: changed,
    omitted: before.pages.filter((p) => !latest.has(p.url)).map((p) => p.url),
  };
}

function onSameOrigin(url, target) {
  if (!target) return false;
  try {
    return new URL(url).origin === new URL(target).origin;
  } catch {
    return false;
  }
}

/** Use exact parsed origins only for comparison keys. Never edit the captured snapshot or display URLs. */
export function comparisonKey(spec) {
  if (spec === undefined) return (url) => url;
  const [from, to, ...extra] = String(spec).split("=");
  const origin = (v) => {
    try {
      const u = new URL(v);
      return /^https?:$/.test(u.protocol) && u.origin === v ? v : null;
    } catch {
      return null;
    }
  };
  if (extra.length || !origin(from) || !origin(to)) throw Error("Use --rebase https://preview.example.com=https://example.com (origins only)");
  return (url) => {
    if (url === from) return to;
    try {
      const parsed = new URL(url);
      return /^https?:$/.test(parsed.protocol) && parsed.origin === from && !parsed.username && !parsed.password
        ? to + parsed.href.slice(from.length)
        : url;
    } catch {
      return url;
    }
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
  if (result.llms_index) {
    const index = result.llms_index;
    lines.push("", "## AI search: optional llms.txt", "", clean(index.url) + ": **" + index.state + "**" + (index.status ? " (HTTP " + index.status + ")." : "."));
    for (const note of index.notes) lines.push("- " + note);
    for (const link of index.links) lines.push("- " + clean(link.url) + ": " + link.evidence.join("; ") + (link.status ? " (HTTP " + link.status + ")" : ""));
    lines.push("Not checked: " + index.outside_sample + " same-origin links outside the sample; " + index.external + " external; " + index.excluded + " excluded entries." + (index.truncated ? " Index link limit reached." : ""));
    if (index.sample_not_listed?.length) lines.push("Sample URLs not seen in recognized index links (informational): " + index.sample_not_listed.map(clean).join(", "));
    lines.push("This is a curated index, not a sitemap or crawler permission. These observations do not prove indexing or citations.");
  }
  if (comparison) {
    if (comparison.coverage_changed)
      lines.push("", "Coverage changed. Cross-page findings need a matched sample.");
    for (const url of comparison.omitted) lines.push("- Omitted · " + clean(url));
    section("New", comparison.new);
    section("Changed evidence", comparison.changed);
    section("Cleared in source", comparison.cleared);
    section("Cannot verify", comparison.unverified);
    section("Lost markup, content or links", comparison.metadata.filter((m) => m.priority === "First"));
    section("Page changes", comparison.metadata.filter((m) => m.priority !== "First"));
    section("robots.txt", comparison.robots ?? []);
    if (comparison.robots_unverified_origins?.length)
      section("Cannot verify robots.txt", comparison.robots_unverified_origins);
  } else if (result.robots_unavailable?.length) {
    section("Cannot verify robots.txt", result.robots_unavailable);
  }
  section("Investigate first", [
    ...findings.filter((f) => f.priority === "First"),
    ...(result.robots_findings ?? []),
  ]);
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
  const aiSearch = args.includes("--llms");
  if (aiSearch) args.splice(args.indexOf("--llms"), 1);
  const json = args.includes("--json");
  if (json) args.splice(args.indexOf("--json"), 1);
  const file = flag("--offline"),
    baseline = flag("--compare"),
    rebaseSpec = flag("--rebase");
  if (aiSearch && baseline) throw Error("Run --llms separately from --compare");
  if ((file && args.length) || (!file && !args.length))
    throw Error("Use URL ... or --offline pages.json [--compare previous.json] [--rebase preview-origin=baseline-origin] [--json]");
  if (rebaseSpec && !baseline) throw Error("--rebase requires --compare");
  const inputs = file ? JSON.parse(await readFile(file, "utf8")) : args;
  if (file && (!Array.isArray(inputs) || inputs.some((p) => !p || (typeof p.html !== "string" && typeof p.text !== "string"))))
    throw Error("Offline mode requires captured HTML for every page");
  const collected = await collectAll(inputs, loadPublic, { aiSearch });
  const result = snapshot(collected.pages, collected.robots);
  if (aiSearch) result.llms_index = collected.llms_index;
  if (baseline) result.comparison = compare(JSON.parse(await readFile(baseline, "utf8")), result, { rebase: rebaseSpec });
  console.log(json ? JSON.stringify(result, null, 2) : report(result));
  const baselineUnavailable = result.comparison?.robots_unverified_origins.some((r) => r.baseline_state === "unavailable");
  if (result.pages.some((p) => p.error) || result.robots_unavailable.length || baselineUnavailable || result.llms_index?.state === "unverified") process.exitCode = 2;
}
if (isCliEntry(import.meta.url))
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
