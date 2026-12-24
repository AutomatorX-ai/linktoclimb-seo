LinkToClimb Team · v0.7.0

Manage more of LinkToClimb from your agent, and add a website with just its address.

For the backlink exchange:

- Adding a website takes only its address. LinkToClimb detects the language, and you can change it.
- When you send a website for approval, LinkToClimb checks the main topic your agent chose. If it sees another one, your agent asks you which is right.
- When a website isn't accepted yet, your agent explains what to fix and starts a new check once the fixes are live.
- After you fix a page you want to promote, your agent can have it checked again. You no longer need to remove it and add it back.
- Your agent reads the page you want to promote itself: from your project files, in its own browser, or from the article you paste. It then suggests the topic and three article ideas, and shows you everything before it sends a request.
- If LinkToClimb can't open your page, your agent can still request a backlink for it. When you pasted the article, publishers see the request after LinkToClimb has checked the page.
- Your agent can edit a website's details and pause it.
- Your agent can block a domain for one website or, when you ask and have access to all websites, for your whole account. It can show blocked domains and remove a block again.
- Your agent can list your support cases, send your replies and appeal a decision. You see the text first.

Dashboard:

- You can also earn credits and request backlinks in the dashboard without an agent. Requests outside your usual topic still need one, because it finds an article idea that suits your readers.

Corrected:

- The skill's command line tools now run when the skill is installed through a linked folder (a symlink). Before, they could exit without doing anything.

Update with `npx skills update linktoclimb-seo -g`, then start a new session. Leave out `-g` if you installed it in one project.

Free credit is not always available, and a request does not guarantee a backlink. Compensated followed links can carry
search penalties. Review each placement before participating. SEO workflows work without a LinkToClimb account.

The release ZIP is the standalone skill: it contains the skill folder with its scripts and references, not client
plugin manifests or Claude Code slash commands. For a client plugin or a manual install, follow the setup guides
in the README.
