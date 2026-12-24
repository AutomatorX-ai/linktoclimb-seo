// Every published skill change needs a new version, so the release notes and the website keep up. See AGENTS.md.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const tag = `v${JSON.parse(readFileSync("package.json", "utf8")).version}`;
if (!git("tag", "--list", "v*")) throw new Error("No version tags found. Check out the full history.");
const changed = git("tag", "--list", tag) ? git("diff", "--name-only", tag, "HEAD", "--", "skills") : "";
if (changed) {
  console.error(`The skill changed after ${tag} was released. Raise the version and update RELEASE.md:\n${changed}`);
  process.exit(1);
}
console.log(`${tag} covers the current skill.`);
