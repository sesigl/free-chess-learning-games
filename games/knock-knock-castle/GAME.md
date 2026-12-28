# Knock-Knock Castle (Burg Klopfklopf)

For children from about age 4 who cannot read. Behind 30 doors live characters who are chess pieces. Each door is one small adventure
of about five minutes: a short story, two to five chess puzzles, and something silly in between. After door 30, a child knows how all pieces
move, how to capture and protect, check, the three ways out of check, promotion, the fork and simple checkmates.

## Ideas that must stay

- **Pieces are characters.** Pip is the pawn, Boomer the rook, Zig and Zag are the bishops (Zig on light squares, Zag on dark ones), Hopscotch is
  the knight, Queen Donna the queen, King Flump the king. The movement of the piece is the character.
- **No reading.** Every line is spoken. The text on the screen is for the parent.
- **Nobody loses.** A wrong move wobbles back, the character says what the move allows, and a hand shows the next step after two mistakes or a pause.
- **Small boards.** New pieces start on boards of 4 × 4 to 6 × 6 squares.
- **An end for today, without a surprise.** Each door ends with a star. After three new doors, the whole castle sleeps until tomorrow: the next door,
  the finished doors and the secret games (`ruht()` in `src/main.js`). Before the last
  door of the day, Pip yawns and says that only one more door is left. After it comes the teaser for tomorrow, and then Pip falls asleep: the last picture of the day is cosy. Grown-ups choose
  one, two or three doors each day, or no limit. Before the day is over, finished doors can be played again and do not count.
  Grown-ups can still open every door from their page. Lines inside a door must not say "tomorrow" or "today",
  because the next door can open on the same day. Only `<door>.morgen` may.
- **Sound that is on can be heard.** Phones stop the sound after a call, in the background or when the screen locks. Every tap wakes it up again
  (`wecke()` in `src/sound.js`), on the end of a touch too, because the start of a touch gives no permission. A line waits a moment for the sound.
- **The page for grown-ups** is behind a small multiplication. It has the settings, the content of every door and a question to talk about.
- **The reason is true.** When a piece cannot go to a square, the character names the real reason: the wrong direction, or something in the way
  (`hindernis` in `src/rules.js`). `tests/reasons.test.js` proves it for every board. Red squares never have a yellow dot.
- **A funny choice shows the joke.** The character and the chosen thing play it on the stage. Every free option names its act (`tut`) from `src/acts.js`.
- One golden mouse hides behind every door. Mice open the secret doors. Splat Alert offers only the characters that the child already met.
  Until the first mouse is caught, a hand points at it.
- **Quick children are not ignored.** The board remembers a right tap while a piece is still on its way back. Tapping the reward star never makes
  the end of a door much longer. With several heroes on the board, a tap on a goal says that a hero comes first.
- **The story starts at the beginning.** Grown-ups who open their page first come back to the title screen, not to the map.

## Files

| File                                           | Purpose                                                                                                                        |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `src/data/story.json`                          | All 30 doors without texts: pages, boards, pictures, effects                                                                   |
| `locales/<lang>/story.json`                    | Every spoken line. The key is `<door>.<page>`, with `.a0` for answers, `.r0` for rounds, `.s0` for sayings                     |
| `locales/<lang>/ui.json`                       | Buttons and the page for grown-ups                                                                                             |
| `src/acts.js`                                   | What the character and the thing do after a free choice                                                                        |
| `src/story.js`                                 | Joins both                                                                                                                     |
| `src/chess.js`, `src/rules.js`                 | Small chess rules for boards of any size, and what counts as solved. No DOM, used by the tests                                 |
| `src/limit.js`                                 | The daily limit: how many new doors are left today. No DOM, used by the tests                                                  |
| `src/pages.js`                                 | One function for each kind of page                                                                                             |
| `src/main.js`                                  | Title, map, progress, album, page for grown-ups, secret doors                                                                  |
| `src/board.js`, `src/stage.js`, `src/sound.js` | Board, characters and effects, voices and music                                                                                |
| `src/lines.js`                                 | List of all spoken lines with speaker, used by the voice tool                                                                  |
| `speech/cast.json`, `speech/<lang>.json`       | Voice of each character, spelling for the voice where it differs from the text                                                 |
| `tools/voices.mjs`                             | Records the voices. See the skill `record-voices`                                                                              |
| `tools/listen.mjs`                             | Checks the recordings with speech recognition                                                                                  |
| `tests/puzzles.test.js`                        | Proves that every puzzle can be solved                                                                                         |
| `tests/castle.spec.js`                         | A robot child plays doors. `DOORS=all npx playwright test --trace off games/knock-knock-castle` plays all 30 in both languages |

## Kinds of pages (`t` in story.json)

`sag` somebody speaks · `schach` puzzle · `spiel` tiny game against a character · `kampf` superhero fight with puzzles as rounds · `such` find something ·
`wahl` choose an answer · `wurf` throw · `alarm` splat attack · `tanz` repeat the dance · `huetchen` shell game · `hau` big punch · `krone` crown · `urkunde` certificate

An answer of `wahl` can move the character with `tut`: `zieh` somebody pulls, `rutsch` slides on a banana peel, `hops` jumps. `felder` in `sag` puts
a light and a dark square under two characters.

## Kinds of puzzles (`art` in story.json)

`sammeln` collect all stars · `schlag` capture all villains · `ziel` reach the goal · `tipp` tap the right squares · `rette` save a piece · `deck` protect a piece ·
`gibschach` give check · `flucht` leave check · `gabel` fork · `matt` checkmate in one

Boards are rows from top to bottom, separated by `|`. `PNBRQK` white, `pnbrqk` dark, `*` star, `o` goal, `#` and `~` obstacles, `.` empty.

## Glossary of German names in the code

| Name                      | Meaning                      | Name              | Meaning            |
| ------------------------- | ---------------------------- | ----------------- | ------------------ |
| Tür, Tag, `tage`          | door, day                    | Brett             | board              |
| Seite, `seiten`           | page                         | `aufbau`          | sets up a position |
| `held`                    | hero                         | `zug`, `alle`     | move, all moves    |
| `gast`                    | character of the door        | `weg`             | shortest solution  |
| `wer`, `mit`, `mit2`      | speaker, others on the stage | `bedroht`         | attacked           |
| `ort`                     | place, background picture    | `schach`, `matt`  | check, checkmate   |
| `ding`, `sache`           | thing                        | `fertig`          | solved, done       |
| `maus`, `stern`           | mouse, star                  | `hilf`, `hand`    | help, helping hand |
| `spruch`                  | saying                       | `mach`            | creates an element |
| `runden`                  | rounds                       | `lade`, `hol`     | load, fetch        |
| `sieg`, `nieder`, `remis` | win, loss, draw              | `eltern`, `gross` | grown-ups          |
