LinkToClimb Team · v0.7.2

Your agent now explains the reservation limits.

- Before releasing a reservation, your agent tells you that the same website cannot reserve that request again for a while (30 days by default). The same applies when a reservation expires without a submitted link.
- Your agent checks how many more reservations the website can hold before it reserves (three at a time by default, counting those without a submitted link).

Nothing else changes.

Update with `npx skills update linktoclimb-seo -g`, then start a new session. Leave out `-g` if you installed it in one project.

Free credit is not always available, and a request does not guarantee a backlink. Compensated followed links can carry
search penalties. Review each placement before participating. SEO workflows work without a LinkToClimb account.

The release ZIP is the standalone skill: it contains the skill folder with its scripts and references, not client
plugin manifests or Claude Code slash commands. For a client plugin or a manual install, follow the setup guides
in the README.
