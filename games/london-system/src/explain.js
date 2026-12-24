// Explanations from the position and the calculation. Every sentence is checked on the board before it is used.
import { Chess } from 'chess.js';
import { san as de, keyed, tr } from '../../../src/kit/i18n.js';
export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
// Piece names in every grammatical form the sentences need. A language without cases repeats the same words.
// Messages that name a small drawback only, and messages that say Black simply takes something
const LAU = new Set([
  'explain.after_this_you_can_no_longer_castle',
  'explain.on_e2_the_knight_blocks_the_bishop',
  'explain.on_e2_the_queen_blocks_the_bishop',
  'explain.then_your_pawn_is_on_f4_in',
  'explain.the_pawn_takes_the_f3_square_away',
  'explain.on_the_rim_the_knight_reaches_fewer',
  'explain.the_d3_square_really_belongs_to_the',
  'explain.the_queen_comes_out_early_black_can',
  'explain.the_queen_has_no_job_here_yet',
  'explain.moves_again_that_costs_time',
  'explain.the_move_loosens_the_pawns_in_front',
  'explain.after_that_your_king_should_not_castle',
  'explain.the_rook_pawn_does_not_help_your',
]);
const NIMMT = new Set([
  'explain.black_simply_takes_the_pawn_on_with',
  'explain.with_black_takes_you_do_recapture_but',
  'explain.with_black_takes_and_you_cannot_recapture',
  'explain.with_black_can_take_on',
]);
const forms = (f) => Object.fromEntries('pnbrqk'.split('').map((p) => [p, tr(`piece.${f}.${p}`)]));
export const NOM = forms('name'),
  WHO = forms('a'),
  AKK = forms('the_obj'),
  DEIN = forms('your_obj'),
  DER = forms('the');
const EIN = forms('a_obj');
const DAT = forms('the_dat');
const SEIN = forms('his_obj');
const PL = forms('pair');
const der = (p) => DER[p];
const Der = (p) => DER[p][0].toUpperCase() + DER[p].slice(1);

export { de };
export const plain = (s) => s.replace(/[+#]/g, '');
export const worth = (v) =>
  [1, 2, 3, 5, 9].includes(v) ? tr(`worth.${v}`) : v > 9 ? tr('worth.decisive') : tr('worth.about', v);
const missing = (v) => (v === 1 ? tr('worth.1_missing') : v === 5 ? tr('worth.5_missing') : worth(v));
// Names the loss exactly. T: what the other side has captured more at the counted point, by kind of piece
const zahl = (n) => (n >= 1 && n <= 5 ? tr(`number.${n}`) : String(n));
const menge = (p, n) => (n === 1 ? tr(`count.one.${p}`) : tr(`count.many.${p}`, zahl(n)));
const wert = (q) => {
  const T = q.T;
  if (!T || q.v > 9 || q.v < 1) return q.v < 2 || q.v > 9 ? worth(q.v) : tr('worth.about', q.v);
  const N = [
    ['q', T.q],
    ['r', T.r],
    ['m', T.n + T.b],
    ['p', T.p],
  ];
  const a = N.filter((x) => x[1] > 0).map((x) => menge(...x));
  const b = N.filter((x) => x[1] < 0).map((x) => menge(x[0], -x[1]));
  return a.length ? (b.length ? tr('count.for', liste(a), liste(b)) : liste(a)) : worth(q.v);
};
const all = (c) => c.board().flat().filter(Boolean);
const stark = (x) => `<strong>…⁠${de(x)}</strong>`;
const liste = (l) => (l.length > 1 ? tr('list.and', l.slice(0, -1).join(', '), l.at(-1)) : l[0] || '');
const dreh = (c) => {
  const f = c.fen().split(' ');
  f[1] = f[1] === 'w' ? 'b' : 'w';
  f[3] = '-';
  try {
    return new Chess(f.join(' '));
  } catch {
    return null;
  }
};
// plays the main line and counts what the side to move wins in total. taken: value that the other side captured before
export function run(fen, pv, taken = 0, cap = '') {
  const c = new Chess(fen);
  const me = c.turn();
  const L = [];
  for (const u of pv.slice(0, 12)) {
    let m;
    try {
      m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    } catch {
      break;
    }
    L.push(m);
    if (c.isCheckmate()) break;
  }
  const sans = L.map((m) => m.san);
  const mate = c.isCheckmate();
  let bal = -taken;
  let first = null;
  let at = null;
  let v = 0;
  let v1 = 0;
  let T = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const Q = [];
  if (cap) T[cap]--;
  else if (taken) T = null;
  // counts only at quiet points: the opponent has replied and the next move is no capture
  for (const [i, m] of L.entries()) {
    const s = m.color === me ? 1 : -1;
    if (m.captured) {
      bal += s * VAL[m.captured];
      if (T) T[m.captured] += s;
      if (s > 0 && !first) first = { p: m.captured, s: m.to, i: i + 1 };
    }
    if (m.promotion) {
      bal += s * (VAL[m.promotion] - 1);
      T = null;
    }
    const quiet = s < 0 && (L[i + 1] ? !L[i + 1].captured : !m.captured);
    if (quiet) {
      Q.push([i + 1, bal, T && { ...T }]);
      at = i + 1;
      v = bal;
    }
  }
  // If the other side wins something back later, only the rest counts
  const N = Q.filter((q) => first && q[0] >= first.i);
  v1 = N[0]?.[1] ?? v;
  if (N.length) {
    v = Math.min(...N.map((q) => q[1]));
    const e = N.at(-1)[1];
    if (v < v1 && v < e) v = Math.min(v1, e);
    at = N.find((q) => q[1] === v)[0];
  }
  if (at === null) {
    at = L.length;
    v = bal;
  }
  if (mate) v = L.at(-1).color === me ? 99 : -99;
  return { v, v1, n: at, Q, sans, first, T: Q.find((q) => q[0] === at)?.[2] ?? null };
}
// What does the side to move win when both capture on this square as long as it pays?
const schlag = (c, to) =>
  c
    .moves({ verbose: true })
    .filter((m) => m.captured && m.to === to && (!m.promotion || m.promotion === 'q'))
    .sort((a, b) => (VAL[a.piece] || 99) - (VAL[b.piece] || 99))[0];
export function see(c, to) {
  const m = schlag(c, to);
  if (!m) return 0;
  const g = new Chess(c.fen());
  g.move(m.san);
  return Math.max(0, VAL[m.captured] - see(g, to));
}
// White has recaptured on to and Black is to move: does Black still win something, or time?
function danach(g, to) {
  let w = null;
  let z = null;
  const R = g.get(to);
  for (const m of g.moves({ verbose: true })) {
    if (m.promotion && m.promotion !== 'q') continue;
    const h = new Chess(g.fen());
    h.move(m.san);
    const v = see(h, m.to);
    if (m.captured || m.promotion) {
      const n = (VAL[m.captured] || 0) + (m.promotion ? 8 : 0) - v;
      if (n >= 2 && n > (w?.n || 0)) w = { n, m };
    } else if (
      !v &&
      R &&
      h.attackers(to, 'b').includes(m.to) &&
      (VAL[R.type] > VAL[m.piece] || !h.attackers(to, 'w').length)
    ) {
      const r = (m.piece === 'n' ? 0 : m.piece === 'b' ? 1 : m.piece === 'p' ? 2 : 9) + (m.from[1] === '8' ? 0 : 3);
      if (r < 9 && r < (z?.r ?? 9)) z = { r, m };
    }
  }
  return w ? { san: w.m.san, art: 'schlägt' } : z ? { san: z.m.san, art: 'greift' } : null;
}
// Fast count on a string of 64 characters, White in capital letters. netto() checks pins afterwards
const brett = (f) =>
  f
    .split(' ')[0]
    .replace(/\//g, '')
    .replace(/\d/g, (n) => '.'.repeat(n))
    .split('');
const LI = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const SP = [
  [1, 2],
  [2, 1],
  [-1, 2],
  [-2, 1],
  [1, -2],
  [2, -1],
  [-1, -2],
  [-2, -1],
];
// Cheapest attacker of side ws on the square to, or -1
function billig(B, to, ws) {
  const x = to % 8;
  const y = to >> 3;
  const F = (a, b) => (a >= 0 && a < 8 && b >= 0 && b < 8 ? B[a + 8 * b] : '');
  const my = (q) => (ws ? q.toUpperCase() : q);
  let r = -1;
  let w = 100;
  const n = (i, g) => {
    if (g < w) {
      w = g;
      r = i;
    }
  };
  for (const d of [-1, 1]) if (F(x + d, y + (ws ? 1 : -1)) === my('p')) n(x + d + 8 * (y + (ws ? 1 : -1)), 1);
  for (const [a, b] of SP) if (F(x + a, y + b) === my('n')) n(x + a + 8 * (y + b), 3);
  LI.forEach(([a, b], i) => {
    for (let k = 1; k < 8; k++) {
      const q = F(x + a * k, y + b * k);
      if (!q) break;
      if (q === '.') continue;
      if (q === my('q')) n(x + a * k + 8 * (y + b * k), 9);
      else if (q === my(i < 4 ? 'r' : 'b')) n(x + a * k + 8 * (y + b * k), i < 4 ? 5 : 3);
      else if (k === 1 && q === my('k')) n(x + a + 8 * (y + b), 99);
      break;
    }
  });
  return r;
}
function abzaehlen(B, to, ws) {
  const i = billig(B, to, ws);
  if (i < 0) return 0;
  const C = B.slice();
  C[to] = C[i];
  C[i] = '.';
  if (/k/i.test(C[to]) && billig(C, to, !ws) >= 0) return 0;
  return Math.max(0, (VAL[B[to].toLowerCase()] || 0) - abzaehlen(C, to, !ws));
}
// What does White win at once with move m, minus what Black can capture after it? Exact, with all rules
function netto(m, ab) {
  const h = new Chess(m.after);
  if (h.isCheckmate()) return 99;
  const g = (VAL[m.captured] || 0) + (m.promotion ? 8 : 0);
  let s = 0;
  for (const n of h.moves({ verbose: true })) {
    if ((!n.captured && !n.promotion) || (n.promotion && n.promotion !== 'q')) continue;
    const k = new Chess(n.after);
    if (k.isCheckmate()) return -99;
    s = Math.max(s, (VAL[n.captured] || 0) + (n.promotion ? 8 : 0) - see(k, n.to));
    if (g - s < ab) break;
  }
  return g - s;
}
// White moves after which the calculation gives at least ab. One of them is counted exactly, otherwise the list stays empty
const rettung = (c, ab) => {
  const L = c.moves({ verbose: true }).filter((m) => {
    if (m.promotion && m.promotion !== 'q') return false;
    if (m.san.endsWith('+')) return true;
    const B = brett(m.after);
    const g = (VAL[m.captured] || 0) + (m.promotion ? 8 : 0);
    return B.every((q, i) => q === '.' || q >= 'a' || q === 'K' || g - abzaehlen(B, i, false) >= ab);
  });
  return L.some((m) => netto(m, ab) >= ab) ? L.map((m) => m.from + m.to + (m.promotion || '')) : [];
};
// Last point of the shown line where White could still lose less than v: {i: ply, fen, z: saving moves}, or null.
// The engine must decide whether these moves are really better
export function halt(fen, pv, taken, bis, v) {
  const c = new Chess(fen);
  let bal = -taken;
  let r = null;
  for (const [i, u] of pv.slice(0, bis).entries()) {
    if (i % 2) {
      const z = rettung(c, bal - v + 1);
      if (z.length) r = { i, fen: c.fen(), z };
    }
    let m;
    try {
      m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    } catch {
      break;
    }
    bal += (i % 2 ? -1 : 1) * ((VAL[m.captured] || 0) + (m.promotion ? VAL[m.promotion] - 1 : 0));
  }
  return r;
}
// What is White missing after this move? [permanent, at the first quiet point], in pawns
export function kostet(c, san, line) {
  if (!line) return [0, 0];
  const g = new Chess(c.fen());
  const cap = g.move(san).captured;
  const f = g.fen();
  const pv = [];
  for (const s of line.split(' ')) {
    try {
      const m = g.move(s);
      pv.push(m.from + m.to + (m.promotion || ''));
    } catch {
      break;
    }
  }
  const q = run(f, pv, VAL[cap] || 0);
  return Math.abs(q.v) > 90 || q.n > 8 ? [0, 0] : [Math.max(0, q.v), Math.max(0, q.first?.i === 1 ? q.v1 : q.v)];
}
const ohneRochade = (c, m) => {
  const D = c.getCastlingRights('w');
  return (
    m.piece === 'k' &&
    !m.san.startsWith('O') &&
    (D.k || D.q) &&
    !c.isCheck() &&
    !m.captured &&
    c.moveNumber() <= 15 &&
    all(c).some((q) => q.type === 'q' && q.color === 'b')
  );
};
// One scale for all views. l: loss in centipawns, b: result of kostet
export function urteil(c, san, l, b, best, line = '') {
  const g = new Chess(c.fen());
  const m = g.move(san);
  const z = line.split(' ')[0];
  if (rueck(c, san, best)) return 'schlecht';
  if (ohneRochade(c, m)) return 'schlecht';
  // The center pawn that just moved is captured: it was offered, not overlooked
  if (
    l <= 90 &&
    b[1] === 1 &&
    m.piece === 'p' &&
    'cde'.includes(m.to[0]) &&
    m.to[1] === '4' &&
    z.replace(/[+#]/g, '').endsWith(`x${m.to}`)
  )
    return 'opfer';
  if (l > 30 && (b[0] >= 1 || (b[1] >= 1 && !wieder(g, z)))) return 'schlecht';
  return l <= 12 && plus(c, san) && !minus(c, san, { l }) && !/^[ah]/.test(san)
    ? 'zählt'
    : l <= 30
      ? 'auch'
      : l <= 70
        ? 'spielbar'
        : 'schlecht';
}
// How serious is a bad move? The same for "Replies" and sparring. e: evaluation after the move for White, in centipawns
export function stufe(c, san, l, b, best, e = -999) {
  if (l > 150 || (l > 90 && b[0] >= 3)) return 'grob';
  const m = new Chess(c.fen()).move(san);
  // An equal position without any loss is no mistake, even when another move gives more
  if (e >= -35 && b[0] < 1 && b[1] < 1 && !rueck(c, san, best)) return 'ungenau';
  return l > 110 || b[0] >= 1 || b[1] >= 1 || ohneRochade(c, m) || rueck(c, san, best) ? 'fehler' : 'ungenau';
}
/** Winning chances of White from 0 to 1. The same curve that Lichess uses. */
export const chance = (cp) => 1 / (1 + Math.exp(-0.00368 * cp));
/**
 * The label of a move must fit the game: from +1.2 to +0.8 or from -4.7 to -5.0 almost nothing changes, so that is no mistake,
 * even when the calculation finds a pawn that is missing for a moment.
 */
export function passend(s, vor, nach) {
  if (vor > 9000 || nach < -9000) return s;
  const weg = chance(vor) - chance(nach);
  if (weg < 0.02 && ['ungenau', 'fehler', 'grob'].includes(s)) return 'spiel';
  if (weg < 0.05 && ['fehler', 'grob'].includes(s)) return 'ungenau';
  return s;
}
// Moves without a loss that still do nothing for the setup: playable at best
export const lau = (c, san, l) =>
  !(/^[ah]3/.test(san) && plus(c, san)) && LAU.has(keyed(() => minus(c, san, { l }))[1]);
// Can White recapture with equal value at once after the capture z?
function wieder(g, z) {
  const n = new Chess(g.fen());
  let a;
  try {
    a = n.move(z);
  } catch {
    return false;
  }
  if (!a.captured) return false;
  const w = schlag(n, a.to);
  if (!w) return false;
  const h = new Chess(n.fen());
  h.move(w.san);
  return VAL[w.captured] - see(h, a.to) >= VAL[a.captured] && danach(h, a.to)?.art !== 'schlägt';
}
export function opfer(c, san, line) {
  const g = new Chess(c.fen());
  const m = g.move(san);
  const z = line.split(' ')[0];
  if (
    m.san === 'c4' &&
    ['e2', 'e3'].some((q) => c.get(q)?.type === 'p') &&
    c.get('f1')?.type === 'b' &&
    z.startsWith('d')
  )
    return `${tr('explain.offers_a_pawn_black_can_take_it', stark(z))}`;
  return `${tr('explain.sacrifices_a_pawn_black_takes_it_with', stark(z))}`;
}
export const seq = (fen, sans) => {
  const c = new Chess(fen);
  return sans
    .map((s, i) => {
      const dots = c.turn() === 'b' && !i ? '…\u2060' : '';
      c.move(s);
      return dots + de(s);
    })
    .join(' ');
};
// Pieces of color col that could be captured with profit right now
export function loose(c, col) {
  const op = col === 'w' ? 'b' : 'w';
  const val = (t) => VAL[t] || 99;
  return all(c)
    .filter((q) => q.color === col && q.type !== 'k')
    .map((q) => {
      const a = c.attackers(q.square, op);
      if (!a.length) return null;
      const d = c.attackers(q.square, col).length;
      const m = Math.min(...a.map((s) => val(c.get(s).type)));
      if (m === 99 && d) return null; // only the king attacks, and the piece is protected
      return !d || m < VAL[q.type] ? { ...q, a, d, g: d ? VAL[q.type] - m : VAL[q.type] } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.g - a.g);
}
// What does this move do? As a part of a sentence: "attacks your rook on a1". my: pronouns for the victims
const CHECK = () => tr('explain.gives_check');
export function effekt(fen, san, my = DEIN) {
  const c = new Chess(fen);
  const v0 = new Chess(fen);
  const me = c.turn();
  const op = me === 'w' ? 'b' : 'w';
  let m;
  try {
    m = c.move(san);
  } catch {
    return '';
  }
  const B2 = all(c);
  const wer = (q) => `${tr('coach.on', my[q.type], q.square)}`;
  const L = [];
  let pin = false;
  if (m.captured) L.push(`${tr('explain.takes_on', my[m.captured], m.isEnPassant?.() ? m.to[0] + m.from[1] : m.to)}`);
  const hit = B2.filter(
    (q) =>
      q.color === op &&
      q.type !== 'k' &&
      c.attackers(q.square, me).includes(m.to) &&
      (VAL[q.type] > VAL[m.piece] || !c.attackers(q.square, op).length),
  )
    .sort((a, b) => VAL[b.type] - VAL[a.type])
    .slice(0, 2);
  if (c.isCheck()) L.push(CHECK());
  if (hit.length) L.push(`${tr('explain.attacks', liste(hit.map(wer)))}`);
  // Discovered attack: another piece attacks now, because this one has opened the line
  const auf = B2.filter(
    (q) =>
      q.color === op &&
      q.type !== 'k' &&
      !hit.includes(q) &&
      v0.get(q.square)?.color === op &&
      c
        .attackers(q.square, me)
        .some(
          (s) =>
            s !== m.to &&
            !v0.attackers(q.square, me).includes(s) &&
            (VAL[q.type] > (VAL[c.get(s).type] || 99) || !c.attackers(q.square, op).length),
        ),
  ).sort((a, b) => VAL[b.type] - VAL[a.type])[0];
  if (auf) L.push(`${tr('explain.opens_the_attack_on', wer(auf))}`);
  if (!hit.length && 'brq'.includes(m.piece)) {
    // Pin: when the attacked piece moves away, something more valuable is behind it
    for (const q of B2.filter(
      (q) => q.color === op && !'kp'.includes(q.type) && c.attackers(q.square, me).includes(m.to),
    )) {
      const z = [...q.square].map((x) => x.charCodeAt(0));
      const y = [...m.to].map((x) => x.charCodeAt(0));
      const d = [0, 1].map((i) => Math.sign(z[i] - y[i]));
      let p = z;
      for (;;) {
        p = [p[0] + d[0], p[1] + d[1]];
        const f = String.fromCharCode(...p);
        if (!/^[a-h][1-8]$/.test(f)) break;
        const h = c.get(f);
        if (!h) continue;
        if (h.color === op && (h.type === 'k' || VAL[h.type] > VAL[q.type])) {
          L.push(`${tr('explain.pins_to', wer(q), (my === DEIN ? DEIN : AKK)[h.type])}`);
          pin = true;
        }
        break;
      }
      if (pin) break;
    }
  }
  return liste(L);
}
const lage = (cp, c, vor = 0) =>
  vor < -3 && cp > 300
    ? tr('explain.black_was_already_winning_now_it_gets')
    : vor < -1.2 && cp > 120 && cp <= 300
      ? tr('explain.black_is_still_clearly_better')
      : cp > 300
        ? tr('explain.after_that_black_is_winning')
        : cp > 120
          ? tr('explain.after_that_black_is_clearly_better')
          : cp > 45
            ? tr('explain.after_that_black_is_slightly_better')
            : cp > -45
              ? all(c).length < 8
                ? tr('explain.this_is_only_a_draw_now')
                : tr('explain.your_advantage_is_gone')
              : tr('explain.you_are_still_doing_well_but_you');
const bilanz = (c) => all(c).reduce((s, q) => s + (q.color === 'w' ? 1 : -1) * VAL[q.type], 0);
const letzter = (c) => c.history?.({ verbose: true }).at(-1);
// Has Black just captured, and is the best move to recapture?
export function rueck(c, san, best) {
  const v = letzter(c);
  if (!v?.captured || v.color !== 'b' || !best) return '';
  let m;
  let b;
  try {
    m = new Chess(c.fen()).move(san);
    b = new Chess(c.fen()).move(best);
  } catch {
    return '';
  }
  if (b.to !== v.to || !b.captured || m.to === v.to) return '';
  const d = -bilanz(c);
  if (m.san.includes('+') && d >= 1)
    return `${tr('explain.black_has_just_taken_on_recapture_right', DEIN[v.captured], v.to)}`;
  if (d >= 1 && VAL[b.captured] < VAL[v.captured])
    return `${tr('explain.black_has_just_taken_on_recapture_first', DEIN[v.captured], v.to, worth(VAL[b.captured]))}`;
  return `${tr('explain.black_has_just_taken_on', DEIN[v.captured], v.to, d >= 1 ? `${tr('explain.recapture_first_otherwise', d > VAL[v.captured] ? tr('explain.you_fall_even_further_behind') : `${tr('explain.you_are_down', missing(d))}`)}` : tr('explain.and_you_can_recapture_that_matters_more'))}`;
}
// What can White win at once, on any square except ohne? Mate counts as 99.
function konter(c, ohne) {
  let r = 0;
  for (const m of c.moves({ verbose: true })) {
    if (m.san.endsWith('#')) return 99;
    if (m.to === ohne || (!m.captured && !m.promotion) || (m.promotion && m.promotion !== 'q')) continue;
    r = Math.max(r, (VAL[m.captured] || 0) + (m.promotion ? 8 : 0) - see(new Chess(m.after), m.to));
  }
  return r;
}
// Which piece does White simply lose after this move? Only when White has no answer that wins as much, for example mate
function haengt(n) {
  let r = null;
  for (const m of n.moves({ verbose: true })) {
    if (!m.captured || (m.promotion && m.promotion !== 'q')) continue;
    const d = n.attackers(m.to, 'w').length;
    const g = VAL[m.captured] - (d ? VAL[m.piece] || 0 : 0);
    if (m.piece === 'k' && d) continue;
    if (g > (r?.g || 0) && konter(new Chess(m.after), m.to) < g) r = { g, m };
  }
  return r;
}
const heim = (c) =>
  [
    ['n', 'b1'],
    ['n', 'g1'],
    ['b', 'c1'],
    ['b', 'f1'],
  ].filter(([t, s]) => {
    const q = c.get(s);
    return q && q.type === t && q.color === 'w';
  });
const netz = (c, s, col) => {
  let n = 0;
  for (const f of 'abcdefgh')
    for (let r = 1; r < 9; r++) if (c.attackers(f + r, col).includes(s) && c.get(f + r)?.color !== col) n++;
  return n;
};
// Facts around a white move that plus and minus both need
function um(c, san) {
  const f = c.fen();
  const g = new Chess(f);
  let m;
  try {
    m = g.move(san);
  } catch {
    return null;
  }
  const W = (s, t, x = c) => {
    const q = x.get(s);
    return q?.color === 'w' && q.type === t;
  };
  const B = (s, t, x = c) => {
    const q = x.get(s);
    return q?.color === 'b' && q.type === t;
  };
  const zg = c.moveNumber();
  const home = heim(c);
  const last = letzter(c);
  const D = c.getCastlingRights('w');
  const h = haengt(g);
  const frei = h && h.m.to === m.to && h.g > (m.captured ? VAL[m.captured] : 0) ? h : null;
  return {
    f,
    g,
    m,
    W,
    B,
    zg,
    home,
    last,
    D,
    frei,
    frueh: zg <= 12 && home.length > 0,
    x: plain(san),
    LB: ['f4', 'g3', 'h2'].find((s) => W(s, 'b')),
    her: (t) => c.attackers(t, 'b').map((s) => c.get(s).type),
  };
}
// Advantage of a white move, or '' when nothing is certain
export function plus(c, san) {
  const u = um(c, san);
  if (!u) return '';
  const { f, g, m, W, B, last, D, x, LB, her } = u;
  const to = m.to;
  const t = m.piece;
  if (g.isCheckmate()) return tr('explain.that_is_mate');
  if (m.captured && last?.captured && last.to === to)
    return `${tr('explain.you_recapture_on_and_win_back', to, VAL[m.captured] >= 3 ? tr('explain.the_piece') : tr('explain.the_pawn'))}`;
  if (x === 'O-O') return tr('explain.your_king_gets_to_safety_and_the');
  if (x === 'O-O-O') return tr('explain.the_rook_is_on_the_d_file');
  const E = effekt(f, san, AKK);
  if (c.isCheck() && !E)
    return t === 'k' ? tr('explain.the_king_steps_out_of_check') : `${tr('explain.the_move_blocks_the_check')}`;
  if (E && E !== CHECK())
    return (
      `${tr('explain.the_move', E)}` +
      (x === 'c4' && B('d5', 'p') && W('d1', 'q') ? ` ${tr('explain.your_queen_also_gets_the_b3_square')}` : '')
    );
  const vor = loose(c, 'w');
  const nach = new Set(loose(g, 'w').map((q) => q.square));
  const r = vor.find((q) => q.square !== m.from && !nach.has(q.square) && g.get(q.square)?.color === 'w');
  if (vor.some((q) => q.square === m.from) && !nach.has(to) && t !== 'p')
    return `${tr('explain.steps_away_from_the_attack', Der(t))}`;
  if (r) return `${tr('explain.the_move_protects_on', DEIN[r.type], r.square)}`;
  const tausch = all(g).find(
    (q) =>
      q.color === 'b' &&
      VAL[q.type] === VAL[t] &&
      'nbrq'.includes(t) &&
      g.attackers(q.square, 'w').includes(to) &&
      !c.attackers(q.square, 'w').includes(m.from),
  );
  if (t === 'n' && to === 'e5' && W('d4', 'p')) return tr('explain.the_knight_occupies_the_outpost_on_e5');
  if (tausch) return `${tr('explain.you_challenge_on_to_a_trade', DAT[tausch.type], tausch.square)}`;
  if (t === 'b' && her(m.from).some((z) => 'nb'.includes(z)) && m.from !== 'f1' && m.from !== 'c1')
    return `${tr('explain.the_bishop_avoids_the_trade', to === 'g3' && W('h2', 'p') ? tr('explain.if_black_trades_on_g3_you_open') : '')}`;
  const e4 = (W('e3', 'p', g) || W('e2', 'p', g)) && !g.get('e4');
  const weg = W('g1', 'n') || W('f1', 'b');
  const rf =
    D.k && !W('g1', 'n', g) && !W('f1', 'b', g) && weg
      ? ` ${tr('explain.and_clears_the_way_for_kingside_castling')}`
      : '';
  if (t === 'n') {
    if (m.from === 'g1' && to === 'f3')
      return `${tr('explain.the_knight_develops_it_eyes_e5', W('d4', 'p') ? `${tr('explain.protects_d4_and')} ` : '')}`;
    if (m.from === 'b1' && to === 'd2')
      return `${tr('explain.the_knight_develops', W('c2', 'p') ? tr('explain.keeps_the_way_clear_for_your_c') : '', e4 ? ` ${tr('explain.and_helps_with_the_e4_push_later')}` : '')}`;
    if (m.from === 'b1' && to === 'c3') return tr('explain.the_knight_develops_and_eyes_d5_and');
    if ('bg'.includes(m.from[0]) && m.from[1] === '1') return `${tr('explain.the_knight_develops_2', rf)}`;
  }
  if (t === 'b' && (m.from === 'f1' || m.from === 'c1')) {
    if (to === 'd3')
      return `${tr('explain.the_bishop_develops', B('h7', 'p') && g.attackers('h7', 'w').includes('d3') ? tr('explain.eyes_h7') : '', e4 ? ` ${tr('explain.and_helps_with_the_e4_push')}` : '')}`;
    if (to === 'e2')
      return B('g4', 'b') && W('f3', 'n')
        ? tr('explain.the_bishop_protects_the_knight_on_f3')
        : `${tr('explain.the_bishop_develops_2', rf)}`;
    if (to === 'c4') return tr('explain.the_bishop_develops_and_eyes_d5');
    return `${tr('explain.the_bishop_develops_2', rf)}`;
  }
  if (t === 'q') {
    if (to === 'd2' && !g.get('c1') && !g.get('b1') && D.q) return tr('explain.the_queen_clears_the_way_for_queenside');
    if (e4 && g.attackers('e4', 'w').includes(to)) return tr('explain.the_queen_helps_with_the_e4_push');
    if (to === 'e2' && e4) return tr('explain.the_queen_helps_with_the_e4_push');
  }
  if (t === 'r') {
    const fl = to[0];
    const P = all(g).filter((q) => q.type === 'p' && q.square[0] === fl);
    if (m.from[0] !== fl) {
      if (!P.length) return `${tr('explain.the_rook_gets_to_the_open_file', fl)}`;
      if (!P.some((q) => q.color === 'w')) return `${tr('explain.the_rook_gets_to_the_half_open', fl)}`;
      if (fl === 'e' && e4) return tr('explain.the_rook_supports_the_e4_push');
    }
  }
  if (t === 'p') {
    const an = [-1, 1].map((d) => String.fromCharCode(to.charCodeAt(0) + d) + (+to[1] + 1)).find((s) => B(s, 'p', g));
    if (x === 'h3') {
      const l = her('g4');
      const k = l.includes('b')
        ? tr('explain.bg4_is_no_longer_possible')
        : l.includes('n')
          ? tr('explain.ng4_is_no_longer_possible')
          : '';
      return LB
        ? `${tr('explain.your_bishop_gets_the_h2_square', k ? `${tr('explain.and', k)}` : '')}`
        : k
          ? l.includes('b')
            ? tr('explain.after_this_bg4_is_no_longer_possible')
            : tr('explain.after_this_ng4_is_no_longer_possible')
          : '';
    }
    if (x === 'a3')
      return her('b4').some((z) => 'nbq'.includes(z)) ? tr('explain.the_move_takes_the_b4_square_away') : '';
    if (an)
      return `${tr('explain.the_pawn_attacks_the_pawn_on', an, x === 'c4' && W('d1', 'q') ? ` ${tr('explain.your_queen_also_gets_the_b3_square')}` : '')}`;
    if (x === 'c3' && W('d4', 'p'))
      return `${tr('explain.the_pawn_supports_d4', W('f1', 'b') || W('d3', 'b') ? ` ${tr('explain.a_bishop_on_d3_can_drop_back')}` : '')}`;
    if (x === 'c4')
      return g.attackers('d5', 'b').length
        ? tr('explain.the_pawn_gains_space_and_slows_down')
        : tr('explain.the_pawn_gains_space_on_the_queenside');
    if (x === 'e4') return tr('explain.the_pawn_gains_space_in_the_center');
    if (x === 'e3')
      return `${tr('explain.the_pawn_opens', W('d4', 'p') ? `${tr('explain.supports_d4_and')} ` : '', W('f1', 'b') ? tr('explain.the_way_for_the_bishop_on_f1') : tr('explain.lines_for_your_pieces'))}`;
    if (x === 'f4' && W('e5', 'n')) return tr('explain.the_pawn_supports_your_knight_on_e5');
    if ((x === 'a4' && B('b7', 'p')) || (x === 'a4' && B('b6', 'p') && !c.get('b5')))
      return tr('explain.the_pawn_gains_space_and_slows_down_2');
    if (x === 'g3' && W('f1', 'b')) return tr('explain.the_pawn_makes_room_for_the_bishop');
    if (x === 'b4') return tr('explain.the_pawn_gains_space_on_the_queenside');
    if ((x === 'h4' || x === 'g4') && !W('g1', 'k') && !W('h1', 'k'))
      return tr('explain.the_pawn_gains_space_on_the_kingside');
  }
  if (('nbrq'.includes(t) && m.from[1] !== '1') || t === 'r') {
    const a = netz(c, m.from, 'w');
    const b = netz(g, to, 'w');
    if (b >= a + 3) return `${tr('explain.from_reaches_more_squares_instead_of', to, der(t), b, a)}`;
  }
  return '';
}
// Drawback of a white move, or ''. hart: only reasons that also explain a real mistake
// l: loss in centipawns, erst: Black's strongest reply
export function minus(c, san, { hart = false, l = 999, erst = '', ruhig = false } = {}) {
  const u = um(c, san);
  if (!u) return '';
  const { g, m, W, B, zg, home, D, frei, frueh, x, LB } = u;
  const to = m.to;
  const t = m.piece;
  if (g.isCheckmate()) return '';
  if (
    frei &&
    (l > 60 || t !== 'p') &&
    !(hart && t === 'p' && erst && frei.m.san !== erst && !erst.replace(/[+#]/g, '').endsWith(`x${to}`))
  ) {
    const z = erst && g.moves({ verbose: true }).find((q) => q.san === erst);
    const s = stark(z?.to === to ? erst : frei.m.san);
    const d = g.attackers(to, 'w').length;
    return t === 'p'
      ? `${tr('explain.black_simply_takes_the_pawn_on_with', to, s)}`
      : d
        ? `${tr('explain.with_black_takes_you_do_recapture_but', s, DEIN[t])}`
        : `${tr('explain.with_black_takes_and_you_cannot_recapture', s, DEIN[t])}`;
  }
  if (ruhig && frei && t === 'p' && l > 30 && erst && !erst.replace(/[+#]/g, '').endsWith(`x${to}`))
    return `${tr('explain.black_can_take_the_pawn_on_with', to, stark(frei.m.san))}`;
  if (t === 'k' && !m.san.startsWith('O') && (D.k || D.q))
    return `${tr('explain.your_king_may_no_longer_castle', c.isCheck() ? '' : to === 'e2' && (W('f1', 'b') || W('d1', 'q')) ? ` ${tr('explain.and_is_in_the_way_of_your')}` : ` ${tr('explain.and_stays_in_the_center')}`)}`;
  if (t === 'r' && m.from === 'h1' && D.k) return tr('explain.after_this_you_can_no_longer_castle');
  if (x === 'O-O-O') return hart ? '' : tr('explain.your_king_is_more_exposed_there_than');
  if (t === 'n' && to === 'e2' && W('f1', 'b')) return tr('explain.on_e2_the_knight_blocks_the_bishop');
  if (t === 'q' && to === 'e2' && W('f1', 'b')) return tr('explain.on_e2_the_queen_blocks_the_bishop');
  if (x === 'f4' && W('c1', 'b')) return tr('explain.then_your_pawn_is_on_f4_in');
  if (x === 'f3' && W('g1', 'n')) return tr('explain.the_pawn_takes_the_f3_square_away');
  if (hart) return '';
  const spaet = home.length
    ? `${tr('explain.although_on_the_starting_square', home.length === 1 ? tr('explain.another_piece') : tr('explain.other_pieces'), home.length === 1 ? tr('explain.is_still') : tr('explain.are_still'))}`
    : '';
  if (t === 'n' && 'ah'.includes(to[0])) return tr('explain.on_the_rim_the_knight_reaches_fewer');
  if ('nb'.includes(t) && to[1] === '1') return `${tr('explain.goes_back_to_the_first_rank', Der(t))}`;
  if (t === 'q' && to[1] === '1' && m.from[1] === '1') {
    const a = netz(c, m.from, 'w');
    const b = netz(g, to, 'w');
    if (b < a) return `${tr('explain.on_the_queen_reaches_fewer_squares_instead', to, b, a)}`;
  }
  if (t === 'q' && to === 'd3' && W('f1', 'b')) return tr('explain.the_d3_square_really_belongs_to_the');
  if (t === 'q' && to === 'd2' && W('b1', 'n')) return tr('explain.the_queen_takes_the_d2_square_away');
  if (t === 'q' && frueh && +to[1] > 2 && home.length > 1) return tr('explain.the_queen_comes_out_early_black_can');
  if (t === 'q' && frueh && home.length > 1) return tr('explain.the_queen_has_no_job_here_yet');
  if ('nb'.includes(t) && m.from[1] !== '1' && zg <= 12 && !m.captured && !c.attackers(m.from, 'b').length)
    return `${tr('explain.moves_again_that_costs_time', Der(t), spaet)}`;
  if (t === 'n' && to === 'c3' && W('c2', 'p')) return tr('explain.on_c3_the_knight_blocks_your_c');
  if (t === 'b' && to === 'd3' && (B('f5', 'p') || B('g6', 'p'))) return tr('explain.but_a_black_pawn_is_in_the');
  if (t === 'b' && to === 'b5' && B('a7', 'p') && !c.get('a6')) return tr('explain.with_a6_black_can_chase_the_bishop');
  if (t === 'r' && frueh) return tr('explain.the_rook_moves_before_knights_and_bishops');
  if (t === 'p') {
    const roch = W('g1', 'k') || W('h1', 'k');
    if (x === 'g3' && W('f4', 'b')) return tr('explain.this_takes_the_retreat_square_g3_away');
    if (x === 'f4' && LB && LB !== 'f4') return `${tr('explain.the_pawn_blocks_the_diagonal_of_your', LB)}`;
    if (x === 'd5' && m.from === 'd4') return tr('explain.your_pawn_leaves_d4_and_no_longer');
    if (m.captured && m.from === 'd4' && to[0] === 'c') return tr('explain.but_your_pawn_leaves_the_center_for');
    if ((x === 'b3' || x === 'b4') && !W('d2', 'p')) return tr('explain.the_c3_square_loses_its_pawn_protection');
    if (roch && ['f3', 'f4', 'g3', 'g4', 'h4'].includes(x)) return tr('explain.the_move_loosens_the_pawns_in_front');
    if (x === 'g4' || x === 'h4') return tr('explain.after_that_your_king_should_not_castle');
    if (x === 'c3' && B('d5', 'p') && zg <= 8) return tr('explain.you_give_up_the_c4_pawn_break');
    if ('ah'.includes(to[0]) && frueh) return tr('explain.the_rook_pawn_does_not_help_your');
  }
  return '';
}
const ART = NOM;
// Black captures the piece that has just captured: this is a trade, not a loss
const getauscht = (m, s) => {
  const a = VAL[m.piece];
  const b = VAL[m.captured];
  return `${tr('explain.black_recaptures_with', stark(s), m.piece === m.captured ? `${tr('explain.that_trades_off', PL[m.piece])}` : a === b ? `${tr('explain.you_have_traded_for', ART[m.piece], ART[m.captured])}` : `${tr('explain.you_only_get_for', EIN[m.captured], DEIN[m.piece])}`)}`;
};
// Can White answer the capture a? b, d: next moves of the calculation, nz: Black's best reply to the recapture
function zurueck(g, a, b, d, nz, R) {
  const n = new Chess(g.fen());
  n.move(a.san);
  const w = schlag(n, a.to);
  const v = VAL[a.captured];
  const W = (x) => `<strong>${de(x)}</strong>`;
  if (!w) return { t: tr('explain.you_cannot_recapture') };
  if (b?.captured && b.to === a.to) {
    const y = d && effekt(d.f, d.san);
    const nur = VAL[b.captured] < v;
    return {
      t: `${tr('explain.you_recapture_with', W(b.san), nur ? `${tr('explain.but_you_only_get_for_it', worth(VAL[b.captured]))}` : y ? `${tr('explain.but_then_comes_which', stark(d.san), y, R ? weiter(d, R) : '')}` : '.')}`,
      voll: !nur && !d?.captured,
    };
  }
  const h = new Chess(n.fen());
  h.move(w.san);
  const s = VAL[w.captured] - see(h, a.to);
  if (s >= v) {
    let x = danach(h, a.to);
    if (nz && x?.art !== 'schlägt') {
      const k = new Chess(h.fen()).move(nz);
      x = { san: nz, art: k.captured ? 'schlägt' : x?.san === nz ? 'greift' : 'gut' };
    }
    const e = x && effekt(h.fen(), x.san);
    const R = DEIN[w.piece];
    return {
      t: `${tr('explain.you_can_recapture_with', W(w.san), !x ? '' : x.art === 'greift' ? `${tr('explain.but_then_attacks_and_black_gains_time', stark(x.san), R)}` : e ? `${tr('explain.but_then_comes_which_2', stark(x.san), e)}` : `${tr('explain.but_then_black_has_the_strong_reply', stark(x.san))}`, b ? ` ${tr('explain.the_engine_prefers_then', W(b.san))}` : '')}`,
      voll: x?.art !== 'schlägt',
    };
  }
  if (s > 0) return { t: `${tr('explain.if_you_recapture_with_you_only_get', W(w.san), worth(s))}` };
  if (s === 0) return { t: `${tr('explain.if_you_recapture_with_black_takes_on', W(w.san), a.to)}` };
  return {
    t: `${tr('explain.if_you_recapture_with_you_lose', W(w.san), VAL[w.piece] <= v ? tr('explain.even_more') : DEIN[w.piece])}`,
  };
}
// Is the piece on to safe at the end of the line?
const sicher = (d, L, to) => {
  const g = new Chess(d.f);
  for (const m of [d, ...L]) g.move(m.san);
  return !see(g, to);
};
// After the second capture d: how does White win the material back? b: deficit after d, L: further moves
function weiter(d, { b, L }) {
  if (!d.captured || !L.length) return '';
  const W = (x) => `<strong>${de(x)}</strong>`;
  const f = L[0];
  if (f.captured && f.to === d.to && !(L[1]?.captured && L[1].to === d.to))
    return ` ${tr('explain.there_too_you_recapture_with', W(f.san))}`;
  for (const [i, m] of L.entries()) {
    b += (i % 2 ? 1 : -1) * (VAL[m.captured] || 0);
    if (i % 2 === 0 && m.captured && b <= 0 && (L[i + 1] ? !L[i + 1].captured : sicher(d, L, m.to)))
      return ` ${tr(
        'explain.then_follows_and_the_material_is_even',
        W(
          L.slice(0, i + 1)
            .map((z) => z.san)
            .join(' '),
        ),
      )}`;
  }
  return '';
}
const folgen = (g, line, n = 3) => {
  const h = new Chess(g.fen());
  const L = [];
  for (const s of line.split(' ').slice(0, n)) {
    const f = h.fen();
    try {
      L.push({ ...h.move(s), f });
    } catch {
      break;
    }
  }
  return L;
};
// What does Black reply? Only when the move does something concrete
// Threat after Black's move a as a sentence, or ''. e: what a itself already does
function dannDroht(a, droht, e) {
  const g = new Chess(a.f);
  g.move(a.san);
  if (g.isCheck()) return '';
  const x = dreh(g);
  if (!x) return '';
  if (droht) {
    let z = null;
    try {
      z = new Chess(x.fen()).move(droht);
    } catch {}
    const E = z && effekt(x.fen(), droht);
    if (E && E !== CHECK() && !(z.captured && e.includes(z.to)))
      return ` ${tr('explain.next_black_threatens_which', stark(droht), E)}`;
  }
  // The same pawn moves on and attacks two pieces
  if (a.piece === 'p')
    for (const m of x.moves({ verbose: true }))
      if (m.from === a.to && !m.captured) {
        const h = new Chess(x.fen());
        h.move(m.san);
        const T = all(h).filter(
          (q) => q.color === 'w' && q.type !== 'p' && q.type !== 'k' && h.attackers(q.square, 'b').includes(m.to),
        );
        if (T.length > 1 && !see(h, m.to))
          return ` ${tr('explain.next_black_threatens_which_attacks_at_the', stark(m.san), liste(T.map((q) => `${tr('coach.on', DEIN[q.type], q.square)}`)))}`;
      }
  return '';
}
export function antwort(c, san, line, droht, nz) {
  const z = line?.split(' ')[0];
  if (!z) return '';
  const g = new Chess(c.fen());
  let w;
  try {
    w = g.move(san);
  } catch {
    return '';
  }
  const e = effekt(g.fen(), z);
  const [a, b, d, ...R] = folgen(g, line, 10);
  if (!a) return '';
  if (a.captured && w.captured && a.to === w.to) return getauscht(w, z);
  if (a.captured) {
    const V = (x) => VAL[x?.captured] || 0;
    return `${tr('explain.blacks_best_reply_is_which', stark(z), e, zurueck(g, a, b, d, nz, { b: V(a) - V(w) - V(b) + V(d), L: R }).t)}`;
  }
  const dr = dannDroht(a, droht, e);
  if (e && e !== CHECK()) return `${tr('explain.blacks_best_reply_is_which_2', stark(z), e, dr)}`;
  if (dr) return `${tr('explain.blacks_best_reply_is', stark(z), dr)}`;
  return '';
}
export function grund(c, san, line, l, droht, nz) {
  const [b, kb] = keyed(() => minus(c, san, { l, erst: line?.split(' ')[0], ruhig: true }));
  const genommen = NIMMT.has(kb);
  const a = genommen ? '' : plus(c, san);
  const r = genommen ? '' : antwort(c, san, line, droht, nz);
  return (
    [
      a,
      a && kb === 'explain.on_the_rim_the_knight_reaches_fewer' && new Chess(c.fen()).move(san).piece === 'n'
        ? tr('explain.but_on_the_rim_it_reaches_fewer')
        : b,
      r,
    ]
      .filter(Boolean)
      .join(' ') || still(c, san, line)
  );
}
const still = (c, san, line) => {
  if (!line) return '';
  const g = new Chess(c.fen());
  g.move(san);
  const L = folgen(g, line);
  return L[0] ? ruhig(L[0], L[2]) : '';
};
// Describes a quiet reply by Black
function ruhig(a, d, droht) {
  const g = new Chess(a.f);
  const m = g.move(a.san);
  const h = new Chess(a.f);
  const t = m.piece;
  if (droht) {
    const n = dreh(g);
    const e = n ? effekt(n.fen(), droht) : '';
    if (e && e !== CHECK())
      return `${tr('explain.black_replies_next_black_threatens_which', stark(a.san), stark(droht), e)}`;
  }
  if (a.san.startsWith('O-O')) return tr('explain.black_calmly_brings_the_king_to_safety');
  if (loose(h, 'b').some((q) => q.square === a.from) && !loose(g, 'b').some((q) => q.square === a.to))
    return `${tr('explain.with_black_saves', stark(a.san), SEIN[t])}`;
  const an =
    t === 'p' &&
    [-1, 1]
      .map((i) => String.fromCharCode(a.to.charCodeAt(0) + i) + (+a.to[1] - 1))
      .find((s) => {
        const q = g.get(s);
        return q?.type === 'p' && q.color === 'w';
      });
  if (d) {
    const n = dreh(g);
    let e = '';
    if (n)
      try {
        e = effekt(n.fen(), d.san);
      } catch {}
    if (e && e !== CHECK())
      return `${tr('explain.black_replies_next_black_threatens_which', stark(a.san), stark(d.san), e)}`;
  }
  if (an) return `${tr('explain.with_black_attacks_your_pawn_on', stark(a.san), an)}`;
  const ta =
    t !== 'p' &&
    t !== 'k' &&
    all(g).find(
      (q) =>
        q.color === 'w' &&
        VAL[q.type] === VAL[t] &&
        g.attackers(q.square, 'b').includes(a.to) &&
        !new Chess(a.f).attackers(q.square, 'b').includes(a.from),
    );
  if (ta) return `${tr('explain.with_black_attacks_on_and_wants_to', stark(a.san), DEIN[ta.type], ta.square)}`;
  const eng = all(g)
    .filter((q) => q.color === 'w' && q.type !== 'k' && g.attackers(q.square, 'b').includes(a.to))
    .map((q) => ({ ...q, x: g.attackers(q.square, 'b').length, y: g.attackers(q.square, 'w').length }))
    .find((q) => q.x > q.y && q.y);
  if (eng)
    return `${tr('explain.with_black_attacks_on_attackers_against', stark(a.san), DEIN[eng.type], eng.square, zahl(Math.min(4, eng.x)), tr('defenders', Math.min(3, eng.y), zahl(Math.min(3, eng.y))))}`;
  if (t === 'n' && ['e4', 'd4', 'd5', 'e5'].includes(a.to) && g.attackers(a.to, 'b').length)
    return `${tr('explain.with_black_puts_a_knight_right_in', stark(a.san))}`;
  if ('nb'.includes(t) && a.from[1] === '8')
    return `${tr('explain.with_black_calmly_continues_to_develop', stark(a.san))}`;
  if (t === 'p' && 'de'.includes(a.to[0]) && '45'.includes(a.to[1]))
    return `${tr('explain.with_black_takes_the_center', stark(a.san))}`;
  return `${tr('explain.black_replies', stark(a.san))}`;
}
// What does the played move cost White? fen = position with Black to move. z: {c: position before, san, best}
export function punish(fen, r, taken = 0, z = {}) {
  if (!r?.pv?.length) return '';
  const wz = z.c && new Chess(z.c.fen()).move(z.san);
  const q = run(fen, r.pv, taken, wz?.captured || '');
  const g = new Chess(fen);
  const L = [];
  for (const u of r.pv.slice(0, 8)) {
    const f = g.fen();
    try {
      const m = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      L.push({ ...m, f });
    } catch {
      break;
    }
  }
  const [a, b, d, _e2] = L;
  if (!a) return '';
  if (r.cp > 9000)
    return a.san.endsWith('#')
      ? `${tr('explain.is_mate', stark(a.san))}`
      : `${tr('explain.after_black_will_mate_you', stark(a.san))}`;
  const R = z.c ? rueck(z.c, z.san, z.best) : '';
  if (R && (VAL[a.captured] || 0) < 5) return R;
  const n0 = new Chess(fen);
  const h = haengt(n0);
  const [M, kM] = !z.c
    ? ['', '']
    : keyed(() => minus(z.c, z.san, { hart: !(z.e * 100 + r.cp <= 110), erst: a.san, l: z.e * 100 + r.cp || 999 }));
  const w = wz;
  let vor = R;
  let kv = '';
  if (M) {
    vor = M;
    kv = kM;
  }
  // Name first what simply hangs, even when the engine finds something stronger
  else if (!R && h && h.g >= 3 && r.cp > 200 && h.g > (VAL[a.captured] || 0) && h.m.san !== a.san)
    [vor, kv] = keyed(() => `${tr('explain.with_black_can_take_on', stark(h.m.san), DEIN[h.m.captured], h.m.to)}`);
  const noch = !!vor && NIMMT.has(kv);
  const gleich = noch && vor.includes(stark(a.san));
  // One threat is enough: if the strongest move wins the same thing, explain only that move, otherwise only name it
  const eins =
    noch && !gleich && a.captured && q.v >= (h?.g || 0) && ((VAL[a.captured] || 0) >= (h?.g || 0) || d?.to === h?.m.to);
  if (eins) vor = '';
  let t;
  let rk = null;
  const e = effekt(a.f, a.san);
  if (gleich) t = '';
  else if (noch && !eins) t = z.sicher ? `${tr('explain.even_stronger_is', stark(a.san))}` : '';
  else if (a.captured && w?.captured && a.to === w.to && VAL[w.captured] >= VAL[w.piece]) t = getauscht(w, a.san);
  else if (a.captured) {
    rk = zurueck(n0, a, b, d, z.nz);
    t = `${stark(a.san)} ${e}. ${rk.t}`;
  } else if (e) t = `${stark(a.san)} ${e}.${dannDroht(a, z.droht, e)}`;
  else t = ruhig(a, d, z.droht);
  if (noch && !eins && !gleich && !z.sicher) return `${vor} ${lage(r.cp, new Chess(fen), z.e)}`;
  const F = new Chess(fen);
  const ende = all(F).length < 8;
  const [v, v1] = z.b || [q.v, q.first?.i === 1 ? q.v1 : q.v];
  const mat = v >= 1 && v < 90 && q.n <= 8 && !(rk?.voll && v < 2) && r.cp > -150 && r.cp >= v * 60 && q.v === v;
  // One pawn less: always say it, even when the calculation wins it back later
  const wiederda = (q.Q.at(-1)?.[1] ?? v) < 1;
  const bauer =
    !mat &&
    !ende &&
    q.n <= 8 &&
    !rk?.voll &&
    r.cp > -150 &&
    r.cp <= 300 &&
    (v === 1 && !wiederda
      ? tr('explain.in_the_end_you_are_a_pawn')
      : v1 === 1 || v === 1
        ? tr('explain.for_now_you_are_a_pawn_down')
        : '');
  // The example ends where the count was made. mehr: more material is lost after that
  const S = q.Q.filter((x) => x[0] >= q.n && x[0] <= 8);
  const gl = S.filter((x) => x[1] === v);
  const M2 = mat && q.Q.at(-1)?.[1] > v && S.find((x) => x[0] >= 4 && x[1] > v);
  const mehr = !!M2;
  // The count stops at the first quiet moment. When the evaluation is much worse than the count, say that more is lost
  // (Stockfish: about 1.5 for a pawn, 4 for two pawns, 6 for a piece against a pawn, 7 to 8 for a piece.)
  const leicht = q.T && q.T.n + q.T.b > 0;
  const ueblich = v === 1 ? (leicht ? 650 : 330) : v === 2 ? (leicht ? 760 : 550) : 600 + v * 110;
  const anfang = mat && r.cp > ueblich && z.e * 100 + r.cp > ueblich;
  const n = Math.min(
    L.length,
    anfang
      ? 8
      : mat || bauer
        ? (M2 || gl.find((x) => x[0] >= 4) || gl.at(-1) || [q.n])[0]
        : (S.find((x) => x[0] >= 4)?.[0] ?? Math.max(4, q.n)),
    8,
  );
  return `${vor ? `${vor} ` : ''}${t ? `${t} ` : ''}${anfang ? `${tr('explain.first_you_lose', wert(q))} ${lage(r.cp, F, z.e)}` : mat ? `${tr('explain.all_in_all_you_lose', wert(q), mehr ? tr('explain.and_later_even_more') : '')}` : bauer ? bauer + (r.cp > 120 ? ` ${lage(r.cp, F, z.e)}` : '') : r.cp < 45 && z.e > 90 ? tr('explain.you_miss_a_mate') : r.cp < 45 && z.e * 100 + r.cp >= 150 ? (r.cp < -45 ? tr('explain.you_are_still_doing_well_but_you_2') : `${tr('explain.you_pass_up_a_big_chance')} ${lage(r.cp, F, z.e)}`) : lage(r.cp, F, z.e)}${
    n > 2
      ? ` <span class="eg">${tr(
          'explain.for_example',
          seq(
            fen,
            L.slice(0, n).map((m) => m.san),
          ),
        )}</span>`
      : ''
  }`;
}
export function profit(fen, r) {
  if (!r?.pv?.length) return '';
  if (r.cp > 9000) return tr('explain.this_leads_to_mate');
  if (r.pv.length < 3) return '';
  const q = run(fen, r.pv);
  return q.v >= 1 && q.v < 90 && q.n <= 6 && r.cp >= q.v * 70
    ? `${tr('explain.this_wins', wert(q), seq(fen, q.sans.slice(0, q.n)))}`
    : '';
}
// Why the better move was better: only advantages, otherwise the continuation
// l: loss of the played move in centipawns. A big loss needs the moves that prove it
export function besser(c, san, r, l = 0) {
  const f = c.fen();
  const L = r?.pv?.length > 2 ? run(f, r.pv.slice(0, 5)).sans : [];
  const zwang = l >= 60 && L.slice(1, 4).some((x) => /[x+]/.test(x));
  const p = profit(f, r);
  if (!p && zwang)
    return [plus(c, san), tr('explain.it_could_continue_like_this', seq(f, L))].filter(Boolean).join(' ');
  return (
    p ||
    plus(c, san) ||
    (r?.pv?.length > 2 ? `${tr('explain.it_could_continue_like_this', seq(f, run(f, r.pv.slice(0, 4)).sans))}` : '')
  );
}
// How many moves of the calculation are necessary until the result is visible?
export function zeigen(c, san, line) {
  const g = new Chess(c.fen());
  const cap = g.move(san).captured;
  const f = g.fen();
  const pv = [];
  for (const s of line.split(' ').slice(0, 8)) {
    try {
      const m = g.move(s);
      pv.push(m.from + m.to + (m.promotion || ''));
    } catch {
      break;
    }
  }
  return line.split(' ').slice(0, Math.max(3, Math.min(run(f, pv, VAL[cap] || 0).n, 8)));
}
