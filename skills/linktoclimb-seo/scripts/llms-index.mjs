// Optional evidence for the existing AI search module. Index contents never trigger network requests.
import { isPrivateHost } from "./page-audit.mjs";

export const MAX_INDEX_BYTES = 128 * 1024;
const MAX_LINKS = 100;

export function sourceBody(html) {
  const body = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|template|noscript|head)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ");
  const text = (body.match(/<body\b[^>]*>([\s\S]*?)(?:<\/body\s*>|$)/i)?.[1] ?? body)
    .replace(/<[^>]+>/g, " ").replace(/(?:&nbsp;|&#160;|\s)+/gi, " ").trim();
  return !text ? "no body text in source" : /^(?:loading|please wait|enable javascript)(?:[\s.…!]+)?$/i.test(text)
    ? "loading-only text in source" : "text present in source";
}

function approvedOrigin(origin) {
  const u = new URL(origin);
  return u.origin === origin && ["http:", "https:"].includes(u.protocol) && !isPrivateHost(u.hostname);
}

// Do not fetch the optional index if applicable rules might prevent this audit client reading it.
// The path is ASCII and fixed. Unknown/truncated rule evidence is not treated as permission.
export function mayReadIndex(robots) {
  if ([404, 410].includes(robots?.status) && !robots.error) return true;
  if (!robots || robots.status !== 200 || robots.error || robots.rules.length >= 200) return false;
  const matches = [];
  for (const line of robots.rules) {
    const match = /^(\S+) (allow|disallow): (.*)$/.exec(line);
    if (!match) return false;
    for (const agent of match[1].split(",")) {
      if (agent === "*" || "linktoclimb-seo-skill".includes(agent)) matches.push({ agent, type: match[2], path: match[3] });
    }
  }
  const scoped = matches; // In doubt, honor a wildcard disallow too.
  // Be conservative with uncommon patterns. Only decline; never override a possible disallow.
  return !scoped.some(({type, path}) => {
    if (type !== "disallow" || !path) return false;
    let rule;
    try { rule = decodeURIComponent(path); } catch { return true; }
    const [prefix] = rule.split("*");
    return prefix.endsWith("$") ? prefix.slice(0, -1) === "/llms.txt" : "/llms.txt".startsWith(prefix);
  });
}

function sampleState(page) {
  if (page.error || page.status == null) return ["unverified"];
  if ((page.status >= 300 && page.status < 400) || page.final !== page.url) return ["redirected"];
  if ([404, 410].includes(page.status)) return ["broken"];
  if (page.status !== 200) return ["unverified"];
  const facts = [page.source_body ?? "body not checked"];
  if (/\b(noindex|none)\b/i.test([page.meta_robots, page.x_robots_tag].filter(Boolean).join(", "))) facts.push("noindex observed");
  if (page.canonical_count && page.canonical_url !== page.url) facts.push("check canonical");
  return facts;
}

export async function auditIndex({ origin, capture, live, robots, pages, load }) {
  if (!approvedOrigin(origin)) throw Error("Choose a public HTTP(S) site origin");
  const url = origin + "/llms.txt";
  let response = capture;
  const result = { url, state: "unverified", links: [], sample_not_listed: null, outside_sample: 0, external: 0, excluded: 0, truncated: false, notes: [] };
  if (live && !response) {
    if (!mayReadIndex(robots)) return { ...result, notes: ["Skipped: robots.txt disallows this request or could not be verified."] };
    try { response = await load(url, { followRedirects: false, maxBytes: MAX_INDEX_BYTES }); }
    catch { return { ...result, notes: ["Index fetch did not complete within network or size limits."] }; }
  }
  if (!response || response.error || !Number.isInteger(response.status)) return { ...result, notes: ["No verified HTTP response."] };
  result.status = response.status;
  if ((response.final ?? response.url) !== url || (response.status >= 300 && response.status < 400))
    return { ...result, notes: ["Root index redirects; destination not verified."] };
  if ([404, 410].includes(response.status)) return { ...result, state: "absent", notes: ["Optional file; no SEO action required."] };
  if (response.status !== 200) return { ...result, notes: ["Non-success response; not evidence of absence."] };
  const text = response.text ?? response.html;
  if (typeof text !== "string" || Buffer.byteLength(text) > MAX_INDEX_BYTES)
    return { ...result, notes: ["Missing or oversized capture."] };
  if (/text\/html|application\/xhtml/i.test(response.headers?.["content-type"] ?? "") ||
      /^(?:\uFEFF|\s)*(?:<!doctype\s+html|<html\b|<head\b|<body\b|<div\b|<script\b)/i.test(text))
    return { ...result, state: "review", notes: ["HTML returned instead of a Markdown index."] };
  result.state = "present";
  const lines = text.replace(/^\uFEFF/, "").replace(/<!--[\s\S]*?-->/g, "").split(/\r?\n/);
  if (!/^#\s+\S/.test(lines.find(l => l.trim())?.trim() ?? "")) {
    result.state = "review";
    result.notes.push("Expected a first-level Markdown title at the start.");
  }
  const sample = new Map(pages.map(p => [p.url, p]));
  const seen = new Set();
  let fence = "", count = 0;
  for (const line of lines) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) { if (!fence) fence = marker; else if (marker.startsWith(fence)) fence = ""; continue; }
    if (fence) continue;
    // Bounded inline Markdown list links only, not images, arbitrary prose or executable directives.
    const m = /^\s*[-*+]\s+\[[^\]\r\n]+\]\(\s*(?:<([^>\r\n]+)>|([^\s()]+))(?:\s+["'][^\r\n]*?["'])?\s*\)/.exec(line);
    if (!m) continue;
    if (++count > MAX_LINKS) { result.truncated = true; break; }
    let target;
    try { target = new URL(m[1] ?? m[2], url); } catch { result.excluded++; continue; }
    if (!/^https?:$/.test(target.protocol) || target.username || target.password || target.search || isPrivateHost(target.hostname)) { result.excluded++; continue; }
    target.hash = "";
    if (seen.has(target.href)) continue;
    seen.add(target.href);
    if (target.origin !== origin) { result.external++; continue; }
    const page = sample.get(target.href);
    if (!page) { result.outside_sample++; continue; }
    result.links.push({ url: page.url, status: page.status, evidence: sampleState(page) });
  }
  if (!result.truncated && result.state === "present") {
    // Only compare the approved, public sample with parsed entries; a curated file need not list everything.
    result.sample_not_listed = [...sample.keys()].filter(u => new URL(u).origin === origin && !new URL(u).search && !seen.has(u));
  }
  if (!count) result.notes.push("No supported Markdown list links found; check the intended format.");
  return result;
}
