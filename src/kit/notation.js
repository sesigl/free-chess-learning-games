import { LANGUAGES } from './languages.js';

/** Writes a move with English letters (`Nf3`, `O-O`) with the piece letters of a language (`Sf3`, `0-0`). */
export function localMove(move, lang) {
  const { pieces, castle } = LANGUAGES[lang];
  return move
    .replace(/O-O-O/g, `${castle}-${castle[0]}`)
    .replace(/O-O(?!-)/g, castle)
    .replace(/[KQRBN]/g, (letter) => pieces[letter]);
}
