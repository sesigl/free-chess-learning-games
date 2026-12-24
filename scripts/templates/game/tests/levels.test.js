import { expect, test } from 'vitest';
import { knightPath } from '../../../src/kit/knight.js';
import { LEVELS } from '../src/levels.js';

test.each(LEVELS)('level that starts on $start can be solved', ({ start, pawns }) => {
  expect(pawns.length).toBeGreaterThan(0);
  expect(new Set([start, ...pawns]).size).toBe(pawns.length + 1);
  for (const pawn of pawns) expect(knightPath(start, pawn).length).toBeGreaterThan(1);
});
