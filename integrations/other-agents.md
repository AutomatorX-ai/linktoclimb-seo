# Set up LinkToClimb in your agent

Use this guide for hosts such as Antigravity, Grok Build, OpenClaw, Hermes and Cursor, or a host that runs a GLM
model. GLM is a model family, so what it can install, execute or connect to depends on the host. Check your app's
current documentation; these are general setup options, not a claim that each host has been tested.

## 1. Load the skill for standalone SEO

If your client is supported by the skills installer and can run commands, paste this prompt into it:

```text
Install the LinkToClimb SEO skill by running `npx skills add AutomatorX-ai/linktoclimb-seo -g`. If this chat does not load it by itself, read SKILL.md in the folder the installer shows and follow it. Then audit my site and show me the first three things worth fixing.
```

Or install it from a terminal and choose your client if asked:

```bash
npx skills add AutomatorX-ai/linktoclimb-seo -g
```

The `-g` installs it once for all your projects. Leave it out to install in the current project only.

If a chat you already had open does not know the skill, ask it to read `SKILL.md` in the folder the installer showed. You do not need a new session.

Otherwise, unpack the standalone skill ZIP from [GitHub Releases](https://github.com/automatorx-ai/linktoclimb-seo/releases)
or copy `skills/linktoclimb-seo` from a checkout into the skills location documented by your client. Keep `SKILL.md`,
`references/` and `scripts/` together. For clients with a skill upload feature, follow their packaging and upload
instructions. The ZIP is the skill only, not a client plugin.

If your client has no skill loader but can read workspace files, open the checkout and ask:

> Read `skills/linktoclimb-seo/SKILL.md` and its relevant references. Use them to audit my site and show me the first three things worth fixing.

In a chat-only client, supply the skill instructions, relevant reference files and any audit evidence you want reviewed. Run the [local helpers](../README.md#run-the-helpers-directly) yourself if the client has no shell. The helpers need Node.js 20 or later. Standalone SEO needs no LinkToClimb account.

## 2. Connect for optional backlink exchange

If your agent can run commands on your computer, ask it to connect LinkToClimb. It asks first, then opens the sign-in
page in your browser and carries on in the same chat. You approve once, and there are no settings to change and nothing
to reload. This needs Node.js 20 or later and a browser on that computer. We tested it on macOS against a local copy of
LinkToClimb, not in every client.

The sign-in is saved for your user account in `~/.config/linktoclimb/` (`%APPDATA%\linktoclimb` on Windows). To
remove it, ask your agent to disconnect this computer, or disconnect “LinkToClimb skill” under AI Agents in the dashboard.

### Use your client's own connection instead

For a client that cannot run commands, use one with remote Streamable HTTP MCP and browser-based OAuth. Skill loading and MCP authentication are separate client capabilities.

| Setting | Value |
|---|---|
| Server name | `linktoclimb` |
| Transport | Remote Streamable HTTP |
| Server URL | `https://mcp.linktoclimb.com/mcp` |
| Authentication | OAuth through the client's connection or sign-in action |

Enter those values using the client's documented MCP settings or configuration format. Start the client's sign-in action, then verify the LinkToClimb domain and review permissions and website access in the browser. Choose Google or an email code when offered. Enter codes only in the browser and keep passwords and tokens out of chat and configuration files.

Some clients load new tools only later. In Hermes type `/reload-mcp`. Elsewhere, reopen the chat if the tools are missing.

After consent, ask the agent to check your LinkToClimb account and exchange rules before taking action. If authorization expires, reconnect from the client. You can revoke the connection in the LinkToClimb dashboard.

If remote OAuth is unavailable or the client cannot complete authorization, use the dashboard for available exchange tasks or connect through a supported client. You can continue standalone SEO in the original client.

See the [Claude guide](claude.md) or [Codex guide](codex.md) for their specific commands.
