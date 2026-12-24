---

paths:

- "scripts/**"
- "tests/**"
- "games/*/tests/**"
- ".github/**"
- ".githooks/**"
- ".claude/hooks/**"

---

# Work on checks and tests

- A check prints one line when it passes. When it fails, it prints the file, the problem and how to fix it.
- Checks are deterministic: no network, no random numbers, no dates of today.
- Before you add a check, break the thing on purpose and see that the check fails. Then repair it.
- Budgets in `scripts/checks/size.mjs` may only change together with a reason in the commit message.
- Browser tests use `tests/browser/watch.js`. It fails a test when a page has an error, a missing file or a request to another server.
- Hooks must finish in seconds. Slow checks belong to `pre-push` and CI.
