import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import * as chess from '../src/chess.js';
import story from '../src/data/story.json' with { type: 'json' };
import * as rules from '../src/rules.js';

const boards = story.doors.flatMap(({ seiten }, door) =>
  seiten.flatMap((page) => [page, ...(page.runden ?? [])]).flatMap((page) => (page.brett ? [[door + 1, page]] : [])),
);
const step = (S, i, j) => [Math.abs((j % S.w) - (i % S.w)), Math.abs(Math.floor(j / S.w) - Math.floor(i / S.w))];
/** The way of each piece on an empty board, written down again without the code of the game. */
const WAY = {
  R: ([x, y]) => !x !== !y,
  B: ([x, y]) => x === y && x > 0,
  Q: ([x, y]) => !x !== !y || (x === y && x > 0),
  N: ([x, y]) => x * y === 2,
  K: ([x, y]) => Math.max(x, y) === 1,
};

describe('why a piece cannot go to a square', () => {
  test('a rook behind a wall says that something is in the way', () => {
    const S = chess.lies(['R.#.p']);
    expect(rules.hindernis(S, 0, 4)).toBe(2);
    expect(rules.hindernis(S, 0, 1)).toBe(-1);
  });

  test('"too slanty" and "only one step" are never wrong, on every board of the game', () => {
    let blocked = 0;
    for (const [door, page] of boards) {
      const S = rules.aufbau(page);
      for (const i of chess.figuren(S, true)) {
        const way = WAY[S.zauber?.[S.b[i]] || S.b[i]];
        if (!way) continue;
        for (let j = 0; j < S.b.length; j++) {
          if (j === i || chess.zuege(S, i).includes(j)) continue;
          const square = rules.hindernis(S, i, j);
          expect(square >= 0, `door ${door}, ${page.brett}, ${i} to ${j}`).toBe(way(step(S, i, j)));
          if (square >= 0) {
            blocked++;
            expect(S.b[square]).not.toBe('.');
          }
        }
      }
    }
    expect(blocked).toBeGreaterThan(50);
  });
});

test('the character plays something after every free choice', () => {
  const source = readFileSync(path.resolve(import.meta.dirname, '../src/acts.js'), 'utf8');
  const acts = [...source.matchAll(/^ {2}(\w+): (?:async )?\(/gm)].map((match) => match[1]);
  const free = story.doors
    .flatMap(({ seiten }) => seiten)
    .filter((page) => page.t === 'wahl' && !page.opt.some((option) => option.falsch));
  expect(free.length).toBeGreaterThan(10);
  for (const option of free.flatMap((page) => page.opt)) expect(acts).toContain(option.tut);
});
