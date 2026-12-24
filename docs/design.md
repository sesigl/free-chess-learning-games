# Design guide

The goal: people show the website to somebody else. Every screen has one idea that they remember.

## The website

- **Idea**: a pop-up book. Games are cardboard worlds that stand up on a chessboard. The player is a paper knight, and it really moves like a knight.
- **Colors**: sun yellow `--sun`, ink `--ink`, paper `--paper`, teal `--teal`, red `--red` (`src/styles/site.css`). Large flat areas, thick ink lines.
- **Type**: Bowlby One for headlines, Cabin for text. Headlines are big and short.
- **Edges**: sections meet in battlements (class `battlement`), not in gradients or waves.
- **Not used**: cards with soft shadows in a grid, glass effects, purple gradients, small uppercase labels above headlines, emoji as icons.

## Each game has its own world

A game does not copy the look of the website or of another game. It has its own palette, its own display font and its own scene.
The common part is the quality: ink lines on the cut-out figures, big type, and a playable sample instead of a screenshot.

## Movement

Movement explains something: where a piece came from, what was captured, what is new.

| Kind                             | Duration                          | Curve           |
| -------------------------------- | --------------------------------- | --------------- |
| Answer to a tap                  | 100 to 200 ms                     | `var(--out)`    |
| Figure moves, card opens         | 300 to 600 ms                     | `var(--spring)` |
| Big entrance, once for each page | up to 1200 ms, in steps           | `var(--spring)` |
| Endless movement                 | 3 to 8 s, small, different delays | sine            |

- Animate `transform` and `opacity` only.
- A tap has an effect at once. Never let players wait for an animation before they can continue.
- Stop endless movement when it is not visible (class `asleep`, see `src/scripts/lean.js`).
- With `prefers-reduced-motion: reduce`, show the final state at once.

## The pop-up board

`src/styles/pop-up.css` builds the board from squares: `--square` is the width of one square, and everything else follows from it.
Pages set only `--square`. Worlds, signs and the knight are drawn at double size on sharp screens (`--sharp`) and scaled down.

- Decoration above the board needs `pointer-events: none`. In 3D, an invisible plane can lie in front of the far half of the board.
- A tap on a figure does the same as a tap on its sign: the knight hops there, then the card opens or the game starts.
- `tests/browser/site.spec.js` taps on the figures. Add a figure to a `Scene`, and the test covers it.

## Films on the game page

The highlights of a game are a comic strip (`src/components/FilmStrip.astro`). Each panel shows a short film of the real game.
Nobody edits films by hand: a script plays the game and records it, so new films are ready after every change of the design.

1. Give each entry of `highlights` in `site/<lang>.json` the name of a film: `"film": "cakes"`.
2. Describe the film in `games/<id>/site/clips.mjs`: `before` prepares the scene, `play` is recorded, `poster` is the second
   of the still picture. `stage.tap()` shows a dot, so that people see where the player taps. Start with the file of another game.
3. `npm run build && npm run clips -- <id> [film] [language]`. You need ffmpeg.
4. Look at the result. A film has one idea, starts in the middle of the action, takes 5 to 11 seconds and has at most 700 kB.

Only one film plays at a time. Films wait for a tap if the visitor prefers reduced motion or saves data.

## Words

- Say what the player does, not what the software has. Short sentences. No exclamation marks in a row.
- Children's games: no reading necessary. Every instruction is spoken, and a hand shows the next step.
- After a mistake: say what the move allows, then let the player try again. Never "Wrong!" alone.

## Before you call it finished

1. Look at screenshots of 390 × 844, 844 × 390 and 1280 × 800 in both languages.
2. Play the first minute without a mouse, and once with reduced motion.
3. Ask: which picture will somebody remember tomorrow? If there is none, the design is not finished.
