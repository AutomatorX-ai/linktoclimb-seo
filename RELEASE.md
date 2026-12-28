LinkToClimb Team · v0.9.1

Install or update the skill and keep working in the same chat. Your agent no longer asks for a new session just because the skill is new.

- **Works in the chat you have open.** If your app has not loaded the skill yet, your agent reads the installed files and carries on.
- **Updates apply straight away.** After an update, your agent reads the new instructions before it continues.
- **A new chat is the last resort.** If your app really needs one, your agent says why and gives you a prompt to copy. It carries your website, goal, finished steps and next step, so you don't start over. Your agent still asks again before it spends credits or publishes.
- **Help with Node.js.** If it is missing or too old for the connector, your agent offers to help you install it first.
- **Clearer setup guides.** The install prompt now covers apps that load new skills only later.

Some apps limit commands or internet access, and chats that run on another computer cannot use the connector. There, your agent uses your app's own connection, which may need a reload.

To update in an open chat, ask your agent: “Run `npx skills update linktoclimb-seo -g`, then read the updated SKILL.md and continue.” Leave out `-g` if you installed it in one project.

Free credit is not always available, and a request does not guarantee a backlink. Compensated followed links can carry
search penalties. Review each placement before participating. SEO workflows work without a LinkToClimb account.

The release ZIP is the standalone skill: it contains the skill folder with its scripts and references, not client
plugin manifests or Claude Code slash commands. For a client plugin or a manual install, follow the setup guides
in the README.
