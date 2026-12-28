<div align="center">

<img src="docs/screenshots/logo.svg" width="84" alt="">

# LinkToClimb SEO

**Catch SEO problems before you publish.**<br>
Ask your AI agent to check a redesign, investigate lost clicks or prepare a client report.

[![Install the skill](docs/screenshots/install.svg)](#install)
[![Download ZIP from the latest release](docs/screenshots/download.svg)](https://github.com/AutomatorX-ai/linktoclimb-seo/releases/latest)

[![SEO modules](docs/screenshots/modules.svg)](skills/linktoclimb-seo/references/modules.md)
[![Node.js for the installer](docs/screenshots/node.svg)](https://nodejs.org/en/download)
[![MIT license](docs/screenshots/license.svg)](LICENSE)

Free to use with your agent. All 13 SEO modules work without a LinkToClimb account.

[Codex](integrations/codex.md) · [Claude Code](integrations/claude.md) · [Other agents](integrations/other-agents.md) · [Try the demo](#try-the-offline-demo) · [Backlink exchange](#optional-backlink-exchange) · [Website](https://linktoclimb.com/seo-skill/)

<img src="docs/screenshots/demo.gif" width="900" alt="The LinkToClimb SEO skill checks linktoclimb.com/seo-skill/ and finds an H3 immediately after the H1. A follow-up shows how to verify a fix.">

*Claude desktop mockup with results from a live [LinkToClimb SEO page audit](https://linktoclimb.com/seo-skill/).*

</div>

<details>
<summary><b>Run the same audit</b></summary>

From the repository root, run this command with Node.js 20 or later.

```bash
node skills/linktoclimb-seo/scripts/page-audit.mjs https://linktoclimb.com/seo-skill/ --json
```

On 27 December 2026, the page returned HTTP 200, its canonical URL matched the requested URL and all 12 images had an `alt` attribute. The `outline` field showed that “SEO review” was an H3 directly after the H1.

If “SEO review” introduces a section, use an H2. If it labels a visual element, use styled text. Run the command again to check the heading order. Results can change as the page changes.

</details>

## Install

With [Node.js 22.20 or later](https://nodejs.org/en/download), run this command and choose your agent if prompted.

```bash
npx skills add AutomatorX-ai/linktoclimb-seo -g
```

Leave out `-g` to install in just one project. Open your website project in your agent and ask:

> Use LinkToClimb to audit my site. Show me the first three things worth fixing, the evidence for each and how to check the fix. Wait for my approval before editing files.

If a chat you already had open does not know the skill, ask it to read `SKILL.md` in the folder the installer showed.

<details>
<summary><b>Install through chat, use the ZIP or set up plugin commands</b></summary>

If your agent can run commands, paste this in chat:

```text
Install the LinkToClimb SEO skill by running `npx skills add AutomatorX-ai/linktoclimb-seo -g`. If this chat does not load it by itself, read SKILL.md in the folder the installer shows and follow it.
```

Otherwise, download the **standalone skill ZIP** (`linktoclimb-seo-v*.zip`) from [GitHub Releases](https://github.com/automatorx-ai/linktoclimb-seo/releases)
or copy `skills/linktoclimb-seo` from a checkout. The ZIP contains the skill, scripts and references, not either client's
plugin manifest or the Claude Code slash commands. Put the complete skill folder where your host loads skills, or ask
your agent to read its `SKILL.md` if it can only read workspace files.

- [General setup](integrations/other-agents.md) for hosts such as Antigravity, Grok Build, OpenClaw, Hermes, Cursor,
  or clients running GLM. Skill loading and script execution depend on the host; the guide includes a manual fallback.
- [Claude Code plugin](integrations/claude.md#claude-code-plugin-with-slash-commands) if you want the namespaced
  `/linktoclimb-seo:seo-audit`, `/linktoclimb-seo:seo-baseline`, `/linktoclimb-seo:seo-compare`,
  and `/linktoclimb-seo:seo-report` commands.
- [Codex setup](integrations/codex.md#1-install-the-skill) to install the skill directly or through the repository's
  local plugin marketplace. In Codex, invoke `$linktoclimb-seo`; the Claude Code slash commands are not included.

</details>

## What you can do

<table>
<tr>
<td width="50%" valign="top">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/screenshots/indexing.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/indexing-dark.webp">
  <img src="docs/screenshots/indexing.webp" width="400" alt="The compost guide gained a noindex directive.">
</picture><br>
<b>Check a redesign</b><br>
Compare the same URLs before and after a change. Find pages that now tell search engines to skip them.
</td>
<td width="50%" valign="top">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/screenshots/clicks.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/clicks-dark.webp">
  <img src="docs/screenshots/clicks.webp" width="400" alt="Clicks dropped from 90 to 36.">
</picture><br>
<b>Investigate lost clicks</b><br>
Compare two Search Console exports. See which pages lost clicks and whether impressions dropped too.
</td>
</tr>
<tr>
<td valign="top">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/screenshots/links.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/links-dark.webp">
  <img src="docs/screenshots/links.webp" width="400" alt="Restore the link from the homepage to the compost guide.">
</picture><br>
<b>Find missing links</b><br>
Check which pages lost internal links and ask your agent where a link would help readers.
</td>
<td valign="top">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/screenshots/priority.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/priority-dark.webp">
  <img src="docs/screenshots/priority.webp" width="400" alt="Check indexing before restoring the title.">
</picture><br>
<b>Share a client report</b><br>
Give clients a prioritized list of fixes with evidence and verification steps. Export to HTML or PDF.
</td>
</tr>
</table>

<details>
<summary><b>Explore all 13 modules and workflows</b></summary>

These work without a LinkToClimb account, API key or paid SEO service, independently of the exchange.

| Workflow | What you get |
|---|---|
| [Complete optimization](skills/linktoclimb-seo/references/optimization.md) | A prioritized plan you approve once; the agent implements and verifies the agreed fixes and brings new findings back as one follow-up |
| [SEO protection](skills/linktoclimb-seo/references/optimization.md#protect-search-value-before-risky-changes) | Automatic checks before URL changes, removals and redesigns, a pre-deployment redesign comparison and a live check after each approved deployment |
| [Local history](skills/linktoclimb-seo/references/local-history.md) | Audit snapshots, weekly insights and a content roadmap per site, kept out of Git |
| [Brand voice](skills/linktoclimb-seo/references/brand-voice.md) | An editable profile so drafts sound like your site, learning lasting preferences from your feedback |
| [Client reports](skills/linktoclimb-seo/references/client-reports.md) | A chat summary, or interactive HTML and print-ready PDF with optional agency branding |
| [Thirteen modules](skills/linktoclimb-seo/references/modules.md) | Technical, on-page, content, internal linking, structured data, images, performance, local, e-commerce, international, AI search, competitors (on request) and monitoring |

Search Console data comes from an AI connector you have already authorized, or from exported CSV files.

[Evals](evals/README.md) · [Sample report](examples/report.md) · [How the checks work](skills/linktoclimb-seo/references/repeat-audits.md)

</details>

<details>
<summary><b>Prompts to try in your agent</b></summary>

| When | Ask your agent |
|---|---|
| Before a redesign | “Use LinkToClimb to capture a baseline for these public URLs. Include a product, a category and a guide.” |
| After a deploy | “Compare these pages with my baseline. What broke, what changed intentionally and what can’t you verify?” |
| During monthly reporting | “Compare these two Search Console exports. Which pages lost the most clicks, and which should I investigate first?” |
| Before writing a post | “Would this topic compete with an existing page? Give me a refresh or a new brief with specific internal links.” |
| For a client | “Turn this audit into a branded HTML and PDF report for my client.” |

</details>

## Try the offline demo

From a checkout of this repository, run the following with Node.js 20 or later. No npm install is needed.

```bash
npm run demo
```

The demo compares [before](examples/before.json) and [after](examples/after.json) captures of two pages. Here’s the opening section of the audit output, formatted for readability.

![Four new findings in the demo output, including noindex, two pages sharing a title and no incoming link to the guide in the sample](docs/screenshots/audit.png)

Why four findings and three fixes? The audit flags both pages with the same title. Restoring the guide’s original title resolves both warnings.

<details>
<summary><b>Recreate the client report</b></summary>

The [sample client report](docs/screenshots/report.png) uses a [prepared summary](examples/report.json) of the audit. Run this from the repository root, then open `report.html` and select **First** to isolate the indexing issue.

```bash
node skills/linktoclimb-seo/scripts/client-report.mjs examples/report.json --html report.html
```

</details>

<details>
<summary><b>Explore the traffic example</b></summary>

The second half of `npm run demo` compares two sample Search Console exports. Both pages lost clicks, but the numbers point to different questions.

| Page | Impressions | CTR | Clicks lost | Check first |
|---|---:|---:|---:|---|
| /compost | 1,800 → 1,800 | 5% → 2% | 54 | Query mix and how the result appeared |
| /bins | 1,000 → 600 | 4% → 4% | 16 | Demand, visibility and changes in ranking queries |

These are synthetic examples. The export comparison cannot establish what caused a traffic decline.

</details>

## Optional backlink exchange

With a connected LinkToClimb account, eligible sites can earn credits by publishing relevant links and spend credits to request backlinks.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/screenshots/placement.png">
  <img src="docs/screenshots/exchange.webp" width="900" alt="Garden Guides finds an article idea, publishes a link to Soilwise, earns 10 credits and requests a backlink. Urban Roots publishes the link and My Backlinks shows it as verified.">
</picture>

*Actual dashboard screens with a fictional account, simulated activity and illustrative article previews.*

1. **Find an idea.** In Opportunities, Garden Guides opens a brief from Soilwise and decides to write about balcony composting.
2. **Earn credits.** After checking the article address, Garden Guides publishes the article with a link to Soilwise. Verification earns 10 credits, bringing the balance from 2 to 12.
3. **Request a backlink.** In My Backlinks, Garden Guides selects its own composting guide and suggests a topic. The request holds 12 credits while it waits for a publisher.
4. **Check the published link.** Urban Roots accepts the request and links to the guide. Once verified, the [placement details](docs/screenshots/placement.png) show the article, link text and 12 credits spent.

Rates vary by exchange pool. Publishers choose which requests to accept, so delivery is not guaranteed. Review each placement before publishing. Compensated followed links carry [search policy risks](https://developers.google.com/search/docs/essentials/spam-policies#link-spam).

[Connect your agent](integrations/other-agents.md#2-connect-for-optional-backlink-exchange) · [How the exchange works](skills/linktoclimb-seo/references/marketplace.md)

## Your data

The local scripts have no usage tracking. Keep private exports and baselines outside public repositories. Your agent and installer have their own data policies.

## Questions

<details>
<summary><b>Do I need a paid SEO service?</b></summary>

No. The standalone workflows need no paid SEO tools or LinkToClimb API key. For Search Console analysis, use an authorized connector or your own CSV exports. Your AI provider may charge for usage.

</details>

<details>
<summary><b>Can the audit tell me whether Google indexed a page?</b></summary>

The helpers inspect source HTML. They can spot a directive such as `noindex`. Confirm actual indexing in Search Console. JavaScript rendering, traffic and field performance require separate evidence.

</details>

<details>
<summary><b>How does the optional backlink exchange work?</b></summary>

When the dashboard confirms exchange access is available, ask your agent to connect LinkToClimb. You approve once in your browser and carry on in the same chat. See the [connection settings](integrations/other-agents.md#2-connect-for-optional-backlink-exchange). Use Google or an email code when offered,
then finish website setup in chat. Try “Show my credits, the cost of two more backlinks and higher-tier offers”
or “If there’s no direct match, suggest a useful article for another audience.” Availability depends on
the connected server and eligible publishers.

</details>

<details>
<summary><b>How do I start or resume an exchange?</b></summary>

Here’s a starter prompt for a new site.

> Use LinkToClimb to help me start exchanging backlinks for my website.

If you already have a site connected, the assistant can pick up where you left off.

| Goal | Ask your assistant |
|---|---|
| Add a site | “Check whether my site is registered and help me complete its assessment.” |
| Earn credits | “Show me previews first. After I choose one to review, check my existing articles and show the brief, reader benefit, relevant searches and verified reward. Suggest a new topic only if nothing fits. Don’t reserve anything.” |
| Request a backlink | “Draft a brief for my guide and show me the credit cost before submitting.” |
| Resume work | “Which reservations are due soon, which requests are pending and which backlinks have been verified?” |

</details>

<details>
<summary><b>What permissions and checks are involved?</b></summary>

In chat, the agent asks whether to register the named domain. After you agree, it asks separately whether you
own the site or have permission to publish on it. Only after both confirmations does it register the site.
No DNS record, file or meta tag is needed unless the server's [site verification policy](skills/linktoclimb-seo/references/marketplace.md#follow-the-selected-sites-access-policy)
asks for proof. When you connect, you choose which websites the agent may use: selected sites, or all current and
future ones. You can change this later in the dashboard.

Before recommending an article for a placement, the skill checks that it does not already link to the destination;
only a checked article can earn credits. If a verified link goes missing, the skill offers to restore it, or to move
it to another article on your site if the original was deleted.

For each backlink request, the skill prepares an editable [editorial brief](skills/linktoclimb-seo/references/marketplace.md#draft-an-editorial-brief-for-every-request).
Review the audience, article ideas, placement and suggested wording before approving the credit hold.
Publishers can read the brief and check how it fits their site before reserving.

</details>

## Run from source

<details>
<summary><b>Run individual checks and generate reports</b></summary>

```bash
node skills/linktoclimb-seo/scripts/page-audit.mjs https://example.com/ --json
node skills/linktoclimb-seo/scripts/site-audit.mjs --offline examples/before.json --json > baseline.json
node skills/linktoclimb-seo/scripts/site-audit.mjs --offline examples/after.json --compare baseline.json
node skills/linktoclimb-seo/scripts/search-console.mjs examples/earlier.csv examples/later.csv
# Only if you want local history for this site and the .linktoclimb/ ignore rule
node skills/linktoclimb-seo/scripts/history.mjs init example.com --approve-history
node skills/linktoclimb-seo/scripts/history.mjs save example.com baseline.json --label baseline
node skills/linktoclimb-seo/scripts/client-report.mjs examples/report.json --html report.html --pdf report.pdf
```

- **Release checks** inspect up to 30 explicit public URLs or offline HTML captures. Use the same URLs again to compare titles, headings, canonicals, indexing directives, duplicates and internal links. A page that fails to load cannot clear an old content issue.
- **Search Console** compares two English Pages or Queries CSV exports locally. Only matched rows contribute to the reported click change. [Prepare your exports](skills/linktoclimb-seo/references/search-performance.md).
- **Editorial reviews** use your agent and the [editorial guide](skills/linktoclimb-seo/references/editorial.md). The agent can propose revisions, content briefs and internal links with source passages.

</details>

<details>
<summary><b>Run the tests</b></summary>

Run `npm test` for the offline suite. With the platform checked out alongside this repository, run `node scripts/sync-contract.mjs` to compare MCP tool names, scopes and titles. Regenerate the table with `node scripts/sync-contract.mjs "../LinkToClimb Platform" --write`. Use live tool schemas for inputs.

</details>

## Help and ideas

Found a misleading result? Share a small synthetic HTML or CSV example with what you expected and what happened. Remove identifiers, tokens and private data. See [security reporting](SECURITY.md).

## License

[MIT](LICENSE)
