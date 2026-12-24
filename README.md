# Free Chess Learning Games

Chess games that teach by playing. Free, without ads, accounts or tracking, in English and German.

**Play: <https://free-chess-learning-games.pages.dev>**

![A pop-up chessboard with a castle and a London street](src/assets/og-en.jpg)

| Game                                                       | For                        | What players learn                                                                                 |
| ---------------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------- |
| [Knock-Knock Castle](games/knock-knock-castle/GAME.md)     | Children from age 4        | How all pieces move, capturing, check and the first checkmates, in 30 small adventures with voices |
| [London System Training Camp](games/london-system/GAME.md) | Beginners and club players | The London System against 130 common replies, with a coach who asks questions                      |

## Start

Needs Node.js 22.

```bash
npm install
npm run dev        # website with live reload
npm run verify     # all checks and browser tests
```

| Command                | Purpose                                                                       |
| ---------------------- | ----------------------------------------------------------------------------- |
| `npm run check:quick`  | Code style, texts, game contract. Takes a few seconds                         |
| `npm run check`        | Quick checks, types, unit tests, build, checks of the finished pages          |
| `npm run test:browser` | Browser tests of `dist/` on a computer and a phone, with accessibility checks |
| `npm run fix`          | Formats the code                                                              |
| `npm run new:game`     | Creates a new game that already works                                         |
| `npm run pictures`     | Draws icons and preview pictures for social networks                          |
| `npm run clips`        | Records the short films for the game pages from the real games                |
| `npm run deploy`       | Checks, publishes to Cloudflare Pages and tests the live website              |

## Add a game

```bash
npm run new:game -- rook-race "en=Rook Race" "de=Turmrennen"
```

The game gets its own page in every language, a place on the pop-up board of the start page, search engine data,
a preview picture and tests. Read [the game contract](docs/game-contract.md) and [the design guide](docs/design.md).

With [Claude Code](https://claude.com/claude-code), say what game you want, or start with `/add-game`. The repository contains
the instructions, rules, skills, review personas and hooks that Claude Code needs. See [Working with agents](docs/agents.md).

## How it is built

A static website: [Astro](https://astro.build) creates the pages, each game is a folder in `games/` with plain JavaScript.
Nothing runs on a server, so hosting on Cloudflare Pages costs nothing. More in [Architecture](docs/architecture.md)
and [Deployment](docs/deployment.md).

## Licenses

[Third-party notices](THIRD_PARTY_NOTICES.md) lists the works of other people. The owner of this repository has not chosen
a license for the own code, texts and pictures yet. Until then, all rights are reserved.
