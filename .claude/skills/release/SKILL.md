---

name: release
description: Checks, commits, pushes and publishes the website to Cloudflare Pages and tests the live address. Use when the user wants changes online.
disable-model-invocation: false
---

# Release

Publish only when the user asked for it, in this conversation or in the task.

1. `npm run verify`. Everything must pass. Never use `--no-verify` or `--tested` to avoid a failure.
2. Look at `git status` and `git diff`. No keys, no personal data, no files that do not belong here.
3. Commit with a message that says what changes for players. Push.
4. If the repository has the Cloudflare secrets, GitHub Actions publishes `main`. Look at the run. Otherwise: `npm run deploy` (needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, see `docs/deployment.md`).
5. `npm run smoke` must pass. Then run the browser tests against the live website: `SITE_URL=<url> npm run test:browser`.
6. If something is broken online, roll back first (`docs/deployment.md`), then repair it.
