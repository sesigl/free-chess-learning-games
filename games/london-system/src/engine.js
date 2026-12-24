/**
 * Stockfish 19 (GPLv3) in a worker, served from our own site. If it cannot start, a small built-in engine takes over.
 */
import { Chess } from 'chess.js';
import engineUrl from '../../../node_modules/stockfish/bin/stockfish-19-lite-single.js?url';
import wasmUrl from '../../../node_modules/stockfish/bin/stockfish-19-lite-single.wasm?url';

let w = null;
let ready = null;
let line = null;
let chain = Promise.resolve();
export let kind = '';
const wait = (ok, ms) =>
  new Promise((y, n) => {
    const t = setTimeout(() => {
      line = null;
      n(Error('zeit'));
    }, ms);
    line = (s) => {
      if (ok(s)) {
        clearTimeout(t);
        line = null;
        y();
      }
    };
  });
export function start() {
  return (ready ??= (async () => {
    try {
      // The engine reads the address of its WebAssembly file from the hash.
      w = new Worker(`${engineUrl}#${encodeURIComponent(new URL(wasmUrl, location.href).href)}`);
      const dead = new Promise(
        (_, n) =>
          (w.onerror = (e) => {
            e.preventDefault?.();
            n(Error('worker'));
          }),
      );
      dead.catch(() => {});
      w.onmessage = (e) => line?.(String(e.data));
      w.postMessage('uci');
      await Promise.race([wait((s) => s === 'uciok', 20000), dead]);
      return (kind = 'sf');
    } catch {
      w?.terminate();
      w = null;
      line = null;
    }
    return (kind = 'mini');
  })());
}
// Result: cp from the view of the side to move (mate = ±(10000−n)), best as 'e2e4', pv as a list
// nur: check only this move, for example 'e2e4'
export function analyse(fen, { depth = 14, skill = 20, ms = 500, nur = '' } = {}) {
  const job = async () => {
    await start();
    if (kind === 'sf') {
      let cp = 0;
      let pv = [];
      try {
        w.postMessage(`setoption name Skill Level value ${skill}`);
        w.postMessage(`position fen ${fen}`);
        w.postMessage(`go depth ${depth} movetime ${ms}${nur ? ` searchmoves ${nur}` : ''}`);
        let best = null;
        await wait((s) => {
          const m = s.match(/ score (cp|mate) (-?\d+).* pv (.+)/);
          if (m && !/bound/.test(s)) {
            cp = m[1] === 'cp' ? +m[2] : m[2] > 0 ? 10000 - m[2] : -10000 - +m[2];
            pv = m[3].split(' ');
          }
          if (s.startsWith('bestmove')) {
            best = s.split(' ')[1];
            return true;
          }
        }, 20000);
        return { cp, best: best === '(none)' ? null : best, pv };
      } catch {
        w.terminate();
        w = null;
        kind = 'mini';
      }
    }
    await new Promise((r) => setTimeout(r, 20));
    return small(fen, skill < 4 ? 1 : 2);
  };
  return (chain = chain.then(job, job));
}
// The n best moves: [{cp,best,pv}], strongest first
export function lines(fen, n = 3, { depth = 13, ms = 700 } = {}) {
  const job = async () => {
    await start();
    if (kind === 'sf')
      try {
        const R = [];
        w.postMessage('setoption name Skill Level value 20');
        w.postMessage(`setoption name MultiPV value ${n}`);
        w.postMessage(`position fen ${fen}`);
        w.postMessage(`go depth ${depth} movetime ${ms}`);
        await wait((s) => {
          const m = s.match(/ multipv (\d+).* score (cp|mate) (-?\d+).* pv (.+)/);
          if (m && !/bound/.test(s)) {
            const pv = m[4].split(' ');
            R[m[1] - 1] = { cp: m[2] === 'cp' ? +m[3] : m[3] > 0 ? 10000 - m[3] : -10000 - +m[3], best: pv[0], pv };
          }
          return s.startsWith('bestmove');
        }, 20000);
        w.postMessage('setoption name MultiPV value 1');
        return R.filter(Boolean);
      } catch {
        w.terminate();
        w = null;
        kind = 'mini';
      }
    const r = small(fen, 2);
    return r.best ? [r] : [];
  };
  return (chain = chain.then(job, job));
}
const V = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
function stat(c) {
  let s = 0;
  c.board().forEach((r, y) =>
    r.forEach((q, x) => {
      if (!q) return;
      const m = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5));
      const a =
        q.type === 'p' ? (q.color === 'w' ? 6 - y : y - 1) * 5 + m * 5 : q.type === 'k' || q.type === 'q' ? 0 : m * 10;
      s += (V[q.type] + a) * (q.color === 'w' ? 1 : -1);
    }),
  );
  return c.turn() === 'w' ? s : -s;
}
function search(c, d, a, b) {
  if (c.isCheckmate()) return -10000 + (5 - d);
  if (d > 0 && (c.isStalemate() || c.isInsufficientMaterial())) return 0;
  let L = c.moves({ verbose: true });
  if (d <= 0) {
    const s = stat(c);
    if (s >= b || d < -3) return s;
    if (s > a) a = s;
    L = L.filter((m) => m.captured);
  }
  L.sort(
    (x, y) => (y.captured ? V[y.captured] * 10 - V[y.piece] : 0) - (x.captured ? V[x.captured] * 10 - V[x.piece] : 0),
  );
  for (const m of L) {
    c.move(m);
    const s = -search(c, d - 1, -b, -a);
    c.undo();
    if (s >= b) return s;
    if (s > a) a = s;
  }
  return a;
}
function small(fen, d) {
  const c = new Chess(fen);
  let a = -20000;
  let best = null;
  for (const m of c.moves({ verbose: true }).sort((x, y) => (y.captured ? 1 : 0) - (x.captured ? 1 : 0))) {
    c.move(m);
    const s = -search(c, d - 1, -20000, -a);
    c.undo();
    if (s > a) {
      a = s;
      best = m.lan;
    }
  }
  return { cp: best ? Math.round(a) : c.isCheck() ? -10000 : 0, best, pv: best ? [best] : [] };
}
