import { Chess } from 'chess.js';
import { describe, expect, test } from 'vitest';
import { setMessages } from '../../../src/kit/i18n.js';
import { LANGUAGE_CODES } from '../../../src/kit/languages.js';
import course from '../src/data/course.json';
import frequency from '../src/data/frequency.json';
import puzzles from '../src/data/puzzles.json';
import responses from '../src/data/responses.json';

const after = (moves) => {
  const chess = new Chess();
  for (const move of moves.split(' ').filter(Boolean)) chess.move(move);
  return chess;
};

/** The data and the game compare moves without the signs for check and mate. */
const plain = (move) => move.replace(/[+#]/g, '');
const legalMoves = (chess) => chess.moves().map(plain);

describe('replies by Black', () => {
  test('there are at least 100', () => expect(responses.length).toBeGreaterThanOrEqual(100));

  test.each(responses.map((entry) => [entry.id, entry]))('%s is a legal position with a legal answer', (_, entry) => {
    const chess = after(entry.m);
    expect(chess.turn()).toBe('w');
    const legal = legalMoves(chess);
    expect(legal).toContain(plain(entry.r));
    for (const [move] of entry.p) expect(legal).toContain(plain(move));
    for (const [move, line] of Object.entries(entry.c)) {
      const copy = new Chess(chess.fen());
      copy.move(move);
      for (const reply of line.split(' ')) copy.move(reply);
    }
  });

  test('frequencies are sorted and point to an exercise', () => {
    const shares = frequency.first.map(([, share]) => share);
    expect(shares).toEqual([...shares].sort((a, b) => b - a));
    for (const [, , id] of frequency.first) expect(responses.some((entry) => entry.id === id)).toBe(true);
  });
});

describe('course', () => {
  test.each(course.lines.map((line) => [line.id, line]))('line %s is legal', (_, line) => {
    after(line.mv.join(' '));
  });
  test('all exercises of the ten days exist', () => {
    expect(course.days).toHaveLength(10);
    const exists = {
      l: (key) => course.lessons[key],
      v: (key) => course.lines.find((line) => line.id === key),
      q: (key) => course.quiz[key],
      p: (key) => course.puzzleSets[key],
      g: (key) => course.games[key],
      s: () => true,
      x: () => true,
      a: () => true,
    };
    for (const step of course.days.flat()) expect(exists[step[0]](step[1]), step.join('-')).toBeTruthy();
  });
  test('every puzzle set uses known puzzles', () => {
    const known = new Set(
      Object.keys(puzzles).length && !Array.isArray(puzzles)
        ? Object.keys(puzzles)
        : puzzles.map((puzzle) => puzzle.id ?? puzzle[0]),
    );
    for (const [name, ids] of Object.entries(course.puzzleSets))
      expect(
        ids.filter((id) => !known.has(id)),
        name,
      ).toEqual([]);
  });
});

describe.each(LANGUAGE_CODES)('texts in %s', (lang) => {
  test('have a comment only for moves that are legal', async () => {
    const texts = (await import(`../locales/${lang}/responses.json`)).default;
    for (const entry of responses) {
      const text = texts[entry.id];
      const legal = legalMoves(after(entry.m));
      for (const move of [...Object.keys(text.good ?? {}), ...Object.keys(text.weak ?? {})])
        expect(legal, `${entry.id} ${move}`).toContain(plain(move));
      expect(text.hints.length, entry.id).toBeGreaterThanOrEqual(2);
    }
  });
  test('load without gaps', async () => {
    const files = ['ui', 'responses', 'rules', 'course'];
    const contents = await Promise.all(files.map((name) => import(`../locales/${lang}/${name}.json`)));
    setMessages(lang, Object.fromEntries(files.map((name, index) => [name, contents[index].default])));
    const content = await import('../src/content.js');
    expect(content.SIT.every((entry) => entry.t && entry.i && entry.w && entry.h.length)).toBe(true);
    expect(Object.keys(content.K).length).toBeGreaterThanOrEqual(40);
  });
});
