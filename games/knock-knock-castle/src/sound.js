// Voices (recorded files), sound effects and music (created live)
import { timing, voices } from './media.js';

let ctx = null;
let haupt;
let musikG;
let quelle = null;
let spr = 0;
let verzeichnis = null;
export const an = { ton: true, stimme: true, musik: true };
const puffer = {};
const laedt = {};
let pruefung = 0; // Timer of the check that the sound really runs
let tot = false; // The browser says that it plays, or should play, but nothing happens
let wartende = []; // What waits until the sound runs
const laeuft = () => ctx?.state === 'running';
function baue() {
  const alt = ctx;
  try {
    const neu = new (window.AudioContext || window.webkitAudioContext)();
    ctx = neu;
    haupt = ctx.createGain();
    haupt.connect(ctx.destination);
    musikG = ctx.createGain();
    musikG.gain.value = 0.5;
    musikG.connect(haupt);
    neu.addEventListener('statechange', () => neu === ctx && weiter());
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch {
    ctx = null;
  }
  // The clock of a new context starts at 0
  naechst = 0;
  tot = false;
  if (alt && alt.state !== 'closed') alt.close().catch(() => {});
}
function weiter() {
  if (!laeuft()) return;
  tot = false; // It was only slow
  const L = wartende;
  wartende = [];
  for (const f of L) f();
}
/**
 * Starts the sound, or starts it again. Call it on every input: browsers stop the sound after a call, in the
 * background or when the screen locks. Safari then says "interrupted" and not "suspended".
 */
export function wecke() {
  if (!ctx || tot || ctx.state === 'closed') baue();
  if (!ctx) return false;
  if (!laeuft())
    ctx
      .resume()
      .then(weiter)
      .catch(() => {});
  // Only after a real tap is the browser obliged to play. If the clock then stands still, the next tap builds a new context.
  if (!pruefung && navigator.userActivation?.isActive !== false) {
    const c = ctx;
    const seit = c.currentTime;
    pruefung = setTimeout(() => {
      pruefung = 0;
      if (c === ctx && !document.hidden) tot = !laeuft() || c.currentTime === seit;
    }, 1200);
  }
  return true;
}
/** After a break in the background. Without a tap, some browsers refuse. Then the next tap does it. */
export const weckeWieder = () => ctx && wecke();
/** Resolves as soon as the sound runs, at the latest after `ms`. */
const bereit = (ms) =>
  laeuft()
    ? Promise.resolve()
    : new Promise((r) => {
        wartende.push(r);
        setTimeout(r, ms);
      });
export const lade = (t) =>
  (laedt[t] ??= (async () => {
    try {
      const [a, b] = await Promise.all([
        fetch(voices(t), { signal: AbortSignal.timeout?.(20000) }).then((r) => {
          if (!r.ok) throw 0;
          return r.arrayBuffer();
        }),
        (verzeichnis ??= timing())
          .then((o) => o[t])
          .catch((e) => {
            verzeichnis = null;
            throw e;
          }),
      ]);
      if (!ctx) wecke();
      const ton = await new Promise((ok, no) => {
        ctx.decodeAudioData(a, ok, no)?.catch?.(no);
        setTimeout(no, 20000); // A context that hangs must not block this door forever
      });
      puffer[t] = { b: ton, o: b };
    } catch {
      delete laedt[t];
    }
  })());
export function still() {
  spr++;
  try {
    quelle?.stop();
  } catch {}
  quelle = null;
  if (ctx) musikG.gain.setTargetAtTime(0.5, ctx.currentTime, 0.3);
}
export const vergiss = (t) => {
  for (const k in puffer)
    if (k !== 'x' && k !== String(t)) {
      delete puffer[k];
      delete laedt[k];
    }
};
// Speaks a line. The promise resolves at the end of the line. text is only for the estimate of the time
export async function sag(id, text = '') {
  still();
  const me = spr;
  const t = id.split('.')[0];
  const schaetz = Math.min(6500, 600 + text.length * 62);
  if (!an.ton || !an.stimme)
    return void (await new Promise((r) => setTimeout(r, an.stimme ? 600 : Math.min(2500, schaetz * 0.5))));
  if (!puffer[t]) await Promise.race([lade(t), new Promise((r) => setTimeout(r, 2500))]);
  if (me !== spr) return;
  const p = puffer[t];
  const o = p?.o[id];
  if (!o) return void (await new Promise((r) => setTimeout(r, Math.min(2500, schaetz))));
  // The sound may need a moment, or a tap. If it comes in time, the child still hears the line.
  await bereit(Math.min(2500, schaetz));
  if (me !== spr || !laeuft()) return;
  const q = ctx.createBufferSource();
  q.buffer = p.b;
  q.connect(haupt);
  q.start(0, o[0], o[1]);
  quelle = q;
  musikG.gain.setTargetAtTime(0.16, ctx.currentTime, 0.1);
  await new Promise((r) => {
    q.onended = r;
    setTimeout(r, o[1] * 1000 + 400);
  });
  if (me === spr) musikG.gain.setTargetAtTime(0.5, ctx.currentTime, 0.4);
}
export const dauer = (id) => puffer[id.split('.')[0]]?.o[id]?.[1] || 0;
/* ---- Sound effects ---- */
let rausch;
function ton(f, d, { an: t0 = 0, typ = 'sine', zu = f, v = 0.2, weich = 0.008 } = {}) {
  const t = ctx.currentTime + t0;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = typ;
  o.frequency.setValueAtTime(f, t);
  if (zu !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, zu), t + d);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + weich);
  g.gain.exponentialRampToValueAtTime(0.0006, t + d);
  o.connect(g).connect(haupt);
  o.start(t);
  o.stop(t + d + 0.03);
}
function zisch(d, f, { an: t0 = 0, zu = f, q = 1, v = 0.25, art = 'bandpass' } = {}) {
  if (!rausch) {
    rausch = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const a = rausch.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + t0;
  const s = ctx.createBufferSource();
  const b = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = rausch;
  s.loop = true;
  b.type = art;
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  b.frequency.exponentialRampToValueAtTime(Math.max(30, zu), t + d);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0006, t + d);
  s.connect(b).connect(g).connect(haupt);
  s.start(t);
  s.stop(t + d + 0.03);
}
const N = (n) => 440 * 2 ** ((n - 69) / 12);
const F = {
  klopf() {
    ton(190, 0.12, { zu: 90, v: 0.6 });
    zisch(0.05, 900, { v: 0.25 });
  },
  knarz() {
    for (let i = 0; i < 9; i++) ton(95 + i * 13, 0.07, { an: i * 0.055, typ: 'sawtooth', zu: 80 + i * 12, v: 0.07 });
    [60, 64, 67, 72].forEach((n, i) => ton(N(n + 12), 0.9, { an: 0.45 + i * 0.07, typ: 'triangle', v: 0.12 }));
  },
  tada() {
    [
      [60, 0],
      [64, 0.1],
      [67, 0.2],
      [72, 0.32],
      [76, 0.32],
      [79, 0.32],
    ].forEach(([n, a]) => ton(N(n + 7), a > 0.3 ? 0.9 : 0.2, { an: a, typ: 'triangle', v: 0.17 }));
    zisch(0.5, 6000, { an: 0.32, v: 0.06, art: 'highpass' });
  },
  stern() {
    [76, 79, 83, 88, 91].forEach((n, i) => ton(N(n + 3), 0.35, { an: i * 0.06, typ: 'triangle', v: 0.13 }));
  },
  pling() {
    ton(N(88), 0.25, { typ: 'triangle', v: 0.16 });
    ton(N(95), 0.35, { an: 0.05, typ: 'triangle', v: 0.1 });
  },
  tipp() {
    ton(520, 0.06, { zu: 720, v: 0.12, typ: 'triangle' });
  },
  hopp() {
    ton(260, 0.16, { zu: 620, v: 0.2, typ: 'triangle' });
  },
  boing() {
    ton(150, 0.4, { zu: 520, v: 0.3, typ: 'triangle' });
    ton(300, 0.35, { an: 0.05, zu: 900, v: 0.1 });
  },
  saus() {
    zisch(0.22, 700, { zu: 2600, v: 0.18, q: 0.8 });
  },
  wusch() {
    zisch(0.35, 500, { zu: 4200, v: 0.3, q: 0.7 });
  },
  schlag() {
    ton(170, 0.22, { zu: 45, v: 0.7 });
    zisch(0.16, 1600, { zu: 300, v: 0.5, q: 0.6 });
  },
  platsch() {
    zisch(0.28, 1200, { zu: 260, v: 0.4, q: 1.5 });
    ton(420, 0.18, { an: 0.03, zu: 120, v: 0.25 });
  },
  falsch() {
    ton(300, 0.16, { zu: 240, v: 0.16, typ: 'triangle' });
    ton(230, 0.24, { an: 0.14, zu: 170, v: 0.16, typ: 'triangle' });
  },
  piep() {
    [0, 0.16].forEach((a) => ton(1500, 0.09, { an: a, zu: 2100, v: 0.14 }));
  },
  quiek() {
    [0, 0.09, 0.2].forEach((a, i) => ton(1900 + i * 200, 0.08, { an: a, zu: 2700, v: 0.12 }));
  },
  rumms() {
    [0, 0.35].forEach((a) => {
      ton(110, 0.3, { an: a, zu: 36, v: 0.8 });
      zisch(0.15, 400, { an: a, v: 0.4 });
    });
  },
  stampf() {
    [0, 0.4, 0.8].forEach((a) => {
      ton(80, 0.3, { an: a, zu: 32, v: 0.8 });
      zisch(0.1, 250, { an: a, v: 0.4 });
    });
  },
  blubb() {
    [0, 0.18, 0.32].forEach((a, i) => ton(160 + i * 70, 0.15, { an: a, zu: 360 + i * 110, v: 0.25 }));
  },
  klirr() {
    [2100, 2800, 3500, 2400].forEach((f, i) => ton(f, 0.3, { an: i * 0.09, v: 0.07, typ: 'square' }));
    zisch(0.2, 5000, { v: 0.12 });
  },
  blitz() {
    zisch(0.12, 6000, { v: 0.4, art: 'highpass' });
    for (let i = 0; i < 5; i++) ton(1800 - i * 250, 0.05, { an: i * 0.04, zu: 300, typ: 'sawtooth', v: 0.09 });
  },
  donner() {
    zisch(1.2, 300, { zu: 60, v: 0.8, q: 0.5 });
    ton(60, 1, { zu: 28, v: 0.5 });
  },
  knall() {
    ton(220, 0.5, { zu: 30, v: 0.9 });
    zisch(0.5, 2400, { zu: 120, v: 0.7, q: 0.4 });
  },
  magie() {
    for (let i = 0; i < 10; i++)
      ton(N(72 + [0, 4, 7, 11, 14][i % 5] + (i > 4 ? 12 : 0)), 0.3, { an: i * 0.05, typ: 'triangle', v: 0.08 });
  },
  funkel() {
    F.magie();
  },
  uhu() {
    [0, 0.45].forEach((a) => ton(N(64), 0.32, { an: a, zu: N(61), v: 0.25 }));
  },
  schnarch() {
    zisch(0.8, 220, { zu: 420, v: 0.3, q: 3 });
    zisch(0.7, 900, { an: 1, zu: 500, v: 0.12, q: 2 });
  },
  schnauf() {
    [0, 0.7].forEach((a) => zisch(0.45, 500, { an: a, zu: 250, v: 0.25 }));
  },
  tapp() {
    for (let i = 0; i < 8; i++) ton(300 + (i % 2) * 60, 0.05, { an: i * 0.11, zu: 140, v: 0.25 });
  },
  hatschi() {
    zisch(0.35, 2500, { an: 0.1, zu: 500, v: 0.6, q: 0.5 });
    ton(500, 0.25, { an: 0.1, zu: 180, v: 0.2 });
  },
  wieher() {
    for (let i = 0; i < 9; i++) ton(900 - i * 55, 0.09, { an: i * 0.07, zu: 760 - i * 55, typ: 'sawtooth', v: 0.07 });
  },
  geist() {
    ton(420, 1.1, { zu: 620, v: 0.12, weich: 0.3 });
    ton(630, 1, { an: 0.2, zu: 460, v: 0.08, weich: 0.3 });
  },
  robo() {
    [880, 660, 990].forEach((f, i) => ton(f, 0.12, { an: i * 0.18, typ: 'square', v: 0.06 }));
  },
  wind() {
    zisch(1.4, 400, { zu: 900, v: 0.25, q: 3 });
  },
  lachen() {
    for (let i = 0; i < 6; i++) ton(520 + (i % 2) * 60, 0.09, { an: i * 0.12, zu: 380, v: 0.12, typ: 'triangle' });
  },
  maus() {
    F.quiek();
  },
  klick() {
    ton(1400, 0.03, { v: 0.2, typ: 'square' });
    ton(420, 0.12, { an: 0.05, zu: 300, v: 0.25 });
  },
  wecker() {
    for (let i = 0; i < 5; i++) ton(i % 2 ? 1900 : 2300, 0.05, { an: i * 0.05, typ: 'square', v: 0.06 });
  },
  plopp() {
    ton(320, 0.09, { zu: 980, v: 0.22 });
  },
};
export function fx(n) {
  if (!an.ton || !ctx) return;
  const los = () => {
    try {
      (F[n] || F.pling)();
    } catch {}
  };
  if (laeuft()) return los();
  // The tap that wakes up the sound also wants to be heard. An old effect does not.
  const bis = performance.now() + 400;
  wartende = wartende.slice(-20);
  wartende.push(() => performance.now() < bis && los());
}
export const spiele = (n, d, typ = 'triangle', v = 0.12) => {
  if (an.ton && ctx?.state === 'running') ton(N(n), d, { typ, v });
};
export const trommel = (a) => {
  if (!an.ton || ctx?.state !== 'running') return;
  a === 'bum'
    ? ton(130, 0.2, { zu: 42, v: 0.55 })
    : a === 'klatsch'
      ? zisch(0.13, 1800, { v: 0.3, q: 0.7 })
      : zisch(0.045, 8000, { v: 0.1, art: 'highpass' });
};
/* ---- Music: small loops ---- */
const LIED = {
  karte: {
    bpm: 84,
    m: [72, 0, 76, 0, 79, 0, 76, 0, 74, 0, 77, 0, 81, 0, 77, 0, 76, 0, 79, 0, 84, 0, 79, 0, 77, 0, 74, 0, 71, 0, 74, 0],
    b: [48, 55, 50, 57, 52, 55, 53, 55],
    typ: 'sine',
    v: 0.055,
  },
  kampf: {
    bpm: 132,
    m: [57, 0, 57, 60, 0, 57, 62, 0, 57, 0, 57, 64, 63, 62, 60, 0],
    b: [33, 33, 36, 38],
    typ: 'square',
    v: 0.022,
    tr: 1,
  },
  fest: {
    bpm: 118,
    m: [
      72, 0, 72, 76, 0, 79, 0, 76, 77, 0, 77, 81, 0, 79, 76, 0, 74, 0, 74, 77, 0, 81, 0, 77, 79, 0, 76, 72, 0, 74, 72,
      0,
    ],
    b: [48, 55, 53, 55],
    typ: 'triangle',
    v: 0.05,
    tr: 1,
  },
};
let lied = null;
let uhr = null;
let schritt = 0;
let naechst = 0;
export function musik(n) {
  if (n === lied) return;
  lied = n;
  clearInterval(uhr);
  uhr = null;
  if (!n) return;
  schritt = 0;
  naechst = 0;
  uhr = setInterval(takt, 60);
}
function takt() {
  const L = LIED[lied];
  if (!L || !an.ton || !an.musik || ctx?.state !== 'running' || document.hidden) {
    naechst = 0;
    return;
  }
  const d = 60 / L.bpm / 2;
  if (!naechst || naechst < ctx.currentTime - 0.3) naechst = ctx.currentTime + 0.05;
  while (naechst < ctx.currentTime + 0.16) {
    const k = schritt % L.m.length;
    const n = L.m[k];
    if (n) note(n, naechst, d * 1.6, L.typ, L.v);
    if (k % 4 === 0) note(L.b[Math.floor(schritt / 4) % L.b.length], naechst, d * 3.4, 'triangle', L.v * 1.5);
    if (L.tr) {
      if (k % 4 === 0) schl(naechst, 120, 0.16, 0.16);
      if (k % 4 === 2) schl(naechst, 240, 0.07, 0.07);
    }
    naechst += d;
    schritt++;
  }
}
function note(n, t, d, typ, v) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = typ;
  o.frequency.value = N(n);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0005, t + d);
  o.connect(g).connect(musikG);
  o.start(t);
  o.stop(t + d + 0.02);
}
function schl(t, f, d, v) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(40, t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0005, t + d);
  o.connect(g).connect(musikG);
  o.start(t);
  o.stop(t + d + 0.02);
}
