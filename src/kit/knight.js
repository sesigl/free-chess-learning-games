/** Small helpers for squares and knight moves on an 8 × 8 board. */
const FILES = 'abcdefgh';
const JUMPS = [
  [1, -2],
  [2, -1],
  [2, 1],
  [1, 2],
  [-1, 2],
  [-2, 1],
  [-2, -1],
  [-1, -2],
];

/** `a8` → [0, 0], `h1` → [7, 7]: column from the left, row from the top. */
export const toPoint = (square) => [FILES.indexOf(square[0]), 8 - Number(square[1])];

/** [0, 0] → `a8`. Gives `null` outside the board. */
export const squareAt = (x, y) => (x >= 0 && x < 8 && y >= 0 && y < 8 ? `${FILES[x]}${8 - y}` : null);

export const knightMoves = (square) => {
  const [x, y] = toPoint(square);
  return JUMPS.map(([dx, dy]) => squareAt(x + dx, y + dy)).filter(Boolean);
};

/**
 * Shortest way of a knight, including both ends.
 * @param {(square: string) => boolean} isBlocked squares on which the knight must not land
 */
export function knightPath(from, to, isBlocked = () => false) {
  const before = new Map([[from, null]]);
  const queue = [from];
  for (const square of queue) {
    if (square === to) break;
    for (const next of knightMoves(square)) {
      if (before.has(next) || isBlocked(next)) continue;
      before.set(next, square);
      queue.push(next);
    }
  }
  if (!before.has(to)) return isBlocked === undefined ? [] : knightPath(from, to);
  const path = [];
  for (let square = to; square; square = before.get(square)) path.unshift(square);
  return path;
}
