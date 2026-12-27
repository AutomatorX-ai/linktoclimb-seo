---
description: Capture an SEO baseline of the live site before a redesign, migration or risky change
argument-hint: "<domain> <url> [more URLs]"
---

Use the linktoclimb-seo skill. Capture a baseline for: $ARGUMENTS

Follow "Redesign comparison before deployment" in the skill's optimization guide. Build the URL inventory from the
sitemap and one stable example of each important template (for example home, product, category, guide), up to 30
URLs. Show the list and ask the user to confirm it before collecting.

Follow the local history permission check before writing any files. If declined, report in chat and stop without saving.
Run site-audit.mjs on the confirmed list, then save the result with history.mjs using the label `baseline` and
environment `production`. A later preview on another host is matched to this baseline with `--rebase`, see
`/seo-compare`. If the repository is not writable, return the JSON in chat and say that no history was
saved. Tell the user if `.gitignore` changed. Report which URLs failed, and treat missing data as unknown.
Make no changes to the site.
