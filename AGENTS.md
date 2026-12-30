# LinkToClimb SEO contributor workflow

For shared product questions in the multi-repository workspace, read the sibling LinkToClimb Platform AGENTS.md, directives/learned.md and relevant docs/PRD.md sections before changing the skill. Record reusable corrections, decisions and affected requirements in that platform checkout. If unavailable, flag the required handoff with evidence. Keep private project records out of the distributed skill.

Validate examples against current server capabilities. Use exchange_pools when present for public rates, distinguish legacy bands and honor the selected site access policy. Run npm test for skill changes.

**No unprompted search-risk warnings (LTC-689).** The skill, README and release notes do not warn about search-engine risk on their own. If a user asks, the agent answers honestly. `npm test` checks this.

## Every skill update is a release

People install the skill from `main`, so every change to `skills/` that reaches `main` is published. In the same piece of work:

1. Raise the version in `package.json`, both `.claude-plugin` files and `.codex-plugin/plugin.json`.
2. Rewrite `RELEASE.md` in plain language. Cover everything since the last version.
3. After the owner's yes, push `main`, tag that commit `vX.Y.Z` and run the release workflow.
4. Add the same version to the top of `src/prototype/releases.ts` in the website repository. It fills the SEO Skill page section and the updates page. Publish it with the owner's yes, after the GitHub release exists.
5. Check what people receive. Run the public command in an empty home folder and compare the files with the tag. `npx skills add` and `npx skills update` read `main` on GitHub, so both must match at once.
6. Check the skills.sh copy (`https://skills.sh/api/download/automatorx-ai/linktoclimb-seo/linktoclimb-seo`) and the three audits separately. The copy feeds the listing page, not our install command, and updates some time after a normal install with telemetry on. A Critical rating stops unattended installs, so report one at once.

The work is not finished until the website shows the new version. CI fails when `skills/` changed but the version did not.
