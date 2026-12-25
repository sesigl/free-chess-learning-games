// What is right in which puzzle? The game and the tests use the same rules.
import * as C from './chess.js';
export const aufbau = (p) =>
  C.lies(p.brett.split('|'), { zauber: p.zauber, ohneDame: p.ohneDame, doppel: p.doppel, rennen: p.art === 'rennen' });
const sieht = (S, j) => C.zuege(S, j).filter((x) => C.dunkel(S.b[x]));
export const bedroht = (S) => C.figuren(S, true).filter((i) => C.angreifer(S, i, false).length);
// The piece could go to square j if the board were empty. Which square is in the way? -1: another reason.
export function hindernis(S, i, j) {
  const T = S.zauber?.[S.b[i]] || S.b[i];
  if (T === 'P' || C.zuege(S, i).includes(j)) return -1;
  const allein = { ...S, b: S.b.map((c, k) => (k === i ? c : '.')) };
  if (!C.zuege(allein, i).includes(j)) return -1;
  if (T === 'N') return j;
  const x = (j % S.w) - (i % S.w);
  const y = Math.floor(j / S.w) - Math.floor(i / S.w);
  const schritt = Math.sign(y) * S.w + Math.sign(x);
  for (let q = i + schritt; q !== j; q += schritt) if (S.b[q] !== '.') return q;
  return j;
}
// Result of a move: {fertig} solved, {weiter} not solved yet, {nein:'reason'} take the move back
export function zug(p, S, i, j) {
  const n = C.ziehe(S, i, j);
  const a = p.art;
  const weg = C.angreifer(n, j, false).length > 0;
  if (p.gefahr && weg) return { n, nein: 'aua', von: C.angreifer(n, j, false)[0] };
  if (p.schraeg && S.b[j] === '.') return { n, nein: 'schraeg' };
  if (p.kette && S.b[j] === '.') return { n, nein: 'kette' };
  if (a === 'sammeln') return { n, fertig: !n.dinge.size };
  if (a === 'schlag1') return S.b[j] !== '.' ? { n, fertig: true } : { n, nein: 'kette' };
  if (a === 'schlag') return { n, fertig: !C.figuren(n, false).length };
  if (a === 'ziel') return { n, fertig: n.ziel.has(j) };
  if (a === 'gibschach')
    return !C.schach(n, false)
      ? { n, nein: 'fastschach' }
      : weg
        ? { n, nein: 'aua', von: C.angreifer(n, j, false)[0] }
        : { n, fertig: true, ruf: 'schach' };
  if (a === 'matt')
    return C.matt(n, false)
      ? { n, fertig: true, ruf: 'matt' }
      : { n, nein: C.schach(n, false) ? 'fastmatt' : 'fastmatt2' };
  if (a === 'gabel')
    return sieht(n, j).length > 1 && !weg
      ? { n, fertig: true }
      : { n, nein: weg ? 'aua' : 'fastgabel', von: weg ? C.angreifer(n, j, false)[0] : undefined };
  if (a === 'rette') {
    const b = bedroht(n);
    return b.length ? { n, nein: 'fastrette', von: C.angreifer(n, b[0], false)[0] } : { n, fertig: true };
  }
  if (a === 'deck') {
    const b = bedroht(n).filter((x) => !C.angreifer(n, x, true).length);
    return b.length ? { n, nein: 'fastrette', von: C.angreifer(n, b[0], false)[0] } : { n, fertig: true };
  }
  if (a === 'flucht') return { n, fertig: true };
}
// Shortest solution from this position, or null
export function weg(p, S) {
  if (['sammeln', 'schlag', 'ziel'].includes(p.art)) {
    return C.loese(
      S,
      (n, j) => (p.art === 'ziel' ? n.ziel.has(j) : p.art === 'schlag' ? !C.figuren(n, false).length : !n.dinge.size),
      (q, i, j) => !zug(p, q, i, j).nein,
    );
  }
  for (const [i, j] of C.alle(S, true)) if (zug(p, S, i, j).fertig) return [[i, j]];
  return null;
}
// Right squares when the child must tap
export function felder(p, S) {
  const w = C.figuren(S, true);
  if (p.was === 'treffer') return [...new Set(w.flatMap((i) => sieht(S, i)))];
  if (p.was === 'kreuz') {
    const [a, b] = w.map((i) => C.zuege(S, i));
    return a.filter((x) => b.includes(x));
  }
  if (p.was === 'bedroht') return bedroht(S);
  if (p.was === 'geist') return C.figuren(S, false);
  if (p.was === 'spiegel') return w.map((i) => Math.floor(i / S.w) * S.w + S.w - 1 - (i % S.w));
}
