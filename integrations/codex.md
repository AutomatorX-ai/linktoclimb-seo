# Codex

> For v0.2.0, we tested the manual folder layout and offline audit helper in a temporary directory. We did not test in-app discovery or live OAuth.

## 1. Install the skill

```bash
npx skills add AutomatorX-ai/linktoclimb-seo
```

Or copy it by hand into the skills folder Codex reads (see the Codex documentation for your version):

```bash
mkdir -p ~/.agents/skills && cp -R skills/linktoclimb-seo ~/.agents/skills/
```

## 2. Connect your account for backlink exchange

Use these instructions only after the LinkToClimb dashboard confirms the endpoint is available. Until then, standalone SEO works without a connection.

Add the server to `~/.codex/config.toml`:

```toml
[mcp_servers.linktoclimb]
url = "https://mcp.linktoclimb.com/mcp"
```

Then sign in:

```bash
codex mcp login linktoclimb
```

Check the LinkToClimb domain and review the requested permissions before signing in. Codex never sees your password.
The permissions are the same as listed in [claude.md](claude.md).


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
