#!/usr/bin/env node
/**
 * Extracts on-page SEO facts from one public web page or a local HTML file. Read-only; no dependencies.
 *
 *   node page-audit.mjs https://example.com/page [--json]
 *   node page-audit.mjs ./saved-page.html [--json]
 *
 * It refuses non-http(s) URLs and obvious private/loopback hosts so it can't be pointed at internal services.
 * Page content is reported as data; nothing in it is executed or followed.
 */
import { readFile } from "node:fs/promises";
import { lookup } from "node:dns";
import { get as httpGet } from "node:http";
import { get as httpsGet } from "node:https";
import { isIP } from "node:net";
import { isCliEntry } from "./cli-entry.mjs";

const MAX_BYTES = 3_000_000;

export function isPrivateHost(hostname) {
  const h = hostname
    .replace(/^\[|\]$/g, "")
    .toLowerCase()
    .replace(/\.$/, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".internal") || h.endsWith(".local"))
    return true;
  if (isIP(h) === 4) {
    const [a, b] = h.split(".").map(Number);
    return (
      a >= 224 ||
      (a === 198 && (b === 18 || b === 19)) ||
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  if (isIP(h) === 6)
    return !/^[23][a-f0-9]{3}:/.test(h) || h.startsWith("2002:") || h.startsWith("2001:db8:");
  return false;
}

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i"));
  return m ? (m[2] ?? m[3] ?? m[4] ?? "") : null;
}

const decode = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

/** Pure function: HTML in, facts out. */
export function auditHtml(html, pageUrl) {
  html = html.replace(/<!--[\s\S]*?-->/g, "");
  const source = html;
  html = html.replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");
  const base = pageUrl ? new URL(pageUrl) : null;
  const baseHref = attr(html.match(/<base\b[^>]*>/i)?.[0] ?? "", "href");
  const resolve = (href) => {
    if (!href) return null;
    try {
      const url = new URL(
        decode(href),
        baseHref ? new URL(baseHref, base ?? undefined) : (base ?? undefined),
      );
      if (!/^https?:$/.test(url.protocol) || url.username || url.password) return null;
      url.hash = "";
      return url;
    } catch {
      return null;
    }
  };
  const internalUrls = new Set();
  const metas = html.match(/<meta\b[^>]*>/gi) ?? [];
  const metaByName = (n) => metas.find((t) => (attr(t, "name") ?? "").toLowerCase() === n);
  const links = html.match(/<link\b[^>]*>/gi) ?? [];
  const canonicalTag = links.find((t) =>
    (attr(t, "rel") ?? "").toLowerCase().split(/\s+/).includes("canonical"),
  );
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({
    level: Number(m[1]),
    text: decode(m[2].replace(/<[^>]+>/g, " ")),
  }));
  const images = html.match(/<img\b[^>]*>/gi) ?? [];
  const missingAlt = images.filter((t) => attr(t, "alt") === null).map((t) => attr(t, "src"));
  let internal = 0;
  let external = 0;
  const nofollow = [];
  for (const a of html.match(/<a\b[^>]*>/gi) ?? []) {
    const href = attr(a, "href");
    if (!href || href.startsWith("#") || /^(mailto|tel|javascript):/i.test(href)) continue;
    const abs = resolve(href);
    if (!abs) continue;
    if (base && abs.origin === base.origin) {
      internal++;
      internalUrls.add(abs.href);
    } else external++;
    if (/nofollow|sponsored|ugc/i.test(attr(a, "rel") ?? "")) nofollow.push(abs.href);
  }
  const jsonLdTypes = [];
  const jsonLdErrors = [];
  for (const m of source.matchAll(
    /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const data = JSON.parse(m[1]);
      const items = Array.isArray(data) ? data : data["@graph"] ? data["@graph"] : [data];
      for (const i of items) if (i && i["@type"]) jsonLdTypes.push(...[].concat(i["@type"]));
    } catch (e) {
      jsonLdErrors.push(String(e.message).slice(0, 120));
    }
  }
  const text = decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  );
  const words = text ? text.split(" ").length : 0;
  const description = metaByName("description");
  const robots = metas
    .filter((t) => /^(robots|googlebot)$/i.test(attr(t, "name") ?? ""))
    .map((t) => attr(t, "content"))
    .filter(Boolean)
    .join(", ");
  return {
    url: pageUrl ?? null,
    title: title ? decode(title) : null,
    title_length: title ? decode(title).length : 0,
    meta_description: description ? decode(attr(description, "content") ?? "") : null,
    meta_robots: robots || null,
    internal_urls: [...internalUrls],
    canonical_url: canonicalTag ? (resolve(attr(canonicalTag, "href"))?.href ?? null) : null,
    canonical_count: links.filter((t) => /(?:^|\s)canonical(?:\s|$)/i.test(attr(t, "rel") ?? "")).length,
    canonical: canonicalTag ? attr(canonicalTag, "href") : null,
    lang: html.match(/<html\b[^>]*\blang\s*=\s*["']?([^"'\s>]+)/i)?.[1] ?? null,
    viewport: Boolean(metaByName("viewport")),
    h1: headings.filter((h) => h.level === 1).map((h) => h.text),
    outline: headings.map((h) => `${"  ".repeat(h.level - 1)}h${h.level} ${h.text}`),
    word_count: words,
    // An app shell: scripts to run, but hardly any text and no links until they do.
    needs_javascript: words < 50 && internal + external === 0 && /<script\b[^>]*\ssrc\s*=/i.test(source),
    links: { internal, external, nofollow_or_sponsored: nofollow.length },
    images: {
      total: images.length,
      missing_alt: missingAlt.length,
      missing_alt_sources: missingAlt.slice(0, 20),
    },
    structured_data: { types: [...new Set(jsonLdTypes)], parse_errors: jsonLdErrors },
  };
}

// Validate the address used by the connection itself, including every redirect.
function publicLookup(host, options, callback) {
  lookup(host, { all: true }, (error, addresses) => {
    if (error) return callback(error);
    if (!addresses.length || addresses.some((a) => isPrivateHost(a.address))) {
      return callback(new Error("refusing non-public address"));
    }
    if (options.all) callback(null, addresses);
    else callback(null, addresses[0].address, addresses[0].family);
  });
}

export async function loadPublic(target, { followRedirects = true, maxBytes = MAX_BYTES } = {}) {
  let url = new URL(target);
  const signal = AbortSignal.timeout(15000);
  for (let hop = 0; hop <= 5; hop++) {
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || isPrivateHost(url.hostname)) {
      throw new Error("expected a public HTTP(S) URL without credentials");
    }
    const get = url.protocol === "https:" ? httpsGet : httpGet;
    const res = await new Promise((resolve, reject) => {
      get(
        url,
        {
          signal,
          agent: false,
          lookup: publicLookup,
          headers: { "user-agent": "linktoclimb-seo-skill/0.2", "accept-encoding": "identity" },
        },
        resolve,
      ).on("error", reject);
    });
    if (followRedirects && [301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
      res.destroy();
      url = new URL(res.headers.location, url);
      continue;
    }
    const chunks = [];
    let bytes = 0;
    for await (const chunk of res) {
      bytes += chunk.length;
      if (bytes > Math.min(maxBytes, MAX_BYTES)) throw new Error("response exceeds byte limit");
      chunks.push(chunk);
    }
    return {
      html: Buffer.concat(chunks).toString("utf8"),
      url: url.href,
      status: res.statusCode,
      headers: res.headers,
    };
  }
  throw new Error("too many redirects");
}

async function load(target) {
  if (/^https?:\/\//i.test(target)) return loadPublic(target);
  if (/^[a-z]+:\/\//i.test(target)) throw new Error("unsupported URL");
  return { html: await readFile(target, "utf8"), url: null, status: null, headers: {} };
}

async function main() {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("--"));
  if (!target) {
    console.error("usage: node page-audit.mjs <url-or-file> [--json]");
    process.exit(2);
  }
  const page = await load(target);
  const facts = {
    status: page.status,
    x_robots_tag: page.headers["x-robots-tag"] ?? null,
    ...auditHtml(page.html, page.url ?? undefined),
  };
  if (args.includes("--json")) {
    console.log(JSON.stringify(facts, null, 2));
    return;
  }
  console.log(`URL:              ${facts.url ?? target} ${facts.status ? `(HTTP ${facts.status})` : ""}`);
  console.log(`Title (${facts.title_length}):       ${facts.title ?? "MISSING"}`);
  console.log(`Meta description: ${facts.meta_description ?? "MISSING"}`);
  console.log(`Robots:           meta=${facts.meta_robots ?? "none"} header=${facts.x_robots_tag ?? "none"}`);
  console.log(`Canonical:        ${facts.canonical ?? "none"}`);
  console.log(`H1:               ${facts.h1.length ? facts.h1.join(" | ") : "MISSING"}`);
  console.log(`Words:            ${facts.word_count}`);
  console.log(`Links:            ${facts.links.internal} internal, ${facts.links.external} external`);
  console.log(`Images:           ${facts.images.total} total, ${facts.images.missing_alt} without alt`);
  console.log(
    `Structured data:  ${facts.structured_data.types.join(", ") || "none"}${facts.structured_data.parse_errors.length ? " (parse errors!)" : ""}`,
  );
  console.log("Outline:");
  for (const line of facts.outline.slice(0, 40)) console.log(`  ${line}`);
}

if (isCliEntry(import.meta.url)) {
  main().catch((e) => {
    console.error(`error: ${e.message}`);
    process.exit(1);
  });
}
