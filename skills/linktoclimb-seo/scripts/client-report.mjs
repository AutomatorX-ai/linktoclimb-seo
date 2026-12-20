#!/usr/bin/env node
// Client report: a self-contained interactive HTML file that also prints cleanly to PDF. Local only, no account.
// Input is a JSON summary prepared by the agent from observed evidence. All text is escaped; no remote scripts.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HEX = /^#[0-9a-f]{6}$/i;
const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const PRIORITIES = ["First", "High", "Medium", "Low"];

function logoSrc(logo) {
  if (!logo) return null;
  if (/^data:image\/(png|jpeg|svg\+xml|webp);base64,[a-z0-9+/=]+$/i.test(logo) && logo.length < 400_000) return logo;
  try {
    const u = new URL(logo);
    return u.protocol === "https:" && !u.username && !u.password ? u.href : null;
  } catch {
    return null;
  }
}

/** Builds the HTML. Before-and-after values appear only when both sides exist. */
export function renderReport(input) {
  const brand = input.agency ?? {};
  const primary = HEX.test(brand.colors?.primary ?? "") ? brand.colors.primary : "#1f3a5f";
  const accent = HEX.test(brand.colors?.accent ?? "") ? brand.colors.accent : "#0f8b8d";
  const logo = logoSrc(brand.logo);
  const findings = (input.findings ?? []).map((f) => ({ ...f, priority: PRIORITIES.includes(f.priority) ? f.priority : "Medium" }));
  const metrics = (input.metrics ?? []).filter((m) => m.label);
  const comparable = metrics.filter((m) => m.before != null && m.after != null);
  const single = metrics.filter((m) => !(m.before != null && m.after != null));
  const missing = [...(input.missing_data ?? [])];
  if (metrics.length === 0) missing.push("No performance data was supplied, so traffic changes are not reported.");
  const verified = input.verified_changes ?? [];
  const section = (title, body) => (body ? `<section><h2>${esc(title)}</h2>${body}</section>` : "");
  const list = (items) => (items.length ? `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : "");
  const counts = PRIORITIES.map((p) => [p, findings.filter((f) => f.priority === p).length]).filter(([, n]) => n);
  return `<!DOCTYPE html>
<html lang="${esc(input.language ?? "en")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>${esc(input.title ?? `SEO report for ${input.site ?? "your website"}`)}</title>
<style>
:root{--primary:${primary};--accent:${accent}}
body{font:15px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;color:#1b1f24;max-width:960px;margin:0 auto;padding:32px 24px}
header{display:flex;align-items:center;gap:16px;border-bottom:3px solid var(--primary);padding-bottom:16px}
header img{max-height:48px;max-width:180px}
h1{margin:0;font-size:26px;color:var(--primary)}h2{color:var(--primary);margin-top:32px}
.meta{color:#57606a;font-size:13px}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{border:1px solid #d0d7de;padding:8px;text-align:left;vertical-align:top}
th{background:#f6f8fa}.tag{display:inline-block;padding:1px 8px;border-radius:10px;background:var(--accent);color:#fff;font-size:12px}
.filters button{border:1px solid var(--primary);background:#fff;color:var(--primary);border-radius:14px;padding:3px 10px;margin:0 4px 8px 0;cursor:pointer}
.filters button[aria-pressed=true]{background:var(--primary);color:#fff}
@media print{.filters{display:none}tr{break-inside:avoid}section{break-inside:auto}body{padding:0}a{color:inherit}}
</style>
</head>
<body>
<header>${logo ? `<img src="${esc(logo)}" alt="${esc(brand.name ?? "Agency logo")}">` : ""}<div><h1>${esc(input.title ?? "SEO report")}</h1>
<div class="meta">${esc(input.site ?? "")}${input.date ? ` · ${esc(input.date)}` : ""}${brand.name ? ` · Prepared by ${esc(brand.name)}` : ""}</div></div></header>
${section("Executive summary", input.summary ? `<p>${esc(input.summary)}</p>` : "")}
${section("Site and audit scope", input.scope ? `<p>${esc(input.scope)}</p>` : "")}
${section(
  "Findings",
  findings.length
    ? `<div class="filters" role="group" aria-label="Filter by priority"><button type="button" data-p="all" aria-pressed="true">All (${findings.length})</button>${counts
        .map(([p, n]) => `<button type="button" data-p="${p}" aria-pressed="false">${p} (${n})</button>`)
        .join("")}</div>
<table><thead><tr><th>Priority</th><th>Area</th><th>Page or template</th><th>Evidence</th><th>Recommendation</th><th>How to verify</th></tr></thead><tbody>
${findings
  .map(
    (f) =>
      `<tr data-p="${f.priority}"><td><span class="tag">${esc(f.priority)}</span></td><td>${esc(f.area)}</td><td>${esc(f.url)}</td><td>${esc(f.evidence)}</td><td>${esc(f.recommendation)}</td><td>${esc(f.verify)}</td></tr>`,
  )
  .join("\n")}</tbody></table>`
    : "<p>No findings were recorded for this scope.</p>",
)}
${section(
  "Performance",
  metrics.length
    ? `${comparable.length ? `<table><thead><tr><th>Metric</th><th>Before</th><th>After</th><th>Period and source</th></tr></thead><tbody>${comparable
        .map((m) => `<tr><td>${esc(m.label)}</td><td>${esc(m.before)}</td><td>${esc(m.after)}</td><td>${esc(m.period)} ${esc(m.source)}</td></tr>`)
        .join("")}</tbody></table>` : ""}${single.length ? `<table><thead><tr><th>Metric</th><th>Value</th><th>Period and source</th></tr></thead><tbody>${single
        .map((m) => `<tr><td>${esc(m.label)}</td><td>${esc(m.after ?? m.before ?? m.value)}</td><td>${esc(m.period)} ${esc(m.source)}</td></tr>`)
        .join("")}</tbody></table>` : ""}`
    : "",
)}
${section(
  "Verified changes",
  verified.length
    ? `<table><thead><tr><th>Change</th><th>Evidence</th><th>Where verified</th></tr></thead><tbody>${verified
        .map((v) => `<tr><td>${esc(v.change)}</td><td>${esc(v.evidence)}</td><td>${v.where === "live" ? "Live site" : "Local or preview only"}</td></tr>`)
        .join("")}</tbody></table>`
    : "",
)}
${section("Prioritized next steps", (input.next_steps ?? []).length ? `<ol>${input.next_steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : "")}
${section("Missing data and limits", list(missing))}
<p class="meta">Search rankings, traffic and AI citations depend on search engines and are not guaranteed. Local changes are not live until deployed.</p>
<script>
for (const b of document.querySelectorAll(".filters button")) b.addEventListener("click", () => {
  for (const o of document.querySelectorAll(".filters button")) o.setAttribute("aria-pressed", String(o === b));
  for (const r of document.querySelectorAll("tbody tr[data-p]")) r.hidden = b.dataset.p !== "all" && r.dataset.p !== b.dataset.p;
});
</script>
</body>
</html>
`;
}

const CHROME = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

/** Prints the HTML to PDF with a locally installed Chromium browser, if one exists. */
export function printPdf(htmlPath, pdfPath) {
  const browser = CHROME.find((p) => existsSync(p));
  if (!browser) return { pdf: null, note: "No local Chrome, Chromium or Edge found: open the HTML file and use Print → Save as PDF." };
  const r = spawnSync(browser, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${pdfPath}`, `file://${htmlPath}`], {
    timeout: 60_000,
  });
  return r.status === 0 && existsSync(pdfPath) ? { pdf: pdfPath } : { pdf: null, note: "PDF printing failed: use Print → Save as PDF." };
}

async function main(argv) {
  const [input, ...rest] = argv;
  const flag = (n) => (rest.includes(n) ? rest[rest.indexOf(n) + 1] : null);
  if (!input) throw Error("client-report.mjs report.json --html report.html [--pdf report.pdf]");
  const html = renderReport(JSON.parse(await readFile(input, "utf8")));
  const htmlPath = resolve(flag("--html") ?? "seo-report.html");
  await writeFile(htmlPath, html);
  const out = { html: htmlPath };
  if (flag("--pdf")) Object.assign(out, printPdf(htmlPath, resolve(flag("--pdf"))));
  console.log(JSON.stringify(out, null, 2));
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
