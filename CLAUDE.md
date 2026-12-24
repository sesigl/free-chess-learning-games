# Free Chess Learning Games

Static website with chess learning games: Astro, plain JavaScript games, no backend. Every page exists in every language.
Live: https://free-chess-learning-games.pages.dev

## Map

- `games/<id>/`: one complete game. Read `docs/game-contract.md` before you change or add one, and the `GAME.md` of the game.
- `src/kit/`: shared code for games (languages, texts, notation, progress). `src/site/`: data of the website. `src/views/`: pages.
- `scripts/`: checks, generator, deployment. `docs/architecture.md` explains the decisions.

## Commands

- `npm run dev`: development server. It runs in the background when an agent starts it. Stop it with `npx astro dev stop`.
- `npm run check:quick`: after every change (seconds). Hooks run it before you stop and before a commit.
- `npm run check`: also types, unit tests, build, finished pages.
- `npm run test:browser`: tests `dist/`, so build first. One file: `npx playwright test --trace off tests/browser/site.spec.js`.
- `npm run verify`: everything. Run it before you say that a feature is finished.
- `npm run fix`: formats the code.

## Rules without exception

1. Never weaken, skip or delete a check or test to make it pass. Fix the cause. If the check is wrong, say so and correct it on purpose.
2. No visible text in code. Texts go into the JSON files of **all** languages in the same change.
3. No requests to other servers, no cookies, no tracking, no inline scripts. Everything about the player stays in `localStorage`.
4. Do not add special cases for one game outside its folder.
5. Chess statements must be true. Prove positions and lines with chess.js, and evaluations with Stockfish. Do not trust memory.
6. This repository is public. No personal data, no keys, no names of children.
7. New dependencies need a reason and an entry in `THIRD_PARTY_NOTICES.md`.

## Quality

- Design and movement are the main feature. Read `docs/design.md` before you change anything visible, then look at screenshots on phone and computer sizes.
- Write code, comments and documentation in clear, simple English. The two first games contain German identifiers. Their `GAME.md` has a glossary. New code uses English.
- Before you publish something visible, use the skill `persona-review`. Publish with the skill `release`.

## Skills

`add-game`, `add-language`, `generate-art`, `record-voices`, `persona-review`, `release`
