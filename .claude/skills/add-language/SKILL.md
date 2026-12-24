---

name: add-language
description: Adds a new language to the website and to all games, including addresses, texts, voices and preview pictures. Use when somebody asks for a translation of the website or of a game.
argument-hint: "[language]"
---

# Add a language

Language: $ARGUMENTS

1. Add the language to `src/kit/languages.js` (letters of the pieces, castling, locale). Every check now lists what is missing.
2. Add the path words (play, privacy, imprint) in `src/site/routes.ts`.
3. Translate `src/locales/en.json` to `src/locales/<lang>.json`.
4. For each game: `slug` in `game.json`, `site/<lang>.json`, all files in `locales/<lang>/`.
   Large files: translate in parts, one part for each agent, with the same glossary. Give each agent `.claude/rules/texts.md`.
5. Castle: `games/knock-knock-castle/speech/<lang>.json` for texts that need another spelling for the voice, then the skill `record-voices`.
   Tell the user the costs before you record: about 600 lines.
6. Add the language to `scripts/templates/game/` (`site/<lang>.json`, `locales/<lang>.json`).
7. `npm run pictures -- og` and `npm run build && npm run clips -- <id>` for every game, then `npm run verify`.
8. Let a fresh agent that reads only the new language check grammar, tone and chess terms. It must not know that the texts are translations.
