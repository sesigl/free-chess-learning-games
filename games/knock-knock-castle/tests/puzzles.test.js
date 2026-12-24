import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { setMessages } from '../../../src/kit/i18n.js';
import { LANGUAGE_CODES } from '../../../src/kit/languages.js';
import * as chess from '../src/chess.js';
import * as rules from '../src/rules.js';

const readStory = async (lang) => {
  setMessages(lang, { ui: {}, story: (await import(`../locales/${lang}/story.json`)).default });
  return (await import('../src/story.js')).readStory();
};
const story = await readStory(LANGUAGE_CODES[0]);
const picture = (name) => existsSync(path.resolve(import.meta.dirname, `../assets/images/${name}.webp`));
const thing = (name) => (name.startsWith('../') ? name.slice(3) : story.FIG[name] ? name : `d_${name}`);
/** Things that the game draws itself. */
const DRAWN = ['schmetterling', 'blase'];

/** All puzzles, with the rounds of a fight as single entries: [place, page]. */
const pages = story.TAGE.flatMap((door, index) =>
  door.seiten.flatMap((page, number) => [
    [`door ${index + 1}, page ${number}`, page],
    ...(page.t === 'kampf'
      ? page.runden.map((round, i) => [`door ${index + 1}, page ${number}, round ${i}`, round])
      : []),
  ]),
);
const puzzles = pages.filter(([, page]) => page.t === 'schach');

describe('chess puzzles', () => {
  test('there are many of them', () => expect(puzzles.length).toBeGreaterThan(80));

  test.each(puzzles)('%s can be solved', (_, page) => {
    const board = rules.aufbau(page);
    expect(page.brett.split('|').every((row) => row.length === board.w)).toBe(true);
    if (page.art === 'tipp') {
      const squares = rules.felder(page, board);
      expect(squares.length).toBeGreaterThan(0);
      if (page.was === 'kreuz') expect(squares).toHaveLength(1);
      return;
    }
    expect(rules.weg(page, board)?.length).toBeGreaterThan(0);
    if (page.art === 'flucht') expect(chess.schach(board, true)).toBeTruthy();
    if (page.art === 'matt') expect(chess.schach(board, true) || chess.schach(board, false)).toBeFalsy();
  });

  test('Zig walks on light squares and Zag on dark squares', () => {
    for (const [place, page] of puzzles) {
      if (!['zick', 'zack'].includes(page.wer)) continue;
      const board = rules.aufbau(page);
      const bishops = chess.figuren(board, true).filter((square) => board.b[square] === 'B');
      if (bishops.length === 1) expect(chess.farbe(board, bishops[0]) === 'hell', place).toBe(page.wer === 'zick');
    }
  });
});

describe('pawn race', () => {
  test('the hint never gives away a won or an even race', () => {
    // Pip's a-pawn is blocked here. A child was once told to move it although the other way was right.
    const best = (rows) => {
      const board = chess.lies(rows.split('|'), { rennen: true });
      const { i, j } = chess.antwort(board, true, 1, () => 0);
      return [i, j];
    };
    expect(best('ppp.|...p|....|..P.|PP.P')).not.toEqual([16, 12]);
    expect(best('ppp.|....|...p|P..P|.PP.')).not.toEqual([12, 8]);
    expect(best('....|p...|...P|P...|....')).toEqual([11, 7]);
  });
});

describe('story', () => {
  test('every door has one mouse, and every door but the last has one star', () => {
    story.TAGE.forEach((door, index) => {
      expect(
        door.seiten.filter((page) => page.maus),
        `door ${index + 1}`,
      ).toHaveLength(1);
      if (index < 29)
        expect(
          door.seiten.filter((page) => page.ding === 'stern' && page.t === 'sag'),
          `door ${index + 1}`,
        ).toHaveLength(1);
    });
  });

  test('all pictures exist', () => {
    const names = new Set(story.TAGE.map((door) => `b_${door.ort}`));
    for (const [, page] of pages) {
      const things = [page.ding, page.wand, page.wurf, page.t === 'wurf' && page.ziel, page.aus, ...(page.ziele ?? [])];
      if (page.t === 'such') things.push(...page.wo.flatMap((entry) => entry.split(':')));
      if (page.opt) things.push(...page.opt.map((option) => option.bild));
      for (const name of things) if (name && !DRAWN.includes(name)) names.add(thing(name));
      if (page.wer && !['erzaehler', 'spiegelheld'].includes(page.wer))
        names.add(page.pose ? `${page.wer}_${page.pose}` : page.wer);
    }
    expect([...names].filter((name) => !picture(name))).toEqual([]);
  });

  test.each(LANGUAGE_CODES)('%s: no text is missing', async (lang) => {
    const texts = JSON.stringify(await readStory(lang), (_, value) => value);
    const { TAGE } = await readStory(lang);
    for (const door of TAGE)
      for (const key of ['titel', 'tuer', 'morgen', 'thema', 'frage']) expect(door[key]).toBeTruthy();
    expect(texts).not.toContain('undefined');
  });
});
