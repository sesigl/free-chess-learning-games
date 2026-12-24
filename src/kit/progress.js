/**
 * Progress of the player. Everything stays in the browser (localStorage). Nothing is sent to a server.
 * The start page reads the same entry and shows "continue" on the square of the game.
 */
const KEY = 'chess-hub';

/** @returns {Record<string, {done: number, total: number, at: number}>} */
export function readProgress() {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

/** A game calls this whenever its progress changes. */
export function reportProgress(game, done, total) {
  try {
    const all = readProgress();
    if (all[game]?.done === done && all[game]?.total === total) return;
    all[game] = { done, total, at: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Storage can be blocked. The game works without it.
  }
}
