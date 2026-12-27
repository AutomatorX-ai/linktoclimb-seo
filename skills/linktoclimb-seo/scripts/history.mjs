#!/usr/bin/env node
// Local SEO history in a writable website repository (no account, no upload). One folder per website:
//   .linktoclimb/sites/<domain>/reports/<timestamp>-<label>.json   dated audit snapshots
//   .linktoclimb/sites/<domain>/context.json                       preferences, approved, skipped and pending work
//   .linktoclimb/sites/<domain>/roadmap.json                       content roadmap
//   .linktoclimb/sites/<domain>/state.json                         when the last routine summary was shown
// Snapshots hold extracted facts from site-audit.mjs, never page HTML, credentials or query strings.
import { existsSync } from "node:fs";
import { appendFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { isCliEntry } from "./cli-entry.mjs";
import { compare, comparisonKey } from "./site-audit.mjs";

const DOMAIN = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const LABEL = /^[a-z0-9][a-z0-9-]{0,39}$/;
const ENVIRONMENTS = ["local", "preview", "production"];
export const ROADMAP_STATUSES = ["Suggested", "Planned", "Drafting", "Published"];
const WEEK = 7 * 24 * 3600 * 1000;

export function siteDir(root, domain) {
  const d = String(domain).toLowerCase().replace(/^www\./, "");
  if (!DOMAIN.test(d)) throw Error("Use a bare domain such as example.com");
  return join(resolve(root), ".linktoclimb", "sites", d);
}

/** Creates the site folder and keeps .linktoclimb/ out of Git. Requires a repository root. */
export async function init(root, domain, { approved = false } = {}) {
  const r = resolve(root);
  if (!existsSync(join(r, ".git"))) throw Error("No repository here: deliver the report in chat and say no history was saved");
  const dir = siteDir(r, domain);
  const ignore = join(r, ".gitignore");
  const current = existsSync(ignore) ? await readFile(ignore, "utf8") : "";
  const store = relative(r, dir).split(sep)[0];
  const ignored = current.split(/\r?\n/).some(line => line.replace(/^\/|\/$/g, "") === store);
  const reports = join(dir, "reports");
  if ((!existsSync(reports) || !ignored) && approved !== true) {
    throw Error("Ask before enabling local history and updating .gitignore. Only after approval run init <domain> --approve-history. Otherwise report in chat.");
  }
  await mkdir(reports, { recursive: true });
  if (!ignored) {
    await appendFile(ignore, `${current && !current.endsWith("\n") ? "\n" : ""}# LinkToClimb local SEO history\n${store}/\n`);
  }
  return { dir, gitignore_updated: !ignored };
}

function stripUrl(value) {
  try {
    const u = new URL(value);
    if (!/^https?:$/.test(u.protocol)) return value;
    u.search = "";
    u.hash = "";
    u.username = "";
    u.password = "";
    return u.href;
  } catch {
    return value;
  }
}

/** Removes query strings and credentials from every URL-like string in the snapshot. */
export function sanitize(value, depth = 0) {
  if (depth > 8) return null;
  if (typeof value === "string") return /^https?:\/\//i.test(value) ? stripUrl(value) : value;
  if (Array.isArray(value)) return value.map((v) => sanitize(v, depth + 1));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === "html") continue;
      out[k] = sanitize(v, depth + 1);
    }
    return out;
  }
  return value;
}

export async function save(root, domain, audit, { label = "audit", environment = "production", now = new Date() } = {}) {
  if (audit?.format !== "ltc-audit-1" || !Array.isArray(audit.pages)) throw Error("Expected site-audit.mjs --json output");
  if (!LABEL.test(label)) throw Error("Use a short lowercase label such as baseline or release-2");
  if (!ENVIRONMENTS.includes(environment)) throw Error(`Environment must be one of ${ENVIRONMENTS.join(", ")}`);
  const { dir } = await init(root, domain);
  const stamp = now.toISOString().replace(/[:.]/g, "").replace(/\d{3}Z$/, "Z");
  const file = join(dir, "reports", `${stamp}-${label}.json`);
  const record = { format: "ltc-history-1", domain, label, environment, saved_at: now.toISOString(), audit: sanitize(audit) };
  await writeFile(file, `${JSON.stringify(record, null, 2)}\n`, { flag: "wx" });
  return { file, pages: audit.pages.length };
}

export async function list(root, domain) {
  const dir = join(siteDir(root, domain), "reports");
  if (!existsSync(dir)) return [];
  const names = (await readdir(dir)).filter((n) => n.endsWith(".json")).sort();
  const out = [];
  for (const name of names) {
    const r = JSON.parse(await readFile(join(dir, name), "utf8"));
    if (r.format === "ltc-history-1") out.push({ file: join(dir, name), label: r.label, environment: r.environment, saved_at: r.saved_at, record: r });
  }
  return out;
}

/**
 * By default compares the two latest snapshots from the same environment: new, persistent, resolved and unverified.
 * With `against` it compares the latest snapshot of `environment` (for example preview) with the baseline from the
 * `against` environment (for example production): the latest one labelled "baseline", else the latest one.
 * `rebase` ("https://preview.example=https://example") maps the new snapshot's host onto the baseline's.
 */
export async function compareLatest(root, domain, environment = "production", { against, rebase: rebaseSpec } = {}) {
  const all = await list(root, domain);
  let before, after;
  if (against && against !== environment) {
    const base = all.filter((r) => r.environment === against);
    const current = all.filter((r) => r.environment === environment);
    if (!base.length || !current.length)
      return { baseline_only: true, runs: current.length, environment, against, missing: base.length ? environment : against };
    before = base.filter((r) => r.label === "baseline").at(-1) ?? base.at(-1);
    after = current.at(-1);
  } else {
    const runs = all.filter((r) => r.environment === environment);
    if (runs.length < 2) return { baseline_only: true, runs: runs.length, environment };
    [before, after] = runs.slice(-2);
  }
  const afterAudit = after.record.audit;
  const diff = compare(before.record.audit, afterAudit, { rebase: rebaseSpec });
  const currentKey = comparisonKey(rebaseSpec);
  const key = (f, url = f.url) => JSON.stringify([url, f.check]);
  const prior = new Set(before.record.audit.findings.map((f) => key(f)));
  const unverified = new Set(diff.unverified.map((f) => key(f)));
  const persistent = afterAudit.findings.filter((f) => {
    const id = key(f, currentKey(f.url));
    return prior.has(id) && !unverified.has(id);
  });
  return {
    environment,
    ...(against && against !== environment ? { against } : {}),
    before: { label: before.label, saved_at: before.saved_at },
    after: { label: after.label, saved_at: after.saved_at },
    new: diff.new,
    persistent,
    resolved: diff.cleared,
    unverified: diff.unverified,
    metadata_changes: diff.metadata,
    robots_changes: diff.robots,
    robots_unverified: diff.robots_unverified,
    robots_unverified_origins: diff.robots_unverified_origins,
    scope_changed: diff.coverage_changed,
    not_rechecked: diff.omitted,
  };
}

async function readJson(file, fallback) {
  return existsSync(file) ? JSON.parse(await readFile(file, "utf8")) : fallback;
}

/** Routine summaries appear at most once every seven days per website (LTC-068). Urgent findings bypass this. */
export async function due(root, domain, now = new Date()) {
  const state = await readJson(join(siteDir(root, domain), "state.json"), {});
  const last = state.last_routine_summary_at ? new Date(state.last_routine_summary_at) : null;
  const next = last ? new Date(last.getTime() + WEEK) : null;
  return { due: !next || now >= next, last_routine_summary_at: last?.toISOString() ?? null, next_due_at: next?.toISOString() ?? null };
}

export async function shown(root, domain, now = new Date()) {
  const { dir } = await init(root, domain);
  const file = join(dir, "state.json");
  const state = await readJson(file, {});
  await writeFile(file, `${JSON.stringify({ ...state, last_routine_summary_at: now.toISOString() }, null, 2)}\n`);
  return { recorded: now.toISOString() };
}

/** Validates the roadmap: each item has a topic, a priority and one of the four statuses. */
export async function check(root, domain) {
  const dir = siteDir(root, domain);
  const problems = [];
  const roadmap = await readJson(join(dir, "roadmap.json"), { items: [] });
  if (!Array.isArray(roadmap.items)) problems.push("roadmap.json needs an items array");
  const topics = new Set();
  for (const [i, item] of (roadmap.items ?? []).entries()) {
    if (!item?.topic) problems.push(`roadmap item ${i + 1} has no topic`);
    if (!["high", "medium", "low"].includes(item?.priority)) problems.push(`roadmap item ${i + 1} needs priority high, medium or low`);
    if (!ROADMAP_STATUSES.includes(item?.status)) problems.push(`roadmap item ${i + 1} needs status ${ROADMAP_STATUSES.join(", ")}`);
    const key = String(item?.topic ?? "").trim().toLowerCase();
    if (key && topics.has(key)) problems.push(`roadmap topic repeated: ${item.topic}`);
    topics.add(key);
  }
  return { ok: problems.length === 0, problems, items: roadmap.items?.length ?? 0 };
}

async function main(argv) {
  const [command, domain, ...rest] = argv;
  const flag = (name, fallback) => {
    const i = rest.indexOf(name);
    return i >= 0 ? rest[i + 1] : fallback;
  };
  const root = flag("--root", process.cwd());
  let out;
  if (command === "init") out = await init(root, domain, { approved: rest.includes("--approve-history") });
  else if (command === "save") {
    const file = rest.find((a) => !a.startsWith("--") && ![flag("--label"), flag("--env"), flag("--root")].includes(a));
    if (!file) throw Error("save <domain> <audit.json> [--label baseline] [--env production]");
    out = await save(root, domain, JSON.parse(await readFile(file, "utf8")), {
      label: flag("--label", "audit"),
      environment: flag("--env", "production"),
    });
  } else if (command === "list") out = (await list(root, domain)).map(({ record, ...r }) => r);
  else if (command === "compare") out = await compareLatest(root, domain, flag("--env", "production"), { against: flag("--against"), rebase: flag("--rebase") });
  else if (command === "due") out = await due(root, domain);
  else if (command === "shown") out = await shown(root, domain);
  else if (command === "check") out = await check(root, domain);
  else throw Error("Use init, save, list, compare, due, shown or check followed by a domain");
  console.log(JSON.stringify(out, null, 2));
  if (command === "compare" && out.robots_unverified_origins?.some(
    (r) => r.baseline_state === "unavailable" || r.current_state === "unavailable",
  )) process.exitCode = 2;
}

if (isCliEntry(import.meta.url))
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
