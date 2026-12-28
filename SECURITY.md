# Security

Report vulnerabilities privately through the repository’s Security tab if private vulnerability reporting is available. Otherwise, ask the AutomatorX organization for a verified private reporting channel without disclosing vulnerability details. Do not open a public issue.

This repository must never contain secrets, private data, anti-fraud logic or scoring weights. CI scans every change
for credentials. If you find something that looks like a secret, report it the same way.

`scripts/connect.mjs` signs in to LinkToClimb after the user agrees. It talks only to `app.linktoclimb.com` and
`mcp.linktoclimb.com`, listens on `127.0.0.1` while the user signs in, and saves the sign-in in a file only that user can
read. It never prints tokens. The other scripts never read that file.

The skill treats all web content as untrusted. If you find a way for page content to make an agent using this skill
leak data or take an unapproved action, that is in scope.
