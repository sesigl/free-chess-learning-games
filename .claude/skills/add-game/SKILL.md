---

name: add-game
description: Creates a new chess learning game in this repository, from the idea to the live website. Use when somebody wants a new game, a new mini game or a new kind of chess training.
argument-hint: "[idea for the game]"
---

# Add a game

Request: $ARGUMENTS

## 1. Concept, before any code

Write it into `games/<id>/GAME.md` after step 2, but decide it now:

- **Player**: age, chess level, where and how long do they play?
- **One learning goal** in one sentence: "After this game the player can …".
- **Core action**: what does the player do every ten seconds? It must be the thing that they learn, not a quiz around it.
- **World**: a place, a character, a palette and a display font that no other game here uses. See `docs/design.md`.
- **Steps**: list of levels from "impossible to fail" to "proud to solve it".
- **Help**: what happens after 10 seconds without a move, after the first and the second mistake?

If the request leaves the player or the goal open, ask one short question. Otherwise decide and continue.

## 2. Create the folder

```bash
npm run new:game -- <id> "en=<Name>" "de=<Name>"
```

The result is a small working game with status `draft`. Read `docs/game-contract.md`.

## 3. Build it

1. Rules and levels first, without DOM, together with their unit tests. Prove every position with chess.js or the own rules.
2. Then the game: `src/index.js`, `src/style.css`, texts in all languages from the start.
3. Pictures: skill `generate-art`. Voices for small children: skill `record-voices`.
4. The game page: `site/<lang>.json`, `Scene.astro`, `Hero.astro`, and a `Teaser.astro` in which visitors play within one second.
5. `npm run pictures -- og`, then the films: `npm run build && npm run clips -- <id>` (docs/design.md)

Look at screenshots after every step. Play it yourself in the browser, also with mistakes on purpose.

## 4. Finish

1. Fill `GAME.md`. Add the game to the table in `README.md`. New dependency: `THIRD_PARTY_NOTICES.md`.
2. Set `"status": "live"` in `game.json`.
3. `npm run verify`
4. Skill `persona-review` with the personas that match the player. Fix what they find.
5. Skill `release`, when the user wants it online.
