# Compare releases and verify fixes

Choose stable examples of each affected template. Use the identical list before and after deploy, including pages
that might redirect. For a migration, record expected redirects and destinations separately. Confirm whether each
URL is meant to be indexed. A checkout or private account page may intentionally use noindex.

From the skill directory, replace the example URLs with public pages within scope. Save snapshots only where the
user has authorized local output. Use a distinct path for each release and keep snapshots out of public repositories.

```sh
node scripts/site-audit.mjs https://example.com/ https://example.com/guide --json > before.json
node scripts/site-audit.mjs https://example.com/ https://example.com/guide --compare before.json
```

The helper reads up to 30 explicit URLs sequentially. It does not discover more pages. Use `--offline capture.json`
instead of URL arguments when working with saved pages. The JSON array must contain objects like this one.

```json
[{"url":"https://example.com/guide","status":200,"html":"<title>Guide</title><h1>Guide</h1>","headers":{"x-robots-tag":"noindex"}}]
```

Status and lowercase headers are optional. Absent status means unknown. A capture contains HTML. A baseline
is the JSON output of the tool and contains extracted facts. Never include secrets or private query strings.
Exit 2 signals incomplete collection. Keep successful evidence and identify failed URLs.

## Make the comparison useful

1. Check failures, redirect destinations, robots directives and conflicting canonicals against intended behavior.
   If the page renders content client-side, verify the rendered DOM before calling a missing element a defect.
2. Consider template scope. For shared titles, identify the common layout or fallback and one unaffected sibling.
   For a missing incoming link, inspect the former source and propose a specific replacement sentence and anchor.
3. Identify what actually changed. A changed directive may be intentional. If coverage changed, rerun on the
   intersection before comparing duplicate groups or incoming links. Never count a page that failed as fixed.
4. Return a release decision only if requested. Name any blocker, an owner or file if known, the smallest repair
   and the exact retest. Rerun the same sample after approved changes. Search visibility requires separate evidence.

For speed, separate real-user field data from one lab run. If neither exists, don't report performance scores.
For multilingual sites, check reciprocal language links and each localized page's intended canonical separately.
