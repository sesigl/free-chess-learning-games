/** Lists every spoken line with its speaker. The voice generator and the audio check use this list. */
/** Speaker for each kind of piece. */
export const PFIG = { P: 'pieps', R: 'rumms', B: 'zick', N: 'hoppla', Q: 'donna', K: 'gaehn' };

/** Lines of one door. Door 0 is the introduction. `story` is the result of `readStory()`. */
export function doorLines(door, { TAGE, INTRO }) {
  const lines = [];
  const add = (id, speaker, text) => text && lines.push({ id: `${door}.${id}`, speaker, text });
  const data = door ? TAGE[door - 1] : null;
  if (data) {
    add('tuer', 'erzaehler', data.tuer);
    add('morgen', 'erzaehler', data.morgen);
  }
  (data?.seiten ?? INTRO).forEach((page, index) => {
    add(index, page.wer, page.text);
    page.opt?.forEach((option, i) => {
      add(`${index}.w${i}`, page.wer, option.wort);
      add(`${index}.a${i}`, option.stimme || page.wer, option.antwort);
    });
    page.runden?.forEach((round, i) => add(`${index}.r${i}`, round.wer, round.text));
    page.spruch?.forEach((text, i) => add(`${index}.s${i}`, page.wer, text));
    for (const end of ['sieg', 'nieder', 'remis']) add(`${index}.${end}`, page.wer, page[end]);
  });
  return lines;
}

/** Lines that every door can use. */
export function commonLines({ ALLGEMEIN, FIG, POOLWER }) {
  const lines = [];
  for (const [name, phrases] of Object.entries(ALLGEMEIN)) {
    if (Array.isArray(phrases))
      phrases.forEach((text, i) => lines.push({ id: `x.${name}.${i}`, speaker: POOLWER[name], text }));
    else
      for (const [piece, list] of Object.entries(phrases))
        list.forEach((text, i) => lines.push({ id: `x.${name}.${piece}.${i}`, speaker: PFIG[piece], text }));
  }
  for (const [id, character] of Object.entries(FIG))
    if (character.spruch) lines.push({ id: `x.spruch.${id}`, speaker: id, text: character.spruch });
  return lines;
}
