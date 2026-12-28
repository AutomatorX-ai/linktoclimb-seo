# Codex

> The repository's local plugin installation was checked with Codex CLI 0.147.0 in an isolated profile.
> This does not verify app discovery, directory listing, or live OAuth.

## 1. Install the skill

Paste this prompt into Codex:

```text
Install the LinkToClimb SEO skill by running `npx skills add AutomatorX-ai/linktoclimb-seo -g`. If this chat does not load it by itself, read SKILL.md in the folder the installer shows and follow it. Then audit my site and show me the first three things worth fixing.
```

Or install it from a terminal:

```bash
npx skills add AutomatorX-ai/linktoclimb-seo -g --agent codex
```

The `-g` installs it once for all your projects. Leave it out to install in the current project only.

If a chat you already had open does not know the skill, ask it to read `SKILL.md` in the folder the installer showed. You do not need a new session.

Or copy the whole skill folder from a checkout into your personal skills folder:

```bash
mkdir -p ~/.agents/skills && cp -R skills/linktoclimb-seo ~/.agents/skills/
```

If you prefer the bundled plugin, open a local checkout of this repository and run:

```bash
codex plugin marketplace add "$PWD"
codex plugin add linktoclimb-seo@linktoclimb
```

This uses the repository's marketplace and `.codex-plugin/plugin.json` to load the bundled skill. The
standalone ZIP is not a plugin package. Use `$linktoclimb-seo` in Codex to invoke the skill, not the
Claude Code slash commands. See the [Codex plugin setup docs](https://developers.openai.com/plugins/build/plugins).

## 2. Connect your account for backlink exchange

Use these instructions only after the LinkToClimb dashboard confirms the endpoint is available. Until then, standalone SEO works without a connection.

Ask the skill to connect LinkToClimb. After you choose “Open in browser”, it opens the sign-in page and carries on in the same chat, with one approval and no reload. It needs Node.js 20 or later and a browser on the same computer.

To use Codex's own MCP connection instead, add the server to `~/.codex/config.toml`:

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

For setup in other clients, see the [general setup guide](other-agents.md).
