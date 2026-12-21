---
description: Compare a preview or the live site with the saved baseline and list regressions
argument-hint: "<domain> [preview|local|production]"
---

Use the linktoclimb-seo skill. Compare against the baseline: $ARGUMENTS

Take the URL list from the latest saved `baseline` (`history.mjs list <domain>`). For `preview` or `local` (the
default is `preview`), ask for the preview origin and use the same paths on it. Then:

1. `site-audit.mjs <urls on the new origin> --json > after.json`
2. `history.mjs save <domain> after.json --label <preview|local> --env <preview|local>`
3. `history.mjs compare <domain> --env <preview|local> --against production --rebase <new origin>=<production origin>`

`--against production` compares with the baseline instead of an earlier preview, and `--rebase` lets pages on a
different host match their production versions. To verify production after an approved deployment, save the
fresh audit with `--label post-deploy --env production` and run `history.mjs compare <domain>`, which compares the
two latest production snapshots. If no baseline exists, say so and offer `/seo-baseline` instead of guessing.

Keep pages that disappeared visible. The comparison covers titles, descriptions, headings, internal links,
redirects, canonicals, indexing directives, structured data, content length and robots.txt. Read the sitemap files
yourself: the script only compares the `Sitemap:` lines in robots.txt.

Separate planned changes from accidental losses and mark anything without baseline data as unverified. For each
regression give the URL, the evidence and the smallest fix. If the page renders content client-side, verify the
rendered DOM before calling an element missing. A comparison cannot predict rankings. Deployment still needs the
user's separate approval, and fixes follow the skill's approval rules.
