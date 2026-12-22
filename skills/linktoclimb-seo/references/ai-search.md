# AI search evidence

Start with the intended public pages. Does the HTTP response contain the main answer, not just an app shell? Compare original HTML and rendered content when necessary. Check HTTP status, canonical, robots.txt permissions, and noindex headers/meta independently. A training crawler restriction is not necessarily a search crawler restriction. Never infer actual indexing, ranking or AI citation from these checks.

## Optional curated llms.txt

When requested or relevant, inspect one root `/llms.txt` per origin. From this skill directory, pass the **explicit public pages approved for the audit**, not every URL supplied by the file:

```sh
node scripts/site-audit.mjs --llms https://example.org/ https://example.org/docs https://example.org/pricing
node scripts/site-audit.mjs --llms --offline capture.json --json
```

The opt-in command reads up to 30 named pages, robots.txt and one bounded root index (128 KiB); it does not follow redirects or use links found in the index as network instructions. It checks the first 100 inline Markdown list links, resolves relative and absolute paths, and matches them to the explicit page sample. External destinations, credentials and query-bearing index links are not checked. If priority targets were outside that sample, confirm their public URLs before a second pass. Reference-style links and complex Markdown may need manual review. The report lists approved sample URLs not seen in supported entries. This is informational: the file is curated and need not include every page. If link parsing was truncated, the comparison is not made. Do not recommend an index per page.

- **404/410:** optional file absent; no penalty, no required fix.
- **Unavailable:** failed fetch, unexpected status, redirect, unknown robots permissions or oversized response means **unverified**, not missing.
- **200:** check that the file is Markdown starting with an H1, not a fallback HTML page. For matching HTML targets, report redirects, confirmed 404/410, noindex or canonical conflicts, and empty/loading-only initial HTML. Inspect the actual primary text: navigation text alone does not prove the page is readable. Explicit Markdown targets are checked for text and noindex headers; other non-HTML targets need separate review.
- **Boundaries:** this is a discovery aid, not a sitemap, robots policy, or visibility score. Verify named crawler permissions separately using the rules applicable to each URL. Check any actual AI citation directly.

Offline captures use the [site-audit format](repeat-audits.md). Add a root entry with `url`, observed HTTP `status` and the `text` body, alongside the explicit page captures. Missing status or a missing index capture is unverified; an empty 404/410 body is fine. Captures never trigger network access. Use `--compare` separately; the optional index is a current observation, not a release blocker.

Proposal: [llms.txt](https://llmstxt.org/). Google's [AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) explains that Google Search does not require a special AI text file.
