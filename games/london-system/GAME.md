# London System Training Camp

For beginners who know the rules and for club players up to about 1800. After the camp they can play the London System against
everything that they really meet, and they know the reason for each move.

## Ideas that must stay

- **The coach asks first.** Every exercise starts with a question about the position. Then the player finds the move. Help comes in steps:
  a rule to think about, the piece, the move. Only then the solution, always with the reason.
- **Popular replies, not only the best ones.** The 130 positions come from 148,597 rated Lichess games. Each entry shows how often it occurs.
- **Every move gets an honest answer.** A move that is almost as good is explained and not counted as a mistake. For free moves, Stockfish calculates
  and `src/explain.js` writes the reason. Each sentence is checked on the board before it appears.
- **The label fits the game.** `passend()` in `src/explain.js` compares winning chances. A move that changes almost nothing is no mistake, also in a lost game.
- **Playing beats answering.** Who already plays the right move does not have to answer the question first.
- **Repeat at the right time.** Positions come back after days, sooner after a mistake.
- **Light up London.** The player's knowledge is a city at dusk. Each of the 130 replies is a window. Solve the reply, and the light goes on.
  A building is a group of replies, a bus stop is a day of the course. The coach stands next to his newest message, and his face shows what he thinks.
- Ten days as a guided course. Everything is also open without the course.

## Files

| File                                              | Purpose                                                                                                   |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `src/data/responses.json`                         | 130 positions: moves, answer, frequency, evaluation. Created once from the Lichess database and Stockfish |
| `src/data/{course,rules,puzzles,frequency}.json`  | Lines, lessons, ten days, quiz, master games, concepts, tactics puzzles, frequencies                      |
| `locales/<lang>/{responses,rules,course,ui}.json` | All texts                                                                                                 |
| `src/content.js`                                  | Joins data and texts                                                                                      |
| `src/coach.js`                                    | Questions, steps of help, judgement of moves, repetition                                                  |
| `src/explain.js`                                  | Sentences about gains, losses and threats of a move                                                       |
| `src/engine.js`                                   | Stockfish in a web worker, with a small built-in engine if it cannot load                                 |
| `src/main.js`                                     | Views and navigation. `src/shell.js` is the frame around them                                             |
| `src/skyline.js`                                  | The city of windows, the counter in the header and the window after a solved reply                        |
| `src/party.js`                                    | Celebrations: the bus after a complete day, fireworks after a complete building                           |
| `src/board.js`                                    | Board: tap, drag, keyboard, arrows, marks, movement of pieces                                             |
| `assets/coach-*.webp`                             | Faces of the coach: `ask` (question), `hint`, `yes` (correct), `no` (wrong)                               |
| `tests/content.test.js`                           | Proves that all lines, answers and comments are legal                                                     |

## Addresses inside the game

`#start` `#coach` `#antworten` (replies) `#varianten` (lines) `#taktik` `#sparring` `#wissen` (rules) `#partien` (games) `#merkblatt` (one-page summary),
`#a-<id>` one position, `#k-<n>` a group of replies, `#v-<id>` a line, `#w-<id>` a rule. The game page links to them, so do not rename them.

## Fields in responses.json

`id`, `g` group, `m` moves before the position, `r` recommended move, `rec` other full solutions, `n` number of games, `s` share in percent, `e` evaluation in pawns,
`p` popular moves `[move, percent, evaluation]`, `l` evaluation of each legal move relative to the best, `c` continuation after a move, `x` next replies by Black

Moves in the data have no signs for check. Compare moves without `+` and `#`.

## Glossary of German names in the code

| Name                | Meaning                        | Name              | Meaning                    |
| ------------------- | ------------------------------ | ----------------- | -------------------------- |
| `sit`               | position with a reply by Black | `netto`, `bilanz` | material balance           |
| `grund`             | reason                         | `loose`           | piece that can be captured |
| `kostet`, `verlust` | what a move costs              | `getauscht`       | traded                     |
| `stufe`, `urteil`   | grade of a move                | `opfer`           | sacrifice                  |
| `folge`             | following moves                | `zug`, `ziel`     | move, target               |
| `faellig`, `dueSit` | due for repetition             | `krach`, `later`  | error, delayed action      |
| `merk`              | stored for later               | `besser`          | better move                |
