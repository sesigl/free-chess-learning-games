# Architecture

## Goals

1. A new game needs one new folder and no change anywhere else.
2. Every page exists in every language with its own address.
3. The website is static. It costs nothing to host and works without a server.
4. No cookies, no tracking, no requests to other servers.

## Folders

| Folder                                                         | Content                                                                                                                            |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `games/<id>/`                                                  | One complete game: code, texts, pictures, tests, game page. See [game contract](game-contract.md)                                  |
| `src/kit/`                                                     | Shared code for games: languages, texts, notation, progress, knight moves. Plain JavaScript, because tests and scripts also use it |
| `src/site/`                                                    | Data for the website: schemas, list of games, addresses, structured data                                                           |
| `src/views/`, `src/components/`, `src/layouts/`, `src/styles/` | Pages of the website and the pop-up board                                                                                          |
| `src/pages/`                                                   | Routes. Each kind of page has its own file, so that no page loads the style sheet of another kind                                  |
| `src/locales/`                                                 | Texts of the website, one file for each language                                                                                   |
| `scripts/`                                                     | Checks, generator, pictures, deployment                                                                                            |
| `tests/`                                                       | Unit tests of `src/kit/` and browser tests of the website                                                                          |

## From an address to a running game

1. `src/site/games.ts` reads every `games/*/game.json` and `games/*/site/<lang>.json` and validates them with `src/site/schema.ts`.
   A wrong or missing field stops the build with the name of the file.
2. `src/site/routes.ts` creates all addresses. It is the only place that knows how an address looks.
3. The play page contains only a "curtain" and `src/kit/player.js`. The player loads the texts of the language, then the code
   of the game, and calls `mount(root)`. `data-ready` on the root element tells tests and the curtain that the game runs.
4. The game calls `reportProgress()`. The start page reads the same entry and shows how far the player is.

## Decisions

| Decision                                                                                   | Reason                                                                                                                       |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Astro, no UI framework                                                                     | The pages are mostly text and pictures. Games bring their own code. The start page needs less than 25 kB of HTML, CSS and JS |
| English without prefix, other languages with a prefix (`/de/`)                             | Short addresses for the default language, clear `hreflang` pairs                                                             |
| Translated slugs                                                                           | People search in their language                                                                                              |
| Only `/` follows the browser language (`src/scripts/language.js`)                          | `/` names no language. Search engines and shared links must show the page that every other address promises. A click on a language switch is remembered and wins |
| `assetsInlineLimit: 0` and external scripts only                                           | The Content-Security-Policy in `public/_headers` forbids inline scripts                                                      |
| Game style sheets are linked by the play page, not imported in JavaScript                  | Astro would put the CSS of all games into one page                                                                           |
| `@view-transition` inline in `src/layouts/Base.astro`                                      | Chrome cancels the transition when the first style sheet that arrives does not contain the rule                              |
| Scenes and other components of games in `src/site/components.ts`, separate from `games.ts` | Components import routes, and routes import games. One file would create a circular import                                   |
| Cloudflare Pages with direct upload                                                        | Free, no build minutes, the same files that passed the tests go online                                                       |

## Search engines

Every page that may be found has: one `h1`, title (25 to 70 characters), description (90 to 165 characters), canonical address,
`hreflang` links in both directions with `x-default`, Open Graph data with its own picture, and schema.org data (`src/site/head.ts`).
Play pages, privacy and imprint are `noindex`. `/sitemap.xml` and `/robots.txt` are created from the same list of routes.
`scripts/checks/pages.mjs` checks all of this in the finished files.
