# LinkToClimb

**AI SEO toolkit for coding agents and assistants** · Brand domain: `linktoclimb.com`

Audit pages, protect search visibility during a redesign or release, and see where to investigate changes in Search Console. These workflows run without a marketplace account. The signature multi-site backlink exchange is optional and uses a separate sign-in.

## Install the skill in your agent

Open your website's project in your AI agent and paste this prompt. The agent needs to run commands, and the
installer needs [Node.js](https://nodejs.org/en/download) 22.20 or later.

```text
Install the LinkToClimb SEO skill by running `npx skills add AutomatorX-ai/linktoclimb-seo -g`. Then audit my site and show me the first three things worth fixing.
```

Or install it from a terminal, choose your agent if asked, then start a new session:

```bash
npx skills add AutomatorX-ai/linktoclimb-seo -g
```

The `-g` installs it once for all your projects. Leave it out to install in the current project only.

Otherwise, download the **standalone skill ZIP** (`linktoclimb-seo-v*.zip`) from [GitHub Releases](https://github.com/automatorx-ai/linktoclimb-seo/releases)
or copy `skills/linktoclimb-seo` from a checkout. The ZIP contains the skill, scripts and references, not either client's
plugin manifest or the Claude Code slash commands. Put the complete skill folder where your host loads skills, or ask
your agent to read its `SKILL.md` if it can only read workspace files.

In any other project, ask: **“Use LinkToClimb to audit my site and show me the first three things worth fixing.”**
See the [standalone SEO workflows](#seo-workflows) or [try the offline demo](#try-the-offline-demo).

- [General setup](integrations/other-agents.md) for hosts such as Antigravity, Grok Build, OpenClaw, Hermes, Cursor,
  or clients running GLM. Skill loading and script execution depend on the host; the guide includes a manual fallback.
- [Claude Code plugin](integrations/claude.md#claude-code-plugin-with-slash-commands) if you want the namespaced
  `/linktoclimb-seo:seo-audit`, `/linktoclimb-seo:seo-baseline`, `/linktoclimb-seo:seo-compare`,
  and `/linktoclimb-seo:seo-report` commands.
- [Codex setup](integrations/codex.md#1-install-the-skill) to install the skill directly or through the repository's
  local plugin marketplace. In Codex, invoke `$linktoclimb-seo`; the Claude Code slash commands are not included.

## Multi-site backlink exchange

Earn credits by publishing relevant placements and use them to request links from eligible publishers. You review proposed edits before anything goes live.

When the dashboard confirms exchange access is available, connect your LinkToClimb account from a client that supports remote Streamable HTTP MCP with OAuth. See the [connection settings](integrations/other-agents.md#2-connect-for-optional-backlink-exchange). Use Google or an email code when offered. Approve the connection in your browser,
then finish website setup in chat. Try “Show my credits, the cost of two more backlinks and higher-tier offers”
or “If there’s no direct match, suggest a useful article for another audience.” Availability depends on
the connected server and eligible publishers.

Here’s a starter prompt for a new site.

> Use LinkToClimb to help me start exchanging backlinks for my website.

If you already have a site connected, the assistant can pick up where you left off.

| Goal | Ask your assistant |
|---|---|
| Add a site | “Check whether my site is registered and help me complete its assessment.” |
| Earn credits | “Check my existing articles first. Show the brief, reader benefit, relevant searches and verified reward. Suggest a new topic only if nothing fits. Don’t reserve anything.” |
| Request a backlink | “Draft a brief for my guide and show me the credit cost before submitting.” |
| Resume work | “Which reservations are due soon, which requests are pending and which backlinks have been verified?” |

The LinkToClimb exchange uses followed links. Compensated links carry
[search policy risks](https://developers.google.com/search/docs/essentials/spam-policies#link-spam),
including ignored links or penalties. Review each placement before deciding to participate.

Before registering a site, the agent asks whether you own it or have permission to publish on it, and one yes is
enough. No DNS record, file or meta tag is needed unless the server's [site verification policy](skills/linktoclimb-seo/references/marketplace.md#follow-the-selected-sites-access-policy)
asks for proof. When you connect, you choose which websites the agent may use: selected sites, or all current and
future ones. You can change this later in the dashboard.

Before recommending an article for a placement, the skill checks that it does not already link to the destination;
only a checked article can earn credits. If a verified link goes missing, the skill offers to restore it, or to move
it to another article on your site if the original was deleted.

For each backlink request, the skill prepares an editable [editorial brief](skills/linktoclimb-seo/references/marketplace.md#draft-an-editorial-brief-for-every-request).
Review the audience, article ideas, placement and suggested wording before approving the credit hold.
Publishers can read the brief and check how it fits their site before reserving.

## SEO workflows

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

| When | Ask your agent |
|---|---|
| Before a redesign | “Use LinkToClimb to capture a baseline for these public URLs. Include a product, a category and a guide.” |
| After a deploy | “Compare these pages with my baseline. What broke, what changed intentionally and what can’t you verify?” |
| During monthly reporting | “Compare these two Search Console exports. Which pages lost the most clicks, and which should I investigate first?” |
| Before writing a post | “Would this topic compete with an existing page? Give me a refresh or a new brief with specific internal links.” |
| For a client | “Turn this audit into a branded HTML and PDF report for my client.” |

### Try the offline demo

From a checkout of this repository, run the following with Node.js 20 or later. No npm install is needed.

```bash
npm run demo
```

The synthetic release example catches a new `noindex` on a composting guide, a shared title and a missing link from the homepage. A separate traffic example shows why two pages with fewer clicks need different investigations.

| Page | Impressions | CTR | Clicks lost | Check first |
|---|---:|---:|---:|---|
| /compost | 1,800 → 1,800 | 5% → 2% | 54 | Query mix and how the result appeared |
| /bins | 1,000 → 600 | 4% → 4% | 16 | Demand, visibility and changes in ranking queries |

These are synthetic examples. The export comparison cannot establish what caused a traffic decline.

### Run the helpers directly

```bash
node skills/linktoclimb-seo/scripts/page-audit.mjs https://example.com/ --json
node skills/linktoclimb-seo/scripts/site-audit.mjs --offline examples/before.json --json > baseline.json
node skills/linktoclimb-seo/scripts/site-audit.mjs --offline examples/after.json --compare baseline.json
node skills/linktoclimb-seo/scripts/search-console.mjs examples/earlier.csv examples/later.csv
node skills/linktoclimb-seo/scripts/history.mjs save example.com baseline.json --label baseline
node skills/linktoclimb-seo/scripts/client-report.mjs report.json --html report.html --pdf report.pdf
```

- **Release checks** inspect up to 30 explicit public URLs or offline HTML captures. Use the same URLs again to compare titles, headings, canonicals, indexing directives, duplicates and internal links. A page that fails to load cannot clear an old content issue.
- **Search Console** compares two English Pages or Queries CSV exports locally. Only matched rows contribute to the reported click change. [Prepare your exports](skills/linktoclimb-seo/references/search-performance.md).
- **Editorial reviews** use your agent and the [editorial guide](skills/linktoclimb-seo/references/editorial.md). The agent can propose revisions, content briefs and internal links with source passages.

The helpers read source HTML. JavaScript, search indexing, traffic and field performance require separate evidence. Keep private exports and baselines outside public repositories. The local scripts contain no usage tracking. Your agent and installer have their own data policies.

## Contribute

Found a misleading result? Share a small synthetic HTML or CSV example with what you expected and what happened. Remove identifiers, tokens and private data. See [security reporting](SECURITY.md).

Run `npm test` for the offline suite. With the platform checked out alongside this repository, run `node scripts/sync-contract.mjs` to compare MCP tool names, scopes and titles. Regenerate the table with `node scripts/sync-contract.mjs "../LinkToClimb Platform" --write`. Use live tool schemas for inputs.

[MIT license](LICENSE)
