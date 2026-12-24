# Game contract

A game is one folder: `games/<id>/`. `npm run new:game` creates it. `npm run check:quick` checks it.
Nothing outside the folder knows a game by its name.

```text
games/<id>/
  GAME.md                 What the game teaches and why it is built this way
  game.json               Facts: status, order, slugs, age, level, colors, font (schema: src/site/schema.ts)
  src/index.js            export function mount(root)
  src/style.css           Style sheet of the play page
  locales/<lang>/ui.json  Short texts for tr(). More files for longer content
  site/<lang>.json        Texts of the game page: title, description, highlights, questions and answers
  site/Scene.astro        Pop-up scene for the board on the start page
  site/Hero.astro         Background of the game page. Loads the display font
  site/Teaser.astro       Playable sample on the start page
  site/clips.mjs          What happens in the short films on the game page (docs/design.md)
  site/clips/             The films and their still pictures. Created by npm run clips -- <id>
  site/og-<lang>.jpg      Preview picture for social networks. Created by npm run pictures -- og
  site/Extra.astro        Optional: extra content on the game page
  site/guides.ts          Optional: articles that belong to the game, with site/GuidePage.astro
  assets/                 Optional: pictures (WebP, at most 400 kB each), sounds
  tests/*.test.js         Unit tests. At least: every level can be solved, all moves are legal
  tests/*.spec.js         Optional browser tests. tests/browser/games.spec.js already opens every live game
```

## Rules

1. **`mount(root)`** gets an empty element and fills it. It may be `async`. The curtain opens when it is done.
2. **Texts** come from `tr('key', …values)` in `src/kit/i18n.js`. Code contains no visible text. Moves on the screen go through `san()` or
   `localMove()`, because a knight is N in English and S in German. Never compare translated texts in code: compare keys, or use `keyed()`.
3. **Progress**: call `reportProgress(id, done, total)` from `src/kit/progress.js` when the player reaches something.
   Own data goes into `localStorage` under a key that starts with the name of the game. The game must work when storage is blocked.
4. **Way back**: `getHost()` from `src/kit/host.js` gives the addresses of all games (`home`), of the game page (`about`) and of
   the other languages (`translations`). Every game must have a visible link to `home`.
5. **Assets** are imported (`import url from './x.webp?url'` or `import.meta.glob` with `query: '?url'`), so the build adds a hash to the name.
6. **No other servers**: no external scripts, fonts, pictures, analytics or cookies. The Content-Security-Policy blocks them.
7. **Security policy**: no inline scripts, no `onclick="…"` in HTML text. Use `addEventListener` or `element.onclick`.
8. **Input**: everything works by tap, mouse and keyboard. Targets are at least 44 × 44 pixels (children: 64).
9. **Reduced motion**: with `prefers-reduced-motion: reduce`, movements that are not necessary stop.
10. **Status**: `draft` games exist only in `npm run dev`. `live` games are on the website.

## What the website does with it

- `Scene` appears on the pop-up board. Two games share one board, further boards follow automatically. The order is `order` in `game.json`.
- `/<slug>/`, `/<slug>/<play>/` and all guides are created in every language, with sitemap, `hreflang` and structured data.
- `site/GuideIntro.astro` (optional) shows the introduction of a guide, for example spoken by a character of the game.
- `displayFont`, `displayWeight` and `theme` color the game page and the curtain.
