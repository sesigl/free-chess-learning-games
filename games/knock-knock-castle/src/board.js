// The board: draws the pieces, accepts taps and drags
import { tr } from '../../../src/kit/i18n.js';
import * as C from './chess.js';
import { img } from './media.js';
import { fx } from './sound.js';
import { anim, bild, mach, mitte, sprueh, wackel, zustand } from './stage.js';
import { FIG } from './story.js';

const BILD = {
  P: 'pieps',
  R: 'rumms',
  N: 'hoppla',
  Q: 'donna',
  K: 'gaehn',
  p: 'klecks',
  r: 'stampfer',
  b: 'huschi',
  n: 'wieher',
  q: 'fies',
  k: 'grummel',
};
export const werist = (S, i) => (S.b[i] === 'B' ? (C.farbe(S, i) === 'hell' ? 'zick' : 'zack') : BILD[S.b[i]]);
const NAMEN = {
  P: tr('board.pawn'),
  R: tr('board.rook'),
  B: tr('board.bishop'),
  N: tr('board.knight'),
  Q: tr('board.queen'),
  K: tr('board.king'),
};
export class Brett {
  constructor(halter, S, { ding = 'stern', wand = 'stein', klasse = '', nurHieb = false } = {}) {
    this.S = S;
    this.ding = ding;
    this.wand = wand;
    this.nurHieb = nurHieb; // Shows only the squares with something to hit
    this.f = [];
    this.fg = {};
    this.wahl = null;
    this.ruf = null;
    this.tippe = null;
    this.sperre = false;
    this.ohne = null; // Answer to a tap while no piece is chosen
    this.gemerkt = null; // Last tap while the board was locked
    this.el = mach(
      `<div class="brett ${klasse}" style="--w:${S.w};--h:${S.h}" role="group" aria-label="${tr('board.chessboard')}"></div>`,
    );
    for (let i = 0; i < S.w * S.h; i++) {
      const b = mach(
        `<button type="button" class="f ${C.farbe(S, i) === 'hell' ? '' : 'd'}" style="--x:${i % S.w};--y:${Math.floor(i / S.w)}"></button>`,
      );
      this.f.push(b);
      this.el.append(b);
      b.addEventListener('click', (e) => {
        if (e.detail === 0) this.feld(i);
      });
    }
    halter.replaceChildren(this.el);
    this.zeichne();
    this.el.addEventListener('pointerdown', (e) => this.runter(e));
    this.el.addEventListener('pointermove', (e) => this.zieh(e));
    for (const n of ['pointerup', 'pointercancel']) this.el.addEventListener(n, (e) => this.hoch(e));
  }
  inhalt(c, i) {
    if (c === '#') return `<img src="${bild(this.wand)}" alt="">`;
    const w = werist(this.S, i);
    if (zustand.figuren === 'klassisch')
      return `<svg viewBox="0 0 45 45"><use href="#p${C.weiss(c) ? 'w' : 'b'}${c.toUpperCase()}"/></svg>`;
    return `<img src="${img(`s_${c === 'Q' && this.S.dame ? 'pieps_dame' : w}`)}" alt="">`;
  }
  zeichne() {
    for (const k in this.fg) this.fg[k].remove();
    this.fg = {};
    this.dg = {};
    this.el.querySelectorAll('.fg').forEach((x) => x.remove());
    const S = this.S;
    const leg = (i, h, k) => {
      const e = mach(`<div class="fg ${k}" style="--x:${i % S.w};--y:${Math.floor(i / S.w)}">${h}</div>`);
      this.el.append(e);
      return e;
    };
    for (const i of S.ziel) this.dg[i] = leg(i, `<img src="${bild(this.ding)}" alt="">`, 'ding');
    for (const i of S.dinge) this.dg[i] = leg(i, `<img src="${bild(this.ding)}" alt="">`, 'ding');
    S.b.forEach((c, i) => {
      if (c !== '.') this.fg[i] = leg(i, this.inhalt(c, i), c === '#' ? 'klein' : C.weiss(c) ? 'gut' : 'boes');
    });
    this.namen();
  }
  namen() {
    const S = this.S;
    this.f.forEach((b, i) => {
      const c = S.b[i];
      const w = c === '.' || c === '#' ? '' : `${FIG[werist(S, i)].name}, ${NAMEN[c.toUpperCase()]}`;
      b.setAttribute(
        'aria-label',
        `${tr('board.square', 'abcdef'[i % S.w], S.h - Math.floor(i / S.w), w ? `: ${w}` : c === '#' ? tr('board.wall') : S.dinge.has(i) || S.ziel.has(i) ? tr('board.goal') : '')}`,
      );
    });
  }
  punkt(e) {
    const r = this.el.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * this.S.w);
    const y = Math.floor(((e.clientY - r.top) / r.height) * this.S.h);
    return x < 0 || y < 0 || x >= this.S.w || y >= this.S.h ? -1 : y * this.S.w + x;
  }
  runter(e) {
    const i = this.punkt(e);
    if (i >= 0 && this.sperre) this.gemerkt = i;
    if (i < 0 || this.sperre) return;
    e.preventDefault();
    this.start = { i, x: e.clientX, y: e.clientY, war: this.wahl };
    if (this.ruf && C.weiss(this.S.b[i])) {
      this.waehle(i, true);
      try {
        this.el.setPointerCapture(e.pointerId);
      } catch {}
    }
  }
  zieh(e) {
    const s = this.start;
    if (!s || this.sperre || !this.ruf || !C.weiss(this.S.b[s.i])) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.zieht && Math.hypot(dx, dy) < 9) return;
    s.zieht = true;
    const g = this.fg[s.i];
    if (!g) return;
    g.classList.add('zieh');
    g.style.translate = `${dx}px ${dy - 12}px`;
  }
  hoch(e) {
    const s = this.start;
    this.start = null;
    if (!s || this.sperre) return;
    const g = this.fg[s.i];
    if (s.zieht) {
      g?.classList.remove('zieh');
      if (g) g.style.translate = '';
      const j = e.type === 'pointercancel' ? -1 : this.punkt(e);
      if (j >= 0 && j !== s.i) this.ruf(s.i, j, true);
      return;
    }
    if (this.ruf && C.weiss(this.S.b[s.i])) return;
    this.feld(s.i);
  }
  feld(i) {
    if (this.sperre) return;
    if (this.tippe) return this.tippe(i);
    if (!this.ruf) return;
    if (C.weiss(this.S.b[i])) return this.waehle(i, true);
    if (this.wahl !== null) this.ruf(this.wahl, i);
    else this.ohne?.(i);
  }
  waehle(i, laut) {
    if (laut && this.wahl !== i) fx('tipp');
    this.wahl = i;
    this.licht();
    if (laut) this.gewaehlt?.(i);
  }
  licht() {
    const S = this.S;
    const z = this.wahl === null ? [] : C.legal(S, this.wahl);
    this.f.forEach((b, i) => {
      const g = z.includes(i);
      b.classList.toggle('da', g && S.b[i] === '.' && !this.nurHieb);
      b.classList.toggle('hau', g && S.b[i] !== '.');
    });
    for (const k in this.fg) this.fg[k].classList.toggle('wahl', +k === this.wahl);
  }
  // Answers a tap on a square that is too far away: the thing there hops and the right squares get bigger
  lock(j) {
    const d = this.dg[j]?.firstElementChild;
    if (d)
      anim(
        d,
        [
          { transform: 'none' },
          { transform: 'translateY(-22%) scale(1.15) rotate(-8deg)', offset: 0.3 },
          { transform: 'translateY(0) scale(1.05,.9)', offset: 0.6 },
          { transform: 'none' },
        ],
        { duration: 520 },
      );
    this.el.classList.remove('lockt');
    void this.el.offsetWidth;
    this.el.classList.add('lockt');
  }
  aus() {
    this.f.forEach((b) => b.classList.remove('da', 'hau', 'hilf', 'an', 'spur'));
    for (const k in this.fg) this.fg[k].classList.remove('wahl');
  }
  rot(an) {
    this.f.forEach((b, i) =>
      b.classList.toggle('rot', !!an && this.S.b[i] === '.' && C.angreifer(this.S, i, false).length > 0),
    );
  }
  // The piece walks from i to j. n = new position
  async gehe(i, j, n, { zurueck = false } = {}) {
    const S = this.S;
    const g = this.fg[i];
    const w = S.w;
    const opfer = this.fg[j];
    const q = this.el.clientWidth / w;
    const dx = ((j % w) - (i % w)) * q;
    const dy = (Math.floor(j / w) - Math.floor(i / w)) * q;
    const t =
      C.zuege(S, i).includes(j) &&
      (S.b[i].toUpperCase() === 'N' ? S.zauber?.N || 'N' : S.zauber?.[S.b[i]] || S.b[i].toUpperCase());
    const spr = t === 'N';
    if (!g) return;
    this.aus();
    g.style.zIndex = 11;
    fx(spr ? 'boing' : t === 'P' || t === 'K' ? 'hopp' : 'saus');
    const nach = `translate(calc(var(--q)*var(--x) + ${dx}px),calc(var(--q)*var(--y) + ${dy}px))`;
    const von = 'translate(calc(var(--q)*var(--x)),calc(var(--q)*var(--y)))';
    const innen = g.firstElementChild;
    const weite = Math.max(Math.abs(dx), Math.abs(dy)) / q;
    const d = spr ? 520 : 220 + weite * 70;
    if (spr || t === 'P' || t === 'K')
      anim(
        innen,
        [
          { transform: 'scale(1.1,.85)' },
          { transform: `translateY(${spr ? -95 : -38}%) scale(.95,1.1)`, offset: 0.45 },
          { transform: 'scale(1.12,.86)', offset: 0.9 },
          { transform: 'none' },
        ],
        { duration: d + 60, easing: 'ease-in-out' },
      );
    else
      anim(
        innen,
        [
          { transform: 'none' },
          { transform: `rotate(${dx ? Math.sign(dx) * 9 : 0}deg) scale(1.05,.97)`, offset: 0.4 },
          { transform: 'none' },
        ],
        { duration: d },
      );
    await anim(g, [{ transform: von }, { transform: nach }], {
      duration: d,
      easing: spr ? 'ease-in-out' : 'cubic-bezier(.4,0,.3,1)',
      fill: 'forwards',
    });
    if (zurueck)
      return () =>
        anim(g, [{ transform: nach }, { transform: von }], { duration: 260 }).then(() => {
          g.getAnimations?.().forEach((a) => a.cancel());
          g.style.zIndex = '';
        });
    if (opfer) {
      fx('schlag');
      const [x, y] = mitte(opfer);
      sprueh(x, y, 'p' === S.b[j] ? '#2b2540' : 'stern', 9, q * 1.2);
      opfer.style.zIndex = 12;
      anim(
        opfer,
        [
          { transform: getComputedStyle(opfer).transform, opacity: 1 },
          {
            transform:
              getComputedStyle(opfer).transform +
              ` translate(${zuf2(q)}px,${-q * 2.4}px) rotate(${dx >= 0 ? 520 : -520}deg) scale(.3)`,
            opacity: 0,
          },
        ],
        { duration: 520, easing: 'ease-out', fill: 'forwards' },
      ).then(() => opfer.remove());
    }
    const ding = S.dinge.has(j) || S.ziel.has(j) ? this.dg[j] : null;
    if (ding) {
      fx('stern');
      const [x, y] = mitte(ding);
      sprueh(x, y, 'stern', 9, q);
      ding.remove();
    }
    if (S.b[i] === 'P' && n.b[j] === 'Q') n.dame = true;
    if (S.dame) n.dame = true;
    this.S = n;
    g.remove();
    delete this.fg[i];
    const e = mach(
      `<div class="fg ${C.weiss(n.b[j]) ? 'gut' : 'boes'}" style="--x:${j % w};--y:${Math.floor(j / w)}">${this.inhalt(n.b[j], j)}</div>`,
    );
    this.el.append(e);
    this.fg[j] = e;
    if (n.b[j] !== S.b[i]) {
      fx('tada');
      const [x, y] = mitte(e);
      sprueh(x, y, 'stern', 18, q * 1.6);
      await anim(
        e.firstElementChild,
        [{ transform: 'scale(.3) rotate(-200deg)' }, { transform: 'scale(1.35)', offset: 0.7 }, { transform: 'none' }],
        { duration: 800 },
      );
    }
    this.namen();
  }
  // Short hint: piece i jumps towards j and back (ganz = all the way to the square)
  stups(i, j, ganz = 0) {
    const g = this.fg[i];
    if (!g) return Promise.resolve();
    const w = this.S.w;
    const q = this.el.clientWidth / w;
    const k = ganz ? 1 : 0.55;
    const dx = ((j % w) - (i % w)) * q * k;
    const dy = (Math.floor(j / w) - Math.floor(i / w)) * q * k;
    g.style.zIndex = 13;
    return anim(
      g.firstElementChild,
      [
        { transform: 'none' },
        { transform: `translate(${dx}px,${dy}px)`, offset: 0.4 },
        { transform: `translate(${dx}px,${dy}px)`, offset: 0.65 },
        { transform: 'none' },
      ],
      { duration: ganz ? 1100 : 750 },
    ).then(() => (g.style.zIndex = ''));
  }
  neu(S) {
    this.S = S;
    this.wahl = null;
    this.aus();
    this.zeichne();
  }
  schuettel(i) {
    const g = this.fg[i];
    if (g) wackel(g.firstElementChild);
  }
}
const zuf2 = (q) => (Math.random() * 2 - 1) * q;
