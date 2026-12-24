import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { keyed, num, san, setMessages, tr } from '../../src/kit/i18n.js';
import { knightMoves, knightPath, squareAt, toPoint } from '../../src/kit/knight.js';
import { localMove } from '../../src/kit/notation.js';
import { readProgress, reportProgress } from '../../src/kit/progress.js';

describe('knight', () => {
  test('squares and points belong together', () => {
    expect(toPoint('a8')).toEqual([0, 0]);
    expect(squareAt(7, 7)).toBe('h1');
    expect(squareAt(8, 0)).toBeNull();
  });
  test('knows its moves', () => {
    expect(knightMoves('a1').sort()).toEqual(['b3', 'c2']);
    expect(knightMoves('e4')).toHaveLength(8);
  });
  test('finds the shortest way', () => {
    expect(knightPath('g1', 'g1')).toEqual(['g1']);
    expect(knightPath('g1', 'f3')).toHaveLength(2);
    expect(knightPath('a1', 'h8')).toHaveLength(7);
  });
  test('goes around blocked squares, and ignores them when there is no other way', () => {
    expect(knightPath('g1', 'e5', (square) => square === 'f3')).not.toContain('f3');
    expect(knightPath('a1', 'd4', () => true)).toHaveLength(3);
  });
});

describe('texts', () => {
  beforeEach(() =>
    setMessages('de', {
      ui: { 'a.move': 'Zug {0}: {1}', 'a.count': { 0: 'keiner', one: '{0} Zug', other: '{0} Züge' } },
    }),
  );
  test('fill in values and choose the plural form', () => {
    expect(tr('a.move', 3, 'Sf3')).toBe('Zug 3: Sf3');
    expect([0, 1, 5].map((n) => tr('a.count', n))).toEqual(['keiner', '1 Zug', '5 Züge']);
  });
  test('remember which key made a text', () => {
    expect(keyed(() => tr('a.move', 1, 'e4'))).toEqual(['Zug 1: e4', 'a.move']);
  });
  test('write moves and numbers in the language', () => {
    expect(san('Nbd2+')).toBe('Sbd2+');
    expect(localMove('O-O-O', 'de')).toBe('0-0-0');
    expect(localMove('exd8=Q#', 'de')).toBe('exd8=D#');
    expect(localMove('Bxf7+', 'en')).toBe('Bxf7+');
    expect(num(1234.5, 1)).toBe('1.234,5');
  });
});

describe('progress', () => {
  beforeEach(() => {
    const data = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());
  test('is stored for every game', () => {
    reportProgress('one', 3, 30);
    reportProgress('two', 1, 10);
    expect(readProgress()).toMatchObject({ one: { done: 3, total: 30 }, two: { done: 1, total: 10 } });
  });
  test('survives damaged or blocked storage', () => {
    localStorage.setItem('chess-hub', '{');
    expect(readProgress()).toEqual({});
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(() => reportProgress('one', 1, 2)).not.toThrow();
  });
});
