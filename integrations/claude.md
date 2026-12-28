# Claude

> For v0.2.0, we tested the manual folder layout and offline audit helper in a temporary directory. We did not test in-app discovery or live OAuth.

## 1. Install the skill

### Claude Code plugin with slash commands

```bash
claude plugin marketplace add AutomatorX-ai/linktoclimb-seo
claude plugin install linktoclimb-seo@linktoclimb
```

Type `/reload-plugins` in Claude Code, or start a new session, then use the plugin's namespaced commands:

- `/linktoclimb-seo:seo-audit <url>`
- `/linktoclimb-seo:seo-baseline <domain> <urls>`
- `/linktoclimb-seo:seo-compare <domain> [preview|local|production]`
- `/linktoclimb-seo:seo-report [html|pdf]`

For a local checkout, you can add that checkout by path instead of the GitHub repo. See the
[Claude Code plugin guide](https://code.claude.com/docs/en/plugins). Marketplace metadata and installation do not
mean the plugin is listed in the official Claude directory.

### Standalone skill

To use the skill without the plugin commands, copy the skill folder from a checkout into the personal skills folder:

```bash
mkdir -p ~/.claude/skills && cp -R skills/linktoclimb-seo ~/.claude/skills/
```

Or paste this prompt into Claude Code:

```text
Install the LinkToClimb SEO skill by running `npx skills add AutomatorX-ai/linktoclimb-seo -g`. If this chat does not load it by itself, read SKILL.md in the folder the installer shows and follow it. Then audit my site and show me the first three things worth fixing.
```

You can also run the installer from a terminal:

```bash
npx skills add AutomatorX-ai/linktoclimb-seo -g --agent claude-code
```

The `-g` installs it once for all your projects. Leave it out to install in the current project only.

If a chat you already had open does not know the skill, ask it to read `SKILL.md` in the folder the installer showed. You do not need a new session.

**Claude apps (claude.ai, desktop)**: if the app offers skill uploads, use the standalone release ZIP or ZIP the
complete `skills/linktoclimb-seo` folder and upload it under Settings → Capabilities → Skills. This is a skill
upload, not a Claude Code plugin installation.

## 2. Connect your account for backlink exchange

Use these instructions only after the LinkToClimb dashboard confirms the endpoint is available. Until then, standalone SEO works without a connection.

Ask the skill to connect LinkToClimb. After you choose “Open in browser”, it opens the sign-in page and carries on in the same chat, with one approval and no reload. It needs Node.js 20 or later and a browser on the same computer.

**Claude Code, with its own MCP connection instead**

```bash
claude mcp add --transport http linktoclimb https://mcp.linktoclimb.com/mcp
```

Then run `/mcp`, choose `linktoclimb` and sign in. Check the LinkToClimb domain and review the requested permissions before signing in. Claude never sees your password.

**Claude apps**: Settings → Connectors → Add custom connector, URL `https://mcp.linktoclimb.com/mcp`, then Connect.

## Permissions you approve

| Permission | Allows |
|---|---|
| `account:read` | Read your account status, rules and niches |
| `marketplace:read` | Read sites, credits, opportunities, requests and placements |
| `marketplace:write` | Register and evaluate sites, reserve opportunities, submit placements and create credit-backed requests |
| `offline_access` | Stay connected until you revoke access |

Revoke access at any time in the LinkToClimb dashboard.


### First connection

Choose Google or a one-time email code when offered. New accounts follow the current invitation policy.
Enter codes only in the browser. Review the policies and client permissions there. After approval, return
to chat to register and assess your site, see credit and placement prices and find publishing opportunities.
If authorization expires, reconnect from your client.
Never paste tokens or passwords into chat.

## 3. Start or resume an exchange

> Use LinkToClimb to check my website’s eligibility, show my credit balance and help me earn credits or request a backlink.

Review the proposed placement and credit terms before approving an action. For standalone SEO work
such as site audits, content planning or Search Console analysis, step 1 is enough.

For setup in other clients, see the [general setup guide](other-agents.md).
