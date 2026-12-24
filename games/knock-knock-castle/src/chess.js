// Small chess rules for boards of any size. White: PNBRQK, dark: pnbrqk, '#' and '~' are obstacles, '.' is empty.
// Squares count from the top left: i = y * w + x. White pawns walk up.
const B = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const R = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const N = [
  [1, 2],
  [2, 1],
  [-1, 2],
  [-2, 1],
  [1, -2],
  [2, -1],
  [-1, -2],
  [-2, -1],
];
export const weiss = (c) => c >= 'A' && c <= 'Z',
  dunkel = (c) => c >= 'a' && c <= 'z';
const wert = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
// Reads rows such as ['..*','.P.']. '*' = collect, 'o' = goal
export function lies(z, mehr = {}) {
  const h = z.length;
  const w = z[0].length;
  const b = [];
  const dinge = new Set();
  const ziel = new Set();
  z.join('')
    .split('')
    .forEach((c, i) => {
      if (c === '*') {
        dinge.add(i);
        c = '.';
      }
      if (c === 'o') {
        ziel.add(i);
        c = '.';
      }
      b.push(c);
    });
  return { w, h, b, dinge, ziel, ...mehr };
}
export const kopie = (S) => ({ ...S, b: S.b.slice(), dinge: new Set(S.dinge) });
export const farbe = (S, i) => (((i % S.w) + (S.h - 1 - Math.floor(i / S.w))) % 2 ? 'hell' : 'dunkel');
// All target squares of the piece on i. angriff: also empty capture squares of a pawn; own pieces count as protected
export function zuege(S, i, angriff = false) {
  const c = S.b[i];
  const W = weiss(c);
  const x = i % S.w;
  const y = Math.floor(i / S.w);
  const r = [];
  let t = c.toUpperCase();
  t = (W && S.zauber?.[t]) || t;
  const da = (a, b) => (a >= 0 && b >= 0 && a < S.w && b < S.h ? S.b[b * S.w + a] : null);
  const frei = (q) => q === '.';
  const feind = (q) => q && (W ? dunkel(q) : weiss(q));
  const zu = (a, b) => r.push(b * S.w + a);
  if (t === 'P') {
    const d = W ? -1 : 1;
    for (const s of [-1, 1]) {
      const q = da(x + s, y + d);
      if (q !== null && (angriff ? q !== '#' && q !== '~' : feind(q))) zu(x + s, y + d);
    }
    if (!angriff && da(x, y + d) === '.') {
      zu(x, y + d);
      if (S.doppel && y === (W ? S.h - 2 : 1) && da(x, y + 2 * d) === '.') zu(x, y + 2 * d);
    }
    return r;
  }
  const lang = 'BRQ'.includes(t);
  for (const [dx, dy] of t === 'N' ? N : t === 'B' ? B : t === 'R' ? R : [...B, ...R])
    for (let k = 1; k <= (lang ? 9 : 1); k++) {
      const q = da(x + dx * k, y + dy * k);
      if (q === null || q === '#' || q === '~') break;
      if (frei(q)) {
        zu(x + dx * k, y + dy * k);
        continue;
      }
      if (feind(q) || angriff) zu(x + dx * k, y + dy * k);
      break;
    }
  return r;
}
export const figuren = (S, W) => S.b.flatMap((c, i) => ((W ? weiss(c) : dunkel(c)) ? [i] : []));
// Which pieces of color W attack the square?
export const angreifer = (S, feld, W) => figuren(S, W).filter((i) => zuege(S, i, true).includes(feld));
export function ziehe(S, i, j) {
  const n = kopie(S);
  let c = n.b[i];
  if (c === 'P' && j < S.w && !S.ohneDame && !S.zauber?.P) c = 'Q';
  if (c === 'p' && j >= S.w * (S.h - 1)) c = 'q';
  n.b[j] = c;
  n.b[i] = '.';
  n.dinge.delete(j);
  return n;
}
export const koenig = (S, W) => S.b.indexOf(W ? 'K' : 'k');
export const schach = (S, W) => {
  const k = koenig(S, W);
  return k >= 0 && angreifer(S, k, !W).length > 0;
};
export const legal = (S, i) => {
  const W = weiss(S.b[i]);
  return zuege(S, i).filter((j) => S.b[j].toLowerCase() !== 'k' && (koenig(S, W) < 0 || !schach(ziehe(S, i, j), W)));
};
export const alle = (S, W) => figuren(S, W).flatMap((i) => legal(S, i).map((j) => [i, j]));
export const matt = (S, W) => schach(S, W) && !alle(S, W).length;
// Shortest way to the goal when only White moves. fertig(S) = done, gut(S,i,j,neu) = move is allowed
export function loese(S0, fertig, gut = () => true, max = 30000) {
  const key = (S) => S.b.join('') + [...S.dinge].join();
  const Q = [[S0, null, null]];
  const seen = new Set([key(S0)]);
  for (let a = 0; a < Q.length && Q.length < max; a++) {
    const [S] = Q[a];
    for (const [i, j] of alle(S, true)) {
      const n = ziehe(S, i, j);
      if (!gut(S, i, j, n)) continue;
      const k = key(n);
      if (seen.has(k)) continue;
      seen.add(k);
      Q.push([n, a, [i, j]]);
      if (fertig(n, j)) {
        const r = [];
        for (let q = Q.length - 1; Q[q][2]; q = Q[q][1]) r.unshift(Q[q][2]);
        return r;
      }
    }
  }
  return null;
}
/* ---- Opponent ---- */
function stand(S) {
  let s = 0;
  S.b.forEach((c, i) => {
    if (!weiss(c) && !dunkel(c)) return;
    const W = weiss(c);
    const y = Math.floor(i / S.w);
    const x = i % S.w;
    const t = c.toLowerCase();
    const vor = W ? S.h - 1 - y : y;
    s +=
      (W ? 1 : -1) *
      (wert[t] * 100 +
        (t === 'p'
          ? vor * vor * (S.rennen ? 6 : 2)
          : t === 'k'
            ? 0
            : 4 - Math.abs(x - (S.w - 1) / 2) - Math.abs(y - (S.h - 1) / 2)));
  });
  return s;
}
export const vorn = (S) =>
  S.b.slice(0, S.w).some((c) => c === 'P' || c === 'Q')
    ? 'w'
    : S.b.slice(S.w * (S.h - 1)).some((c) => c === 'p' || c === 'q')
      ? 'd'
      : '';
function suche(S, W, t, a, b) {
  if (S.rennen) {
    const v = vorn(S);
    if (v) return (v === 'w') === W ? 5000 + t : -5000 - t;
  }
  const M = alle(S, W);
  if (!M.length) return S.rennen || !schach(S, W) ? 0 : -9000 - t;
  if (t <= 0) return (W ? 1 : -1) * stand(S);
  M.sort((x, y) => (S.b[y[1]] !== '.') - (S.b[x[1]] !== '.'));
  for (const [i, j] of M) {
    const v = -suche(ziehe(S, i, j), !W, t - 1, -b, -a);
    if (v >= b) return v;
    if (v > a) a = v;
  }
  return a;
}
// Pawn race to the end: 1 = the side to move wins, 0 = nobody wins, -1 = it loses. Small boards only.
function rennende(S, W, a, b, kennt) {
  const v = vorn(S);
  if (v) return (v === 'w') === W ? 1 : -1;
  const k = S.b.join('') + (W ? 1 : 0);
  const alt = kennt.get(k);
  if (alt && ((alt.a <= a && alt.b >= b) || (alt.a === -1 && alt.b === 1))) return alt.r;
  const M = alle(S, W).sort((x, y) => (W ? x[1] - y[1] : y[1] - x[1]));
  let r = -1;
  if (!M.length) r = alle(S, !W).length ? -rennende(S, !W, -b, -a, kennt) : 0;
  let best = a;
  for (const [i, j] of M) {
    r = Math.max(r, -rennende(ziehe(S, i, j), !W, -b, -best, kennt));
    best = Math.max(best, r);
    if (best >= b) break;
  }
  kennt.set(k, { a, b, r });
  return r;
}
// stark 0: playful opponent that often misses things. stark 1: good hint for the child
export function antwort(S, W, stark = 0, zufall = Math.random) {
  const tief = stark ? (S.rennen ? 6 : 2) : 1;
  const laerm = stark ? 0 : S.rennen ? 420 : 300;
  const kennt = new Map();
  const ende = (n) => (stark && S.rennen ? -rennende(n, !W, -1, 1, kennt) * 1e5 : 0);
  const M = alle(S, W).map(([i, j]) => {
    const n = ziehe(S, i, j);
    return { i, j, v: ende(n) - suche(n, !W, tief, -1e5, 1e5) + zufall() * laerm };
  });
  return M.sort((a, b) => b.v - a.v)[0] || null;
}
export const vorteil = (S) => stand(S) / 100;
