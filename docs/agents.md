# Working with agents

The repository is made for coding agents. Instructions say what is right, and deterministic checks prove it. An agent can
therefore work alone for a long time, and mistakes are visible at once.

## When does which check run?

| Moment                         | What runs                                                                | Where it is defined               |
| ------------------------------ | ------------------------------------------------------------------------ | --------------------------------- |
| A session starts               | Installs packages if they are missing                                    | `.claude/hooks/session-start.mjs` |
| Before a file changes          | Stops changes to generated files                                         | `.claude/hooks/protect-files.mjs` |
| After a file changes           | Formats the file, checks it, and compares languages if it is a text file | `.claude/hooks/check-file.mjs`    |
| The agent wants to stop        | `npm run check:quick`, if files changed                                  | `.claude/hooks/before-stop.mjs`   |
| `git commit`                   | `npm run check:quick`                                                    | `.githooks/pre-commit`            |
| `git push`                     | `npm run check`                                                          | `.githooks/pre-push`              |
| Push or pull request on GitHub | `npm run check`, browser tests                                           | `.github/workflows/ci.yml`        |
| Merge to `main`                | `npm run check`, then deployment                                         | `.github/workflows/deploy.yml`    |
| After a deployment             | Test of the live website                                                 | `scripts/smoke.mjs`               |

## Knowledge

| File                             | Loaded                                                         |
| -------------------------------- | -------------------------------------------------------------- |
| `CLAUDE.md`                      | Always. Short: map, commands, rules without exception          |
| `.claude/rules/*.md`             | When the agent works on files that match `paths`               |
| `.claude/skills/*/SKILL.md`      | When the task matches, or with `/name`                         |
| `.claude/agents/*.md`            | Personas that play the website and report what they experience |
| `docs/` and `games/<id>/GAME.md` | When the agent needs the details                               |

## Improve the instructions

When an agent makes the same mistake twice, do not only correct it. First try to add a check in `scripts/checks/` or a test.
If a machine cannot check it, add one sentence to the rule that belongs to these files.
