# Complete SEO optimization

Use this for a full audit with fixes, and whenever the active session is about to remove content, change URLs,
merge pages, redesign a site or deploy a release. No LinkToClimb account is needed.

## Plan, approve once, then implement

1. Audit the relevant pages and templates with [the checklist](audit-checklist.md) and the [modules](modules.md)
   that fit the site. Save a baseline with [local history](local-history.md) when working in a repository.
2. Present a prioritized plan. For each item give the affected pages or template, the evidence, the proposed
   fix and how you will verify it. Separate confirmed defects from questions about intent.
3. Let the user choose: approve the whole plan, pick individual items or keep the report only. An audit-only
   request means no edits.
4. One approval covers implementing and verifying the agreed items. Do not ask again for each fix.
5. Report before-and-after evidence for each item, and list anything unresolved or unverified.

Publishing or deploying always needs its own explicit approval, including a push or merge that triggers a
release. If editing would change the live site immediately (for example a CMS with no draft), prepare a preview
or draft first and ask before applying it.

### New findings while implementing

- Fix further instances of an approved issue inside the agreed pages, templates and scope, plus small
  adjustments needed to finish it. Mention this extra work in the report.
- Leave everything else untouched: unrelated findings, wider scope, and any unapproved change to URLs,
  redirects, indexability or business logic.
- Finish the approved work that can go ahead, then present the remaining findings together in one prioritized
  follow-up request. Say which items are blocked and let the user approve a subset.

## Protect search value before risky changes

While you work, check the likely SEO impact before you remove a page, change a URL, consolidate pages or start a
redesign. This happens automatically during the session; it is not background monitoring of other edits.

Inspect the affected URLs, internal links pointing to them, redirects, canonicals, indexing directives and
sitemap entries. Use traffic or inbound-link evidence only when it is available under the user's access (for
example a supplied Search Console export or an authorized connector). Missing data is unknown, not zero.

Explain material risks and recommend one of these outcomes for each URL:

| Situation | Recommendation |
|---|---|
| The page still serves a useful purpose | Keep the URL, or keep the content at the same address |
| A relevant replacement exists | Consolidate into it with a permanent (301 or 308) redirect and update internal links |
| No genuine replacement exists | Return 404 or 410 and remove internal links and sitemap entries |

List the internal references that must be updated. When the user is connected to the LinkToClimb exchange, note
separately any verified exchange placements on the affected pages: moving or deleting them can open a loss case.
This evaluation never grants extra authority to edit or publish.

## Redesign comparison before deployment

Apply the [history permission check](local-history.md) first. Without approval give a chat-only comparison from available evidence and skip file writes. With approval, before redesign work begins, capture a baseline of the current site with `site-audit.mjs` and save it under
local history with the label `baseline` and environment `production`. Include the URL inventory: sitemap URLs
and the important templates, not just the homepage.

After implementation and before deployment, rerun the same checks against the redesigned build (environment
`local` or `preview`) and compare with the baseline. Use `history.mjs compare <domain> --env preview --against
production`, and add `--rebase https://preview.example.com=https://example.com` when the build is on another host,
so pages are matched by path. Keep pages that disappeared from the new inventory visible
in the report. Check titles, descriptions, heading structure, internal links, redirects, structured data,
canonicals, indexing directives, sitemaps and important body content. `site-audit.mjs` compares the page facts
and robots.txt; read the sitemap files yourself, because the script does not fetch them.

Flag regressions with the affected URLs and a recommended fix. Separate planned changes (agreed with the user)
from accidental losses. Report coverage gaps and mark anything without baseline data as unverified. A local
comparison cannot predict rankings. Deployment still needs its own approval.

## Verify after an approved deployment

Once you observe that an approved deployment has finished, check the live production site without waiting to be
asked. Compare the deployed pages and site-wide files against what was intended and against any comparable
baseline: response codes, redirects, internal links, accidental noindex, metadata, structured data, robots.txt,
sitemaps and unexpected content changes. When connected to the exchange, also check affected placements and
use `get_placement` or `request_recheck` for any link that looks missing.

Report what you verified live, regressions with URLs and recommended fixes, and anything you could not reach or
could not confirm was deployed (mark it unverified). Fixes follow the approval rules above, and another
deployment needs separate approval.
