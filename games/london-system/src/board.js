// Chessboard: click, drag, keyboard, arrows, marks, promotion.
import { tr } from '../../../src/kit/i18n.js';

const F = 'abcdefgh';
const NAME = {
  P: tr('board.pawn'),
  N: tr('board.knight'),
  B: tr('board.bishop'),
  R: tr('board.rook'),
  Q: tr('board.queen'),
  K: tr('board.king'),
};
export const pieces = (fen) => {
  const o = {};
  fen
    .split(' ')[0]
    .split('/')
    .forEach((r, i) => {
      let f = 0;
      for (const c of r) {
        if (+c) f += +c;
        else {
          const w = c === c.toUpperCase();
          o[F[f++] + (8 - i)] = (w ? 'w' : 'b') + c.toUpperCase();
        }
      }
    });
  return o;
};
const svg = (p) => `<svg class="pc" viewBox="0 0 45 45"><use href="#p${p}"/></svg>`;
export const mini = (fen, flip) => {
  const p = pieces(fen);
  let h = '';
  for (let i = 0; i < 64; i++) {
    const r = flip ? (i >> 3) + 1 : 8 - (i >> 3);
    const f = flip ? 7 - (i % 8) : i % 8;
    const s = F[f] + r;
    h += `<i class="${(f + r) % 2 ? 'lt' : 'dk'}">${p[s] ? svg(p[s]) : ''}</i>`;
  }
  return `<span class="mini" aria-hidden="true">${h}</span>`;
};

export class Board {
  constructor(el, onMove) {
    this.el = el;
    this.onMove = onMove;
    this.flip = false;
    this.sel = null;
    this.st = { fen: '8/8/8/8/8/8/8/8 w - - 0 1' };
    el.innerHTML = `<div class="grid" role="group" aria-label="${tr('board.chessboard')}"></div><svg class="arr" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="promo" hidden></div>`;
    this.g = el.querySelector('.grid');
    this.sv = el.querySelector('.arr');
    this.pr = el.querySelector('.promo');
    for (let i = 0; i < 64; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = i ? -1 : 0;
      this.g.append(b);
    }
    this.sq = [...this.g.children];
    this.g.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (this.skip) {
        this.skip = false;
        return;
      }
      this.tap(b.dataset.s);
    });
    this.g.addEventListener('keydown', (e) => {
      const i = this.sq.indexOf(e.target);
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key];
      if (e.key === 'Escape') {
        this.sel = null;
        this.paint();
      }
      if (d && this.sq[i + d] && !(Math.abs(d) === 1 && i >> 3 !== (i + d) >> 3)) {
        e.preventDefault();
        this.sq[i].tabIndex = -1;
        this.sq[i + d].tabIndex = 0;
        this.sq[i + d].focus();
      }
    });
    this.g.addEventListener('pointerdown', (e) => this.down(e));
  }
  name(i) {
    const r = i >> 3;
    const f = i % 8;
    return this.flip ? F[7 - f] + (r + 1) : F[f] + (8 - r);
  }
  // st: fen, last [from,to], arrows ['e2e4'], marks ['e5'], good ['e5'], legal(from)->[to], pick(square), check 'e1'
  set(st, anim = true) {
    const old = this.st;
    this.st = st;
    this.sel = null;
    this.pr.hidden = true;
    this.paint();
    if (anim && st.last && old.fen !== st.fen && !matchMedia('(prefers-reduced-motion:reduce)').matches)
      this.play(pieces(old.fen), pieces(st.fen), this.dropped ? st.last[1] : null);
    this.dropped = false;
  }
  /** Shows the way from the old to the new position: pieces slide, a captured piece topples off the board. */
  play(before, after, dropped) {
    const gone = Object.keys(before).filter((s) => before[s] !== after[s]);
    const came = Object.keys(after).filter((s) => before[s] !== after[s]);
    if (gone.length > 3 || came.length > 2) return; // Another position, not another move
    const left = new Set(gone);
    for (const to of came) {
      const same = (s) => before[s] === after[to];
      const from = [...left].find(same) ?? [...left].find((s) => before[s][0] === after[to][0]); // promotion
      if (!from) continue;
      left.delete(from);
      const target = this.at(to);
      const piece = target.querySelector('.pc');
      const x = this.at(from).offsetLeft - target.offsetLeft;
      const y = this.at(from).offsetTop - target.offsetTop;
      const slide = to !== dropped;
      const land = [
        { transform: 'scale(1.09, 0.9)', offset: slide ? 0.72 : 0.3 },
        { transform: 'scale(0.98, 1.03)', offset: slide ? 0.87 : 0.7 },
        { transform: 'none' },
      ];
      target.style.zIndex = 3;
      piece.style.transformOrigin = '50% 88%';
      piece.animate(
        slide
          ? [
              { transform: `translate(${x}px,${y}px)`, easing: 'cubic-bezier(0.4, 0, 0.3, 1)' },
              { transform: 'none', offset: 0.58 },
              ...land,
            ]
          : land,
        { duration: slide ? 380 : 240 },
      ).onfinish = () => (target.style.zIndex = '');
    }
    for (const s of left) {
      const square = this.at(s);
      const side = square.offsetLeft < this.g.offsetWidth / 2 ? -1 : 1;
      square.insertAdjacentHTML('beforeend', svg(before[s]));
      const piece = square.lastElementChild;
      square.style.zIndex = 4;
      piece.animate(
        [
          { transform: 'none', easing: 'ease-out' },
          { transform: `translate(${side * 45}%,-55%) rotate(${side * 50}deg)`, offset: 0.4, easing: 'ease-in' },
          { transform: `translate(${side * 120}%,90%) rotate(${side * 170}deg) scale(0.7)`, opacity: 0 },
        ],
        { duration: 620, delay: dropped ? 0 : 130, fill: 'both' },
      ).onfinish = () => {
        piece.remove();
        square.style.zIndex = '';
      };
    }
  }
  at(s) {
    return this.sq.find((b) => b.dataset.s === s);
  }
  paint() {
    const st = this.st;
    const p = pieces(st.fen);
    const tg = this.sel ? st.legal?.(this.sel) || [] : [];
    this.sq.forEach((b, i) => {
      const s = this.name(i);
      const f = F.indexOf(s[0]);
      const r = +s[1];
      const c = p[s];
      b.dataset.s = s;
      b.className =
        ((f + r) % 2 ? 'lt' : 'dk') +
        (st.last?.includes(s) ? ' last' : '') +
        (st.marks?.includes(s) ? ' mark' : '') +
        (this.sel === s ? ' sel' : '') +
        (tg.includes(s) ? (c ? ' cap' : ' to') : '') +
        (st.check === s ? ' chk' : '') +
        (c && st.legal?.(s).length ? ' mv' : '') +
        (st.pick ? ' pk' : '') +
        (st.good?.includes(s) ? ' good' : '');
      b.innerHTML =
        (c ? svg(c) : '') +
        (i % 8 === 0 ? `<small class="rk" aria-hidden="true" data-n="${s[1]}"></small>` : '') +
        (i > 55 ? `<small class="fl" aria-hidden="true" data-n="${s[0]}"></small>` : '');
      b.setAttribute(
        'aria-label',
        s +
          (c ? `, ${c[0] === 'w' ? tr('board.white') : tr('board.black')} ${NAME[c[1]]}` : tr('board.empty')) +
          (tg.includes(s) ? tr('board.possible_move') : ''),
      );
    });
    this.sv.innerHTML = (st.arrows || []).map((a) => this.arrow(a)).join('');
  }
  arrow(a) {
    const c = (s) => {
      const x = F.indexOf(s[0]) + 0.5;
      const y = 8.5 - +s[1];
      return this.flip ? [8 - x, 8 - y] : [x, y];
    };
    const [x1, y1] = c(a.slice(0, 2));
    const [x2, y2] = c(a.slice(2, 4));
    const d = Math.hypot(x2 - x1, y2 - y1);
    const ux = (x2 - x1) / d;
    const uy = (y2 - y1) / d;
    const h = 0.38;
    const w = 0.085;
    const q = 0.23;
    const sx = x1 + ux * 0.28;
    const sy = y1 + uy * 0.28;
    const ex = x2 - ux * 0.12;
    const ey = y2 - uy * 0.12;
    const mx = ex - ux * h;
    const my = ey - uy * h;
    const P = (x, y, k) => `${(x - uy * k).toFixed(3)},${(y + ux * k).toFixed(3)}`;
    return `<polygon points="${P(sx, sy, w)} ${P(mx, my, w)} ${P(mx, my, q)} ${ex.toFixed(3)},${ey.toFixed(3)} ${P(mx, my, -q)} ${P(mx, my, -w)} ${P(sx, sy, -w)}"/>`;
  }
  tap(s) {
    const l = this.st.legal;
    if (l && this.sel && this.sel !== s && l(this.sel).includes(s)) return this.go(this.sel, s);
    if (this.st.pick) {
      // The coach asks for a square. A tap on an own piece can also be the start of a move.
      this.sel = l?.(s).length ? s : null;
      this.paint();
      return this.st.pick(s, Boolean(this.sel));
    }
    if (!l) return;
    this.sel = this.sel !== s && l(s).length ? s : null;
    this.paint();
  }
  go(a, b) {
    const c = pieces(this.st.fen)[a];
    this.sel = null;
    if (c[1] === 'P' && (b[1] === '8' || b[1] === '1')) {
      this.pr.innerHTML =
        `<p>${tr('board.promote_to')}</p>` +
        ['Q', 'R', 'B', 'N']
          .map(
            (k) =>
              `<button type="button" data-k="${k.toLowerCase()}" aria-label="${NAME[k]}">${svg(c[0] + k)}</button>`,
          )
          .join('');
      this.pr.hidden = false;
      this.pr.onclick = (e) => {
        const k = e.target.closest('button')?.dataset.k;
        if (k) {
          this.pr.hidden = true;
          this.onMove(a, b, k);
        }
      };
      this.pr.querySelector('button').focus();
      return;
    }
    this.onMove(a, b);
  }
  down(e) {
    const b = e.target.closest('button');
    if (!b || e.button) return;
    const s = b.dataset.s;
    const l = this.st.legal;
    this.skip = false;
    if (!l?.(s).length) return;
    let g = null;
    const x0 = e.clientX;
    const y0 = e.clientY;
    const id = e.pointerId;
    const mv = (v) => {
      if (v.pointerId !== id) return;
      if (!g) {
        if (Math.hypot(v.clientX - x0, v.clientY - y0) < 6) return;
        this.sel = s;
        this.paint();
        const o = this.at(s).querySelector('.pc');
        const r = o.getBoundingClientRect();
        g = o.cloneNode(true);
        g.classList.add('ghost');
        g.style.width = g.style.height = `${r.width}px`;
        document.body.append(g);
        o.style.opacity = 0.25;
        this.half = r.width / 2;
      }
      g.style.transform = `translate(${v.clientX - this.half}px,${v.clientY - this.half}px)`;
    };
    const up = (v) => {
      if (v.pointerId !== id) return;
      removeEventListener('pointermove', mv);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      if (!g) return;
      g.remove();
      this.skip = true;
      setTimeout(() => (this.skip = false), 60);
      const t =
        v.type === 'pointerup' && document.elementFromPoint(v.clientX, v.clientY)?.closest('.grid button')?.dataset.s;
      if (t && l(s).includes(t)) {
        this.dropped = true;
        this.go(s, t);
      } else {
        this.sel = null;
        this.paint();
      }
    };
    addEventListener('pointermove', mv);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  }
}
