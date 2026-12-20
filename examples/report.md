# What changed after the garden site redesign?

This example uses [before.json](before.json) and [after.json](after.json). Both pages were available in both captures. Their HTTP status was 200.

**Check the compost guide before releasing.** The new source for `/compost` contains `<meta name='robots' content='noindex'>`. If readers should find the guide in search, remove the directive from the published template. Check the final HTML and response headers on this URL and a second guide. Indexing itself remains unverified.

| Observation | Proposed action | Verification |
|---|---|---|
| The title changed from “Compost in a small garden” to “Garden guides”, matching the home page | Restore a page-specific title such as “Compost in a small garden” | Both titles differ in the rendered pages |
| The homepage lost its link to the guide | Restore the link where readers choose a topic, using “Composting in a small garden” | The homepage contains a working link to /compost |
| The guide now has a description | Keep it if the guide explains how to build the bin | Compare the promise against the complete article |

Only two pages were provided. Other incoming links, robots.txt, sitemaps and live search visibility were outside this check.

## Separate example for the monthly traffic review

The [earlier](earlier.csv) and [later](later.csv) exports share two rows. Together those pages lost 70 clicks. One page appears only in each export, so this total cannot describe the whole site.

**Start with /compost.** It lost 54 clicks on unchanged impressions. Average position moved from 5.2 to 5.1. Compare the leading queries and devices for this page before changing the title. A shift toward lower-click queries could explain the decline.

**Then check /bins.** It lost 16 clicks while CTR held at 4%. Impressions fell by 400. Compare query-level demand and positions over equivalent periods before editing the page.

These two demonstrations are independent. Neither export dates the redesign or proves that an HTML change caused a traffic change.
