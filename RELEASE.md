LinkToClimb Team · v0.9.0

Connect LinkToClimb once and use it straight away in the same chat. Your agent asks first, opens the page where you sign in or sign up, and carries on when you approve. That one approval covers everything the exchange needs.

- **No reload.** The skill has its own connector, so your agent no longer changes your app's settings or asks you to restart the chat. It needs Node.js 20 or later and a browser on the same computer. Elsewhere, your agent uses your app's own connection.
- **One sign-in for this computer.** Other agents on your computer that use the skill share it. It is saved in a file only your user account can read. You can disconnect it under AI Agents in your LinkToClimb dashboard, or ask your agent to disconnect this computer.
- **Your agent waits for the website check.** Most finish within a few minutes, so it keeps looking for up to three minutes before asking you to come back.
- **Fewer questions.** The warning that you can't swap your website later now comes with the question about submitting it.
- **Better audits of JavaScript sites.** Pages with almost no text before JavaScript runs are now flagged first, and your agent checks an article as well as your main pages.

Your agent still asks before it reserves a request, holds credits or publishes.

Update with `npx skills update linktoclimb-seo -g`, then start a new session. Leave out `-g` if you installed it in one project.

Free credit is not always available, and a request does not guarantee a backlink. Compensated followed links can carry
search penalties. Review each placement before participating. SEO workflows work without a LinkToClimb account.

The release ZIP is the standalone skill: it contains the skill folder with its scripts and references, not client
plugin manifests or Claude Code slash commands. For a client plugin or a manual install, follow the setup guides
in the README.
