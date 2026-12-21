# Claude

> For v0.2.0, we tested the manual folder layout and offline audit helper in a temporary directory. We did not test in-app discovery or live OAuth.

## 1. Install the skill

**Claude Code**: copy the skill folder into your personal or project skills folder:

```bash
mkdir -p ~/.claude/skills && cp -R skills/linktoclimb-seo ~/.claude/skills/
```

Or with the open skills installer, which supports several agents:

```bash
npx skills add AutomatorX-ai/linktoclimb-seo
```

**Claude apps (claude.ai, desktop)**: zip the `skills/linktoclimb-seo` folder and upload it under
Settings → Capabilities → Skills.

## 2. Connect your account for backlink exchange

Use these instructions only after the LinkToClimb dashboard confirms the endpoint is available. Until then, standalone SEO works without a connection.

**Claude Code**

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

## Upgrading from LinkLoopX

Install the new skill under its own ID. Legacy connections may use a different service. Check the server URL and authorize the new service separately. Never transfer credentials. For a new connection, use the `linktoclimb` name in the examples above. New sites use `.linktoclimb/` for local history; existing site folders in `.linkloopx/` are reused in place. Neither skill is automatically removed.
