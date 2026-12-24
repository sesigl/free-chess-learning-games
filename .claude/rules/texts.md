---
paths:
  - "**/locales/**"
  - "games/*/site/*.json"
---

# Texts and translations

- Change all languages together. `node scripts/checks/i18n.mjs` compares keys, placeholders, chess moves and lengths of lists.
- Translate the meaning, not the words. A native reader must not notice that a translation exists. Jokes and names may differ.
- English: American spelling. German: "du", chess terms as in German clubs (Springer, Läufer, Turm, Dame, schlagen, Rochade).
- Write moves in the notation of the language: `Nf3` in English, `Sf3` in German. Castling is `O-O` in English and `0-0` in German.
- Plural forms are objects: `{ "one": "{0} star", "other": "{0} stars" }`. An exact number such as `"0"` wins.
- Search results: `metaTitle` has 25 to 65 characters, `metaDescription` 90 to 165. Say what the visitor gets. No lists of keywords.
- Texts of the castle are also spoken. After a change, record them again (skill `record-voices`). The check fails until then.
