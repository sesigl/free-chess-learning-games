import { describe, expect, test } from 'vitest';
import { DEFAULT_LIMIT, doorsLeft, doorsToday, LIMITS } from '../src/limit.js';

const at = (...parts) => new Date(...parts).getTime();
const noon = at(2026, 11, 31, 12);
const morning = at(2026, 11, 31, 8);
const yesterday = at(2026, 11, 30, 23, 59);

describe('daily limit', () => {
  test('counts only the doors of today', () => {
    expect(doorsToday({}, noon)).toBe(0);
    expect(doorsToday({ 1: yesterday, 2: morning, 3: noon }, noon)).toBe(2);
  });

  test('goes down to 0 and never below', () => {
    expect(doorsLeft({ 1: yesterday }, 3, noon)).toBe(3);
    expect(doorsLeft({ 1: morning, 2: morning }, 3, noon)).toBe(1);
    expect(doorsLeft({ 1: morning, 2: morning, 3: morning }, 3, noon)).toBe(0);
    expect(doorsLeft({ 1: morning, 2: morning, 3: morning }, 1, noon)).toBe(0);
  });

  test('starts again at midnight, also in a new year', () => {
    const finished = { 1: noon, 2: noon, 3: noon };
    expect(doorsLeft(finished, 3, at(2026, 11, 31, 23, 59))).toBe(0);
    expect(doorsLeft(finished, 3, at(2027, 0, 1, 0, 0))).toBe(3);
  });

  test('0 switches the limit off', () => {
    expect(doorsLeft({ 1: noon, 2: noon, 3: noon, 4: noon }, 0, noon)).toBe(Number.POSITIVE_INFINITY);
  });

  test('turning the clock back does not open more doors', () => {
    expect(doorsLeft({ 1: noon, 2: noon, 3: noon }, 3, yesterday)).toBe(0);
  });

  test('the first setting is one of the choices', () => expect(LIMITS).toContain(DEFAULT_LIMIT));
});
