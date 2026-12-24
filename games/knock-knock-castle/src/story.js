/**
 * Joins the neutral story (`data/story.json`: pages, boards, pictures) with the texts of the current language
 * (`locales/<lang>/story.json`). The key of a text is also the id of its recording, for example `3.5` or `3.5.w1`.
 *
 * Boards are written as rows with `|` between them. Capital letters are heroes: P Pip, R Boomer, B Zig or Zag, N Hopscotch,
 * Q Donna, K King Yawn. Small letters are villains: p Splat, r Stomper, b Flit, n Whinny, q Lady Nasty, k Count Grumble.
 * `*` is something to collect, `o` is a goal and `#` is a wall.
 */
import { section } from '../../../src/kit/i18n.js';
import story from './data/story.json' with { type: 'json' };

const fromEntries = (object, map) =>
  Object.fromEntries(Object.entries(object).map(([key, value]) => [key, map(value, key)]));

/** Reads the whole story in the current language. */
export function readStory() {
  const texts = section('story');
  const list = (prefix, length) => Array.from({ length }, (_, index) => texts[`${prefix}${index}`]);

  function page(door, { opt, runden, spruch, ende, ...data }, index) {
    const id = `${door}.${index}`;
    return {
      ...data,
      text: texts[id],
      ...(opt && {
        opt: opt.map((option, i) => ({ ...option, wort: texts[`${id}.w${i}`], antwort: texts[`${id}.a${i}`] })),
      }),
      ...(runden && { runden: runden.map((round, i) => ({ ...round, text: texts[`${id}.r${i}`] })) }),
      ...(spruch && { spruch: list(`${id}.s`, spruch) }),
      ...(ende && { sieg: texts[`${id}.sieg`], nieder: texts[`${id}.nieder`], remis: texts[`${id}.remis`] }),
    };
  }

  return {
    /** All characters: name, saying for the album and the picture that the album shows. */
    FIG: fromEntries(story.characters, (character, id) => ({
      ...character,
      name: texts[`name.${id}`],
      vorher: texts[`name.${id}.before`],
      spruch: texts[`x.spruch.${id}`],
    })),
    /** The four superheroes that a child can choose. */
    HELDEN: Object.fromEntries(
      story.heroes.map((id) => [id, { name: texts[`hero.${id}`], text: texts[`hero.${id}.text`] }]),
    ),
    INTRO: story.intro.map((data, index) => page(0, data, index)),
    /** The 30 doors. */
    TAGE: story.doors.map(({ seiten, ...data }, index) => {
      const door = index + 1;
      return {
        ...data,
        titel: texts[`${door}.title`],
        tuer: texts[`${door}.tuer`],
        morgen: texts[`${door}.morgen`],
        thema: texts[`${door}.theme`],
        frage: texts[`${door}.question`],
        seiten: seiten.map((entry, i) => page(door, entry, i)),
      };
    }),
    /** Short phrases that every door uses, some of them for each kind of piece. */
    ALLGEMEIN: fromEntries(story.phrases, (phrase, name) =>
      typeof phrase === 'number'
        ? list(`x.${name}.`, phrase)
        : fromEntries(phrase, (length, piece) => list(`x.${name}.${piece}.`, length)),
    ),
    /** Who speaks a phrase. */
    POOLWER: story.phraseVoices,
  };
}

export const { FIG, HELDEN, INTRO, TAGE, ALLGEMEIN, POOLWER } = readStory();
