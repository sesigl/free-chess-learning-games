---
paths:
  - "games/**"
---

# Work on a game

- Read `docs/game-contract.md` and the `GAME.md` of the game first. Record new decisions in `GAME.md`.
- The folder is self-contained. Import only from the own folder, from `src/kit/`, from npm packages, and in `site/` from `src/components/` and `src/site/`.
- Rules of the game (what is a right move, when is a level solved) live in modules without DOM access, so that unit tests can use them.
- Every level, puzzle and line has a test that proves it with the same rules that the game uses.
- After a mistake, the player sees the reason as text, also without sound. The board accepts the next move after one second at most.
- A hint is always right. Prove it with the rules of the game or with an engine, not only for the start position.
- Praise and blame must fit the position: from +1.2 to +0.8 is no mistake, and from -4.7 to -5.0 is none either.
- After a change: `npx vitest run games/<id>`, then play the changed part in the browser with a phone size (390 × 844).
- Increase `updated` in `game.json` when the content changes. The sitemap and structured data use it.
