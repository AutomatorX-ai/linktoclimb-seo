# Local SEO history, insights and content roadmap

Keep history only in a writable website repository. It needs no LinkToClimb account and is never uploaded.
If you cannot write files, deliver the report in chat and say that no history was saved.

## Storage

`scripts/history.mjs` manages one folder per website, so multi-site repositories stay separate:

```text
.linktoclimb/sites/<domain>/reports/   dated audit snapshots (extracted facts only)
.linktoclimb/sites/<domain>/context.json   site context, preferences, approved fixes, skipped items, pending work
.linktoclimb/sites/<domain>/roadmap.json   content roadmap
.linktoclimb/sites/<domain>/brand-profile.md   writing profile (see brand-voice.md)
.linktoclimb/sites/<domain>/state.json   when the last routine summary was shown
```

Use the directory returned by `init` for reports, context, roadmap and brand profile.

Before the first write for a domain in this repository, explain the files above and the ignore rule.
Ask for explicit permission to save history and add the rule. If declined or unanswered, stop all writes
and deliver a chat-only audit. Never infer consent from a request for an audit, a baseline or MCP setup.
Only after approval run `node scripts/history.mjs init example.com --approve-history` with the selected domain.
Report any change to `.gitignore`. For existing history with its ignore rule, continue without asking again.
If the ignore rule is missing, ask again before restoring it. Never place
history in a public, build or deployment folder. Keep secrets, customer data, raw query exports and query strings
out of it (the script strips query strings from saved URLs).

```sh
node scripts/site-audit.mjs https://example.com/ https://example.com/guide --json > audit.json
node scripts/history.mjs save example.com audit.json --label baseline --env production
node scripts/history.mjs compare example.com --env production
```

## Repeat audits

To compare a preview or local build with the production baseline, name both environments, and add `--rebase` when
the build is on another host: `history.mjs compare example.com --env preview --against production --rebase
https://preview.example.com=https://example.com`. The comparison keeps the captured URLs and shows any
unverified robots.txt checks by origin and side; exit 2 indicates an unavailable capture.

The first saved run is the baseline. Later runs compare the latest two snapshots from the same environment:
**new**, **persistent**, **resolved** and **unverified** issues, plus metadata changes. Report scope changes
(`scope_changed`, `not_rechecked`). Never count an unchecked or failed page as fixed. Earlier approvals in
`context.json` describe history; they do not authorize new work.

In `context.json`, record approved fixes, items the user deliberately skipped (so you do not re-raise them as
new), pending improvements and preferences such as preferred report format.

## Insights when the user returns

When the skill is used again for the same website, look for meaningful changes without being asked. Use local
history plus comparable performance data from an authorized Search Console connector or supplied exports (see
[search performance](search-performance.md)). Name the two periods compared and highlight material changes in
clicks, impressions, declining pages or promising queries. Offer a prioritized plan and follow
[the approval workflow](optimization.md) before changing anything.

- Run `history.mjs due <domain>` first. Show a routine summary at most once every seven days per website, then
  record it with `history.mjs shown <domain>`. If nothing meaningful changed, stay silent.
- Flag significant traffic declines or critical SEO issues as soon as you detect them, even within the seven days.
- The user can ask for fresh analysis at any time. The weekly limit never delays post-deployment checks or
  exchange placement alerts.
- Local technical findings alone cannot show a traffic change. Do not credit or blame an earlier edit without
  supporting evidence. Nothing runs in the background between sessions.

### Content opportunities in the weekly summary

Include a content idea only when the site's own evidence supports it. Compare query and page data with existing
content and the searcher's intent. If a page already covers the need, suggest an improvement or skip it.
Recommend a new article or landing page only for a distinct unmet need. Explain the evidence and the next step.
Competitor research stays on request (see [competitors](competitors.md)).

Offer to prepare a content plan. Drafting needs approval that covers creating the article, and publishing or
deploying needs separate approval. A recommendation authorizes nothing.

## Content roadmap

Keep `roadmap.json` per website:

```json
{"items":[{"topic":"Choosing a balcony compost bin","priority":"high","status":"Suggested","evidence":"Queries about small bins rose; no page covers sizing","updated":"2026-12-20","user_decision":null}]}
```

Statuses are `Suggested`, `Planned`, `Drafting` and `Published`; priorities are `high`, `medium` and `low`.
Validate with `history.mjs check <domain>`. On return, reconcile the roadmap with existing content and new
performance evidence before adding ideas: update priorities as evidence changes, keep the user's decisions,
mark work that now exists as Published and never recommend completed work again. A saved status does not
authorize drafting, publishing or deployment. Without storage, show the roadmap in chat and say it was not saved.
