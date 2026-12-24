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

## Words

- Say what the player does, not what the software has. Short sentences. No exclamation marks in a row.
- Children's games: no reading necessary. Every instruction is spoken, and a hand shows the next step.
- After a mistake: say what the move allows, then let the player try again. Never "Wrong!" alone.

## Before you call it finished

1. Look at screenshots of 390 × 844, 844 × 390 and 1280 × 800 in both languages.
2. Play the first minute without a mouse, and once with reduced motion.
3. Ask: which picture will somebody remember tomorrow? If there is none, the design is not finished.
