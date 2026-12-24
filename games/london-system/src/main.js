import { Chess } from 'chess.js';
import { san as de, tr, num as zahlwort } from '../../../src/kit/i18n.js';
import { reportProgress } from '../../../src/kit/progress.js';
import bus from '../assets/bus.webp?url';
import duskTall from '../site/art/dusk-tall.webp?url';
import duskWide from '../site/art/dusk-wide.webp?url';
import { Board, mini } from './board.js';
import coach, { GR, K, SIT, sit, sitMoves } from './coach.js';
import { ALT, DAYS, GAMES, LESSONS, LINES, P, PUZ, QUIZ, SETS, SPAR } from './content.js';
import * as Eng from './engine.js';
import { AKK, besser, DER, plus as purposeOf, VAL, WHO } from './explain.js';
import { busRun, calm, fireworks } from './party.js';
import { light, lit, skyline } from './skyline.js';
import { explainTerms, newScreen } from './terms.js';

const $ = (s, e = document) => e.querySelector(s);
const main = $('#main');
const KEY = 'london-camp-v1';
const DAY = 864e5;
const esc = (s) =>
  String(s)
    .replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
    .replace(/…(?=[^\s<])/g, '…\u2060'); // "…" stays with the move
const line = (id) => LINES.find((l) => l.id === id);
const mvs = (l) => l.mv.map((x) => x.split('|'));
const play = (m = '') => {
  const c = new Chess();
  m.split(' ')
    .filter(Boolean)
    .forEach((x) => c.move(x));
  return c;
};
const num = (i, s) => (i % 2 ? '…' : `${i / 2 + 1}.`) + de(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[(Math.random() * a.length) | 0];

/* ---------- Progress, kept in this browser only ---------- */
const blank = () => ({ done: {}, lines: {}, puz: {}, sit: {}, kon: {}, set: { t: 0, level: 2, coach: true } });
let S = blank();
try {
  const o = JSON.parse(localStorage.getItem(KEY));
  if (o?.done) S = { ...S, ...o };
} catch {}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch {}
  reportProgress('london-system', steps.filter(did).length, steps.length);
  light(S);
  const now = complete();
  if (now.days > full.days) busRun();
  else if (now.groups > full.groups) fireworks();
  full = now;
}

const steps = DAYS.flatMap((d, i) => d.s.map((s, j) => ({ d: i, j, s, k: `${i + 1}-${j + 1}` })));
const stepName = ([t, k, n]) =>
  n ||
  {
    l: () => LESSONS[k].name,
    v: () => line(k).name,
    q: () => QUIZ[k].name,
    p: () => SETS[k].name,
    g: () => GAMES[k].name,
    a: () => GR[k],
  }[t]();
const KIND = {
  l: tr('app.lesson'),
  v: tr('app.line'),
  q: tr('app.quiz'),
  p: tr('app.tactics'),
  s: tr('app.sparring'),
  g: tr('app.master_game'),
  x: tr('app.exam'),
  a: tr('app.replies'),
};
// A step counts as done by its content, not by its position
const did = (s) => {
  const [t, k] = s.s;
  return t === 'v'
    ? !!S.lines[k]?.ok
    : t === 'p'
      ? SETS[k].ids.every((i) => S.puz[i])
      : t === 'a' && +k
        ? SIT.every((o) => o.g !== +k || S.sit[o.id]?.ok)
        : !!S.done[s.s.slice(0, 2).join(':') + (t === 's' ? `:${s.d + 1}` : '')];
};
const doneKey = (s) => s.s.slice(0, 2).join(':') + (s.s[0] === 's' ? `:${s.d + 1}` : '');
const nextStep = () => steps.find((s) => !did(s));
/** Number of complete days and of complete groups of replies. A new one is a reason to celebrate. */
const complete = () => ({
  days: DAYS.filter((_, i) => steps.every((s) => s.d !== i || did(s))).length,
  groups: GR.slice(1).filter((_, i) => SIT.every((o) => o.g !== i + 1 || S.sit[o.id]?.ok)).length,
});
let full = complete();
const due = () => LINES.filter((l) => S.lines[l.id]?.ok && S.lines[l.id].due <= Date.now());

/* ---------- Stage ---------- */
let tok = 0;
let B = null;
let handler = null;
let flip = false;
const alive = (t) => t === tok;
function stage(title, crumb = '') {
  newScreen();
  toTop();
  main.innerHTML = `<div class="wrap"><div class="stage stick"><div><div class="board" id="b"></div><div class="turn"><span id="turn"></span><button type="button" id="flip">${tr('app.flip_board')}</button></div><div id="under"></div></div><section class="side">${crumb ? `<p class="crumb">${crumb}</p>` : ''}<h1>${esc(title)}</h1><div id="p"></div></section></div></div>`;
  mount();
  return $('#p');
}
function mount() {
  B = new Board($('#b'), (a, b, k) => handler?.(a, b, k));
  B.flip = flip = false;
  const f = $('#flip');
  if (f)
    f.onclick = () => {
      B.flip = !B.flip;
      B.paint();
    };
}
function show(c, o = {}) {
  // c: Chess, o: arrows, marks, move (function for the player's move), last
  const h =
    o.last ||
    c
      .history({ verbose: true })
      .slice(-1)
      .map((m) => [m.from, m.to])[0];
  let ck = null;
  if (c.isCheck())
    c.board()
      .flat()
      .forEach((q) => {
        if (q?.type === 'k' && q.color === c.turn()) ck = q.square;
      });
  handler = o.move
    ? (a, b, k) => {
        const n = new Chess(c.fen());
        let m;
        try {
          m = n.move({ from: a, to: b, promotion: k || 'q' });
        } catch {
          return;
        }
        o.move(m.san, m);
      }
    : null;
  const lg = {};
  if (o.move) for (const m of c.moves({ verbose: true })) (lg[m.from] ??= new Set()).add(m.to);
  B.set({
    fen: c.fen(),
    last: h,
    arrows: o.arrows,
    marks: o.marks,
    good: o.good,
    pick: o.pick,
    check: ck,
    legal: o.move ? (s) => [...(lg[s] || [])] : null,
  });
  const t = $('#turn');
  if (t)
    t.textContent =
      o.turn ??
      (c.isGameOver()
        ? tr('app.game_over')
        : o.move
          ? c.turn() === 'w'
            ? tr('app.your_move_with_white')
            : tr('app.your_move_with_black')
          : c.turn() === 'w'
            ? tr('app.white_to_move')
            : tr('app.black_to_move'));
}
const fb = (cls, h) => {
  const e = $('#fb');
  if (e) {
    delete e.dataset.zug;
    e.className = `fb ${cls}`;
    e.innerHTML = h;
    explainTerms(e);
    if (!calm()) {
      e.animate([{ transform: 'scale(0.86)', opacity: 0.4 }, { transform: 'scale(1.02)' }, { transform: 'none' }], 260);
      e.animate(
        [{ transform: 'translateY(20%) scale(0.86,0.76)' }, { transform: 'scale(0.98,1.05)' }, { transform: 'none' }],
        {
          duration: 340,
          pseudoElement: '::before',
        },
      );
    }
    requestAnimationFrame(() => sicht(e));
  }
};
// On phones the board stays at the top. Brings a message out from under it, or up from below, after the player has done something
let tat = false;
/** A new screen starts at the top. Nothing scrolls until the player does something on it. */
function toTop() {
  tat = false;
  if (scrollY) scrollTo({ top: 0, behavior: 'instant' });
}
for (const x of ['pointerdown', 'keydown']) main.addEventListener(x, () => (tat = true), true);
function sicht(e, bis = e) {
  if (!tat || !e?.isConnected) return;
  const k = $('.stick>div:first-child');
  const fest = k && matchMedia('(max-width:820px)').matches && getComputedStyle(k).position === 'sticky';
  // offsetTop, because a message can still be scaled by its animation
  const o = e.offsetParent.getBoundingClientRect().top + e.offsetTop;
  const rand = fest ? Math.max(0, Math.min(k.getBoundingClientRect().bottom, k.offsetHeight)) + 8 : 8;
  // `bis` can be an empty row without a place on the screen
  const u = Math.max(e.getBoundingClientRect().bottom, bis.getBoundingClientRect().bottom) + 12 - innerHeight;
  const d = o < rand ? o - rand : u > 0 ? Math.min(u, o - rand) : 0;
  if (Math.abs(d) > 2)
    scrollBy({ top: d, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
const FB = '<div class="fb" id="fb" aria-live="polite"></div>';
const movelist = (h, cur) =>
  h
    .map((s, i) => `${i % 2 ? '' : `<b>${i / 2 + 1}.</b>`}<span class="${i === cur ? 'now' : ''}">${de(s)}</span>`)
    .join('');
const setMoves = (h, cur = h.length - 1) => {
  const e = $('#mv');
  if (e) {
    e.innerHTML = movelist(h, cur);
    const n = $('.now', e);
    if (n) e.scrollTop = n.offsetTop - e.offsetTop - 60;
  }
};
const uciArrow = (u) => (u ? [u.slice(0, 4)] : []);
const uciSan = (fen, u) => {
  try {
    return new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san;
  } catch {
    return '';
  }
};

/* ---------- Short purpose of a move ---------- */
function purpose(fen, san) {
  const c = new Chess(fen);
  const me = c.turn();
  const op = me === 'w' ? 'b' : 'w';
  let m;
  const hung = c.attackers(new Chess(fen).move(san).from, op).length;
  try {
    m = c.move(san);
  } catch {
    return '';
  }
  if (san.startsWith('O-O')) return tr('app.castling_brings_the_king_to_safety');
  if (m.captured) return `${tr('app.the_move_captures_on', AKK[m.captured], m.to)}`;
  const hit = c
    .board()
    .flat()
    .filter(
      (q) =>
        q &&
        q.color === op &&
        q.type !== 'k' &&
        c.attackers(q.square, me).includes(m.to) &&
        (VAL[q.type] > VAL[m.piece] || !c.attackers(q.square, op).length),
    )
    .sort((a, b) => VAL[b.type] - VAL[a.type])[0];
  if (c.isCheck())
    return hit
      ? `${tr('app.the_move_gives_check_and_attacks_on', AKK[hit.type], hit.square)}`
      : tr('app.the_move_gives_check');
  if (hit) return `${tr('app.the_move_attacks_on', AKK[hit.type], hit.square)}`;
  if (hung && m.piece !== 'p') return `${tr('app.this_gets_out_of_the_attack', DER[m.piece])}`;
  if (m.piece === 'n' && m.to === 'e5' && me === 'w') return tr('app.the_knight_occupies_the_outpost_on_e5');
  if ('nb'.includes(m.piece) && m.from[1] === (me === 'w' ? '1' : '8')) return tr('app.the_move_develops_a_piece');
  if (m.piece === 'p' && 'cdef'.includes(m.to[0]) && '345'.includes(m.to[1]))
    return tr('app.the_pawn_fights_for_the_center');
  if (
    m.piece === 'r' &&
    !c
      .board()
      .flat()
      .some((q) => q?.type === 'p' && q.color === me && q.square[0] === m.to[0])
  )
    return tr('app.the_rook_gets_to_a_file_without');
  return '';
}
// London System rules of thumb for the player's moves
function rule(fen, san) {
  const c = new Chess(fen);
  const free = !c.attackers('f4', 'b').length;
  const at = (s, t) => {
    const q = c.get(s);
    return q && q.color === 'w' && q.type === t;
  };
  if (c.turn() !== 'w') return '';
  if (san === 'e3' && free && at('c1', 'b') && at('b2', 'p')) return tr('app.now_your_bishop_on_c1_is_locked');
  if (
    san === 'O-O' &&
    at('g3', 'p') &&
    at('g2', 'p') &&
    !c
      .board()
      .flat()
      .some((q) => q?.type === 'p' && q.color === 'w' && q.square[0] === 'h')
  )
    return tr('app.your_rook_leaves_the_h_file_that');
  return '';
}

/* End of a step: save it, show the next buttons */
function endRow(ctx, extra = '') {
  let n = '';
  if (ctx) {
    const i = steps.indexOf(ctx);
    const x = steps[i + 1];
    n = x
      ? `<a class="btn go" href="#u-${x.k}">${tr('app.next', esc(stepName(x.s)))}</a>`
      : `<a class="btn go" href="#start">${tr('app.to_the_camp')}</a>`;
  }
  return `<div class="row">${n}${extra}</div>`;
}
const mark = (ctx) => {
  if (ctx && !['v', 'p'].includes(ctx.s[0]) && !+ctx.s[1]) {
    S.done[doneKey(ctx)] = Date.now();
    save();
  }
};

/* ---------- Lesson ---------- */
function lesson(L, ctx, crumb) {
  const p = stage(L.name, crumb);
  let i = 0;
  const solved = new Set();
  let tries = 0;
  const draw = () => {
    const s = L.s[i];
    const c = s.fen ? new Chess(s.fen) : play(s.m);
    const t = ++tok;
    const q = s.ask && !solved.has(i);
    const last = i === L.s.length - 1;
    p.innerHTML = `<div class="dots">${L.s.map((_, j) => `<i class="${j === i ? 'c' : j < i ? 'y' : ''}"></i>`).join('')}<span>${tr('app.page_of', i + 1, L.s.length)}</span></div><h2>${esc(s.t)}</h2><p style="margin-top:8px">${esc(s.x)}</p>${s.ask ? FB : ''}
    <div class="row"><button type="button" id="bk" ${i ? '' : 'disabled'}>${tr('app.back')}</button>${last ? '' : `<button type="button" class="go" id="nx" ${q ? 'disabled' : ''}>${tr('app.next_2')}</button>`}${q ? `<button type="button" id="sol">${tr('app.show_solution')}</button>` : ''}</div><div id="end"></div>`;
    $('#bk').onclick = () => {
      i--;
      draw();
    };
    if (!last)
      $('#nx').onclick = () => {
        i++;
        draw();
      };
    explainTerms(p);
    if (i || solved.size) requestAnimationFrame(() => sicht($('.dots'), $('.row', p)));
    const fin = () => {
      if (last && !q) {
        mark(ctx);
        $('#end').innerHTML =
          `<p><strong>${tr('app.lesson_complete')}</strong></p>` +
          endRow(ctx, `<button type="button" id="again">${tr('app.once_more')}</button>`);
        $('#again').onclick = () => {
          i = 0;
          solved.clear();
          draw();
        };
      }
    };
    if (!q) {
      show(c, { arrows: s.a, marks: s.h });
      if (s.ask) fb('ok', `<p>${esc(s.ask.y)}</p>`);
      return fin();
    }
    fb('', `<p>${tr('app.make_your_move_on_the_board')}</p>`);
    const good = (san) => {
      c.move(san);
      solved.add(i);
      show(c);
      fb('ok', `<p>${esc(s.ask.y)}</p>`);
      $('#sol').remove();
      if (last) {
        mark(ctx);
        $('#end').innerHTML = `<p><strong>${tr('app.lesson_complete')}</strong></p>${endRow(ctx)}`;
      } else {
        $('#nx').disabled = false;
      }
      requestAnimationFrame(() => sicht($('#fb'), $('.row', p)));
    };
    const ask = () =>
      show(c, {
        arrows: s.a,
        marks: s.h,
        move: async (san) => {
          if (!alive(t)) return;
          if (s.ask.ok.includes(san)) return good(san);
          const a = s.ask.alt?.[san];
          const b = s.ask.bad?.[san];
          ask();
          if (a || b) return fb(b ? 'no' : '', `<p><strong>${de(san)}</strong>: ${esc(b || a)}</p>`);
          $('#turn').textContent = tr('app.checking_your_move');
          const move = ++tries;
          const verdict = await C.pruef(s.fen ? new Chess(s.fen) : play(s.m), san, { ms: 300 });
          if (!alive(t) || move !== tries || solved.has(i)) return;
          $('#turn').textContent = tr('app.your_move_with_white');
          fb(
            verdict.schlecht ? 'no' : '',
            `<p><strong>${de(san)}</strong>: ${verdict.text}</p><p>${tr('app.that_is_not_the_move_we_are')} ${esc(s.ask.n)}</p>`,
          );
        },
      });
    ask();
    $('#sol').onclick = () => good(s.ask.ok[0]);
  };
  draw();
}

/* ---------- Line: learn it, then play it from memory ---------- */
const BOX = [0, 1, 3, 7, 14, 30];
const SETUP = {
  d4: 'setup.d4',
  Bf4: 'setup.Bf4',
  e3: 'setup.e3',
  Nf3: 'setup.Nf3',
  Bd3: 'setup.Bd3',
  c3: 'setup.c3',
  Nbd2: 'setup.Nbd2',
  Nd2: 'setup.Nbd2',
  h3: 'setup.h3',
};
const later = (d) => (d <= 0 ? tr('day.today') : d === 1 ? tr('day.tomorrow') : tr('day.in', d));
function variant(L, ctx, crumb, mode, after, hidden) {
  const p = stage(hidden ? tr('app.which_line_is_coming') : L.name, crumb);
  const M = mvs(L);
  mode ??= S.lines[L.id]?.ok ? 'drill' : 'learn';
  const c = new Chess();
  let i = 0;
  let err = 0;
  let miss = 0;
  const t = ++tok;
  p.className = 'ff';
  p.innerHTML =
    (hidden
      ? ''
      : `<p>${mode === 'learn' ? esc(L.idea) : tr('app.play_the_line_without_help_i_will')}</p><div class="row"><button type="button" id="mL" aria-pressed="${mode === 'learn'}">${tr('app.learn')}</button><button type="button" id="mD" aria-pressed="${mode === 'drill'}">${tr('app.from_memory')}</button></div>`) +
    FB +
    `<div class="moves" id="mv"></div><div class="row" id="ac"><button type="button" id="tip">${tr('app.ask_me_something')}</button></div><div id="end"></div>`;

  if (!hidden) {
    $('#mL').onclick = () => variant(L, ctx, crumb, 'learn');
    $('#mD').onclick = () => variant(L, ctx, crumb, 'drill');
    $(mode === 'learn' ? '#mL' : '#mD').classList.add('go');
  }
  if (mode === 'learn') $('#tip').hidden = true;
  let note = '';
  const next = async () => {
    if (!alive(t)) return;
    setMoves(c.history());
    if (i >= M.length) return finish();
    const [san, why] = M[i];
    if (i % 2) {
      show(c);
      await sleep(i < 4 ? 380 : 560);
      if (!alive(t)) return;
      c.move(san);
      i++;
      if (mode === 'learn' && why) note += `<p><strong>${num(i - 1, san)}</strong> ${esc(why)}</p>`;
      return next();
    }
    miss = 0;
    const m = new Chess(c.fen()).move(san);
    const ar = [m.from + m.to];
    if (mode === 'learn') {
      const w = why
        ? `<p><strong>${num(i, san)}</strong> ${esc(why)}</p>`
        : `<p>${purposeOf(c, san) ? tr('app.next_move_of_the_line', num(i, san), purposeOf(c, san)) : tr('app.next_move_plain', num(i, san))}</p>`;
      fb('', `${note + w}<p>${tr('app.move_along_the_arrow')}</p>`);
      note = '';
    } else fb(note ? 'ok' : '', note || `<p>${tr('app.how_does_it_continue')}</p>`);
    note = '';
    const wait = (arrows, marks) =>
      show(c, {
        arrows,
        marks,
        move: async (x, _mm) => {
          if (!alive(t)) return;
          if (x === san) {
            c.move(san);
            if (mode === 'drill')
              note = `<p>${tr('app.is_right', num(i, san), why && (miss || hidden) ? ` ${esc(why)}` : '')}</p>`;
            i++;
            return next();
          }
          const early = M.some(([z], j) => j > i && j % 2 === 0 && z === x);
          const hint = ALT[c.history().join(' ')]?.[x] || rule(c.fen(), x);
          const n = i;
          wait(mode === 'learn' || miss > 1 ? ar : []);
          $('#turn').textContent = tr('app.checking_your_move');
          const z = await C.pruef(play(c.history().join(' ')), x, { ms: 450 });
          if (!alive(t) || i !== n) return;
          $('#turn').textContent = tr('app.your_move_with_white');
          const say = hint ? esc(hint) : early && !z.schlecht ? `${tr('app.this_move_comes_too_but_later')}` : '';
          if (mode === 'learn') {
            fb(
              z.schlecht ? 'no' : '',
              `<p>${tr('app.the_move_now_is', de(x), say || (z.schlecht ? z.text : tr('app.playable_but_not_part_of_this_line')), de(san))}</p>`,
            );
            return wait(ar);
          }
          if (!z.schlecht && Eng.kind === 'sf')
            return fb('', `<p>${tr('app.this_does_not_count_as_a_mistake', de(x), say || tr('app.playable'))}</p>`);
          if (!miss) err++;
          miss++;
          fb(
            'no',
            `<p>${tr('app.is_not_good_here', de(x), say || z.text, miss > 1 ? `${tr('app.the_right_move_is', de(san), esc(why || ''))}` : tr('app.try_again'))}</p>`,
          );
          wait(miss > 1 ? ar : []);
        },
      });
    wait(mode === 'learn' ? ar : []);
    const [pq, pa] = C.probe(c, false, san);
    // The setup moves have their own questions, because every piece still stands at home at the start
    const setup = i < 14 && SETUP[san] ? tr(SETUP[san]) : null;
    const n0 = i;
    const cost = () => {
      if (!miss) {
        err++;
        miss = 1;
      }
    };
    if (mode === 'drill')
      C.ladder(
        $('#tip'),
        [
          () => `<p>${esc(setup ?? pq)}</p><p class="cost">${tr('app.this_question_is_free_more_help_counts')}</p>`,
          ...(setup
            ? []
            : [
                () => {
                  cost();
                  return `<p>${esc(pa)}</p><p>${esc(C.theme(c, san))}</p>`;
                },
              ]),
          () => {
            cost();
            wait([], [m.from]);
            return `<p>${tr('app.the_piece_to_move_is_it_is', WHO[m.piece])}</p>`;
          },
          () => {
            cost();
            miss = 2;
            wait(ar);
            return `<p><strong>${num(i, san)}</strong> ${esc(why || tr('app.this_move_is_part_of_the_setup'))}</p>`;
          },
        ],
        (h) => {
          if (alive(t) && i === n0) fb('', h);
        },
      );
  };
  const finish = () => {
    show(c, { turn: tr('app.end_of_the_line') });
    $('#ac').remove();
    if (mode === 'learn') {
      fb('ok', `${note}<p>${tr('app.line_learned_now_play_it_without_arrows')}</p>`);
      $('#end').innerHTML =
        `<div class="row"><button type="button" class="go" id="dr">${tr('app.now_from_memory')}</button><a class="btn" href="#s-${L.id}">${tr('app.play_on_from_here')}</a></div>`;
      $('#dr').onclick = () => variant(L, ctx, crumb, 'drill');
      return;
    }
    const o = S.lines[L.id] || { box: 0 };
    const box = err === 0 ? Math.min(5, o.box + (o.ok && o.due > Date.now() ? 0 : 1)) : 1;
    const ok = o.ok || err <= 1;
    const nb = err === 0 ? Math.max(1, box) : 1;
    S.lines[L.id] = { box: nb, ok, t: Date.now(), due: Date.now() + BOX[nb] * DAY };
    save();
    if (after) return after(L, err);
    fb(
      err > 1 ? 'no' : 'ok',
      err === 0
        ? `<p>${tr('app.no_mistakes_review', later(BOX[nb]))}</p>`
        : err === 1
          ? `<p>${tr('app.passed_with_one_mistake_review_tomorrow')}</p>`
          : `<p>${tr('app.mistakes_you_may_make_one_at_most', err)}</p>`,
    );
    $('#end').innerHTML =
      `<p>${tr('app.the_plan', esc(L.idea))}</p>` +
      endRow(
        ctx,
        `<button type="button" id="again">${tr('app.once_more')}</button><a class="btn" href="#s-${L.id}">${tr('app.play_on_from_here')}</a>${ctx ? '' : `<a class="btn" href="#varianten">${tr('app.all_lines')}</a>`}`,
      );
    if (err > 1) $('#end .go')?.classList.remove('go');
    $('#again').onclick = () => variant(L, ctx, crumb, 'drill');
  };
  next();
}
function mix(ctx, crumb, n = 5, pool) {
  const known = LINES.filter((l) => S.lines[l.id]?.ok);
  pool ??= [...(known.length >= n ? known : LINES.filter((l) => l.k === 'rep'))]
    .sort(() => Math.random() - 0.5)
    .slice(0, n);
  const res = [];
  let j = 0;
  const run = () =>
    variant(
      pool[j],
      null,
      `${crumb ? `${crumb} · ` : ''}${tr('app.line_of', j + 1, pool.length)}`,
      'drill',
      (L, e) => {
        res.push([L, e]);
        fb(
          e ? 'no' : 'ok',
          `<p><strong>${esc(L.name)}</strong>: ${e ? tr('mistakes', e) : tr('mistakes.none')}.</p><p>${esc(L.idea)}</p>`,
        );
        j++;
        if (j < pool.length) {
          $('#end').innerHTML =
            `<div class="row"><button type="button" class="go" id="n">${tr('app.next_line')}</button></div>`;
          $('#n').onclick = run;
        } else {
          mark(ctx);
          const f = res.filter((r) => !r[1]).length;
          $('#end').innerHTML =
            `<h2>${tr('app.of_without_a_mistake', f, res.length)}</h2><ul>${res.map(([l, e]) => `<li><a href="#v-${l.id}">${esc(l.name)}</a>: ${e ? tr('mistakes', e) : tr('mistakes.none')}</li>`).join('')}</ul>` +
            endRow(
              ctx,
              ctx
                ? ''
                : `<button type="button" id="again">${tr('app.new_mix')}</button><a class="btn" href="#varianten">${tr('app.all_lines')}</a>`,
            );
          const a = $('#again');
          if (a) a.onclick = () => mix(null, '', n);
        }
      },
      true,
    );
  run();
}

/* ---------- Tactics ---------- */
const SEEN = (id) => Date.now() - (S.done[`z:${id}`] || 0) < DAY / 2; // The solution was already shown today
function solver(id, on) {
  // on(ok, text) after the solution; ok = at the first try and without help
  const [fen, sol, , last] = P[id];
  const M = sol.split(' ');
  const c = new Chess(fen);
  const t = ++tok;
  let i = 0;
  let hilf = false;
  let falsch = 0;
  const vorher = SEEN(id);
  const lastMv = [last.slice(0, 2), last.slice(2, 4)];
  fb('', `<p>${tr('app.white_to_move_and_win_find_the')}</p>`);
  const next = (ar = [], mk) =>
    show(c, {
      last: i ? undefined : lastMv,
      arrows: ar,
      marks: mk,
      move: async (x) => {
        if (!alive(t)) return;
        const g = new Chess(c.fen());
        g.move(x);
        if (x !== M[i] && !g.isCheckmate()) {
          const f = c.fen();
          const nr = ++falsch;
          const h = `<p>${tr('app.it_is_not', de(x), esc(PUZ[id][0]))}</p>`;
          fb('no', h);
          $('#fb').dataset.zug = x; // The reason follows below as soon as the engine has it
          next();
          const z = await C.pruef(new Chess(f), x, { ms: 400 });
          if (alive(t) && nr === falsch && c.fen() === f && $('#fb')?.dataset.zug === x)
            fb('no', `${h}<p>${z.schlecht ? z.text : tr('app.the_move_is_not_bad_but_there')}</p>`);
          return;
        }
        c.move(x);
        i++;
        if (i >= M.length || g.isCheckmate()) {
          show(c, { turn: tr('app.solved') });
          return on(
            !hilf && !falsch && !vorher,
            hilf
              ? tr('app.done_with_help')
              : falsch
                ? tr('puzzle.after_tries', falsch)
                : vorher
                  ? tr('app.done_you_had_already_seen_the_solution')
                  : tr('app.solved_2'),
          );
        }
        fb('ok', `<p>${tr('app.is_correct_go_on', de(x))}</p>`);
        show(c);
        await sleep(480);
        if (!alive(t)) return;
        c.move(M[i++]);
        next();
        hint();
      },
    });
  const hint = () => {
    const b = $('#tip');
    if (!b || i >= M.length) return;
    const m = new Chess(c.fen()).move(M[i]);
    const n = i;
    const [q, a] = C.probe(c, true);
    C.ladder(
      b,
      [
        () => `<p>${esc(q)}</p>`,
        () => {
          hilf = true;
          return `<p>${esc(a)}</p><p>${esc(C.theme(c, M[i]))}</p>`;
        },
        () => `<p>${esc(n ? `${tr('app.the_idea_stays_the_same')} ` : '')}${esc(PUZ[id][0])}</p>`,
        () => {
          next([], [m.from]);
          return `<p>${tr('app.the_piece_to_move_is_it_is', WHO[m.piece])}</p>`;
        },
        () => {
          S.done[`z:${id}`] = Date.now();
          save();
          next([m.from + m.to]);
          return `<p>${tr('app.the_move_is_play_it_yourself', de(M[i]))}</p>`;
        },
      ],
      (h) => {
        if (alive(t) && i === n) fb('', h);
      },
    );
  };
  next();
  hint();
  return {
    sol() {
      hilf = true;
      S.done[`z:${id}`] = Date.now();
      save();
      const m = new Chess(c.fen()).move(M[i]);
      fb('', `<p>${tr('app.the_move_is_play_it_yourself', de(M[i]))}</p>`);
      next([m.from + m.to]);
    },
  };
}
const puzEnd = (id) =>
  `<p>${esc(PUZ[id][1])}</p><p>${tr('app.solution', P[id][1].split(' ').map(de).join(' '))} <a href="https://lichess.org/training/${id}">${tr('app.puzzle_on_lichess', id)}</a>${tr('app.rating', P[id][2])}</p>`;
function puzzles(key, ctx, crumb) {
  const s = SETS[key];
  const p = stage(s.name, crumb);
  const res = s.ids.map((i) => S.puz[i]);
  let j = Math.max(
    0,
    s.ids.findIndex((i) => !S.puz[i]),
  );
  if (s.ids.every((i) => S.puz[i])) res.fill(undefined);
  const draw = () => {
    const id = s.ids[j];
    p.innerHTML = `<div class="dots" aria-hidden="true">${s.ids.map((_, k) => `<i class="${k === j ? 'c' : res[k] ? (res[k].ok ? 'y' : 'n') : ''}"></i>`).join('')}</div><p>${tr('app.puzzle_of', j + 1, s.ids.length)}</p>${FB}<div class="row" id="ac"><button type="button" id="tip">${tr('app.ask_me_something')}</button><button type="button" id="sol">${tr('app.show_solution')}</button></div><div id="end"></div>`;
    const h = solver(id, (ok, wie) => {
      const o = S.puz[id];
      res[j] = { ok, t: Date.now() };
      S.puz[id] = { ok: ok || !!o?.ok, t: Date.now() };
      save();
      fb('ok', `<p><strong>${wie}</strong></p>${puzEnd(id)}`);
      $('#ac').remove();
      if (j < s.ids.length - 1) {
        $('#end').innerHTML =
          `<div class="row"><button type="button" class="go" id="n">${tr('app.next_puzzle')}</button></div>`;
        $('#n').onclick = () => {
          j++;
          draw();
        };
      } else {
        const n = res.filter((r) => r?.ok).length;
        $('#end').innerHTML =
          `<h2>${tr('app.of_solved_on_the_first_try', n, s.ids.length)}</h2>` +
          endRow(
            ctx,
            `<button type="button" id="again">${tr('app.repeat_the_set')}</button>` +
              (ctx ? '' : `<a class="btn" href="#taktik">${tr('app.all_sets')}</a>`),
          );
        $('#again').onclick = () => {
          res.fill(undefined);
          j = 0;
          draw();
        };
      }
    });
    $('#sol').onclick = h.sol;
  };
  draw();
}

/* ---------- Quiz ---------- */
function quiz(Q, ctx, crumb) {
  const p = stage(Q.name, crumb);
  let j = 0;
  let ok = 0;
  const draw = () => {
    const q = Q.q[j];
    tok++;
    show(q.fen ? new Chess(q.fen) : play(q.m));
    p.innerHTML = `<p>${tr('app.question_of', j + 1, Q.q.length)}</p><h2>${esc(q.x)}</h2><div class="opts">${q.o.map((o, k) => `<button type="button" data-k="${k}">${esc(o)}</button>`).join('')}</div>${FB}<div id="end"></div>`;
    $('#fb').hidden = true;
    requestAnimationFrame(() => sicht($('h2', p), $('.opts', p)));
    $('.opts').onclick = (e) => {
      const k = e.target.dataset.k;
      if (k == null || $('.opts .y')) return;
      const r = +k === q.a;
      ok += r;
      $(`[data-k="${q.a}"]`).classList.add('y');
      if (!r) e.target.classList.add('n');
      $('#fb').hidden = false;
      fb(r ? 'ok' : 'no', `<p><strong>${r ? tr('app.correct') : tr('app.not_quite')}</strong> ${esc(q.w)}</p>`);
      if (++j < Q.q.length) {
        $('#end').innerHTML =
          `<div class="row"><button type="button" class="go" id="n">${tr('app.next_question')}</button></div>`;
        $('#n').onclick = draw;
      } else {
        const need = Math.ceil(Q.q.length * 0.7);
        const pass = ok >= need;
        if (pass) mark(ctx);
        $('#end').innerHTML =
          `<h2>${tr('app.of_correct', ok, Q.q.length)}</h2><p>${pass ? tr('app.passed') : `${tr('app.you_need_correct_answers_to_pass_read', need)}`}</p>` +
          endRow(ctx, `<button type="button" id="again">${tr('app.once_more')}</button>`);
        $('#again').onclick = () => {
          j = ok = 0;
          draw();
        };
      }
    };
  };
  draw();
}

/* ---------- Master game ---------- */
function master(G, ctx, crumb) {
  const p = stage(G.name, crumb);
  const M = G.pgn.split(' ');
  const c = new Chess();
  let i = 0;
  let pts = 0;
  let max = 0;
  const t = ++tok;
  p.innerHTML = `<p>${esc(G.sub)}</p>${FB}<div class="row" id="ac"><button type="button" id="tip" hidden>${tr('app.hint')}</button><button type="button" id="sol" hidden>${tr('app.show_the_move')}</button></div><p id="sc"></p><div class="moves" id="mv"></div><div id="end"></div>`;
  const start = (G.from - 1) * 2;
  fb('', `<p>${esc(G.intro)}</p><p>${tr('app.the_opening_plays_itself')}</p>`);
  const why = (n) => (G.n[n] ? ` ${esc(G.n[n])}` : '');
  const next = async () => {
    if (!alive(t)) return;
    setMoves(M.slice(0, i));
    $('#sc').textContent = max ? `${tr('app.of_points', pts, max)}` : '';
    if (i >= M.length) return fin();
    if (i < start || i % 2) {
      show(c);
      await sleep(i < start ? 420 : 650);
      if (!alive(t)) return;
      c.move(M[i++]);
      return next();
    }
    let tries = 0;
    const n = i;
    const s = M[i];
    const mv = new Chess(c.fen()).move(s);
    max += 2;
    $('#tip').hidden = $('#sol').hidden = false;
    if (i === start) fb('', `<p>${esc(G.intro)}</p><p>${tr('app.your_turn_what_does_white_play')}</p>`);
    const res = (pt, h) => {
      if (!alive(t) || i !== n) return;
      pts += pt;
      c.move(s);
      i++;
      fb('ok', h);
      show(c);
      next();
    };
    const wait = (ar) =>
      show(c, {
        arrows: ar,
        move: async (x) => {
          if (!alive(t) || i !== n) return;
          if (x === s)
            return res(
              tries ? 1 : 2,
              `<p><strong>${num(n, s)}</strong> ${tries ? tr('app.found_it') : tr('app.just_like_in_the_game')}${why(n + 1)}</p>`,
            );
          wait([]);
          $('#turn').textContent = tr('app.checking_your_move');
          const z = await C.pruef(play(c.history().join(' ')), x, { ms: 450 });
          if (!alive(t) || i !== n) return;
          $('#turn').textContent = tr('app.your_move_with_white');
          const w =
            z.s === 'grob'
              ? tr('app.is_a_blunder')
              : z.s === 'fehler'
                ? tr('app.is_a_mistake')
                : z.schlecht
                  ? tr('app.is_weaker')
                  : z.s === 'spiel'
                    ? tr('app.is_playable')
                    : tr('app.is_strong_too');
          tries++;
          if (tries > 1)
            return res(
              !z.schlecht && z.s !== 'spiel' ? 1 : 0,
              `<p>${tr('app.the_game_continued', de(x), w, num(n, s), why(n + 1) || '.')}</p>`,
            );
          fb(
            z.schlecht ? 'no' : '',
            `<p>${tr('app.but_it_was_not_played_one_more', de(x), w, z.schlecht ? ` ${z.text}` : '')}</p>`,
          );
        },
      });
    wait([]);
    $('#tip').onclick = () => {
      if (i !== n) return;
      tries = Math.max(tries, 1);
      fb('', `<p>${tr('app.the_piece_to_move_is', WHO[mv.piece], s === 'O-O' ? ` ${tr('castling')}` : '')}</p>`);
    };
    $('#sol').onclick = () => res(0, `<p>${tr('app.in_the_game', num(n, s), why(n + 1) || '.')}</p>`);
  };
  const fin = () => {
    mark(ctx);
    $('#ac').remove();
    show(c, { turn: '1–0' });
    $('#sc').textContent = '';
    let k = M.length;
    const go = (n) => {
      k = Math.max(0, Math.min(M.length, n));
      show(play(M.slice(0, k).join(' ')), { turn: k === M.length ? '1–0' : undefined });
      setMoves(M, k - 1);
      if (G.n[k]) fb('', `<p><strong>${num(k - 1, M[k - 1])}</strong> ${esc(G.n[k])}</p>`);
    };
    $('#end').innerHTML =
      `<h2>${tr('app.of_points', pts, max)}</h2><p>${tr('app.you_get_two_points_for_the_game')}</p><div class="row"><button type="button" id="b0" aria-label="${tr('app.one_move_back')}">${tr('app.back_2')}</button><button type="button" id="b1" aria-label="${tr('app.one_move_forward')}">${tr('app.forward')}</button></div>` +
      endRow(ctx, `<button type="button" id="again">${tr('app.guess_again')}</button>`);
    $('#b0').onclick = () => go(k - 1);
    $('#b1').onclick = () => go(k + 1);
    $('#again').onclick = () => master(G, ctx, crumb);
  };
  next();
}

/* ---------- Sparring ---------- */
const LV = [
  [tr('app.beginner'), 0, 1, 0.3],
  [tr('app.casual_player'), 1, 3, 0.08],
  [tr('app.club_player'), 5, 6, 0],
  [tr('app.strong'), 11, 10, 0],
  [tr('app.full_strength'), 20, 15, 0],
];
const evalTxt = (cp) => {
  const a = Math.abs(cp);
  const w = cp > 0 ? 'white' : 'black';
  if (a > 9000) return tr(`eval.mate_${w}`, Math.ceil((10000 - a) / 2 || 1));
  return `${a < 40 ? tr('eval.equal') : tr(`eval.${w}${a < 120 ? '_slightly' : a < 300 ? '_clearly' : '_winning'}`)} (${cp > 0 ? '+' : cp < 0 ? '−' : ''}${zahlwort(a / 100, 1)})`;
};
function spar(start, ctx, crumb, lvl, resume) {
  const Ln = line(start);
  const Q = sit(start);
  const Z =
    SPAR.find((s) => s.id === start) ||
    (Q
      ? { id: Q.id, name: Q.t, m: sitMoves(Q), plan: Q.w }
      : Ln
        ? {
            id: Ln.id,
            name: `${Ln.name} ${tr('app.final_position')}`,
            m: mvs(Ln)
              .map((x) => x[0])
              .join(' '),
            plan:
              Ln.id === 'f3'
                ? tr('app.the_black_king_is_exposed_bring_the')
                : Ln.k === 'falle'
                  ? tr('app.the_trap_worked_now_you_have_to')
                  : `${tr('app.play_the_position_to_the_end')} ${Ln.idea}`,
          }
        : SPAR[0]);
  const p = stage(ctx ? stepName(ctx.s) : tr('app.sparring'), crumb);
  let level = lvl ?? (S.set.t ? S.set.level : 0);
  const c = resume ? play(resume) : play(Z.m);
  let log = [];
  let undone = []; // Mistakes that the player took back
  let t = ++tok;
  let evN = null;
  let over = false;
  let busy = false;
  let summe = false;
  const n0 = Z.m ? Z.m.split(' ').length : 0;
  $('#under').innerHTML =
    `<div class="bar" id="ebar" role="img" aria-label="${tr('app.evaluation')}"><i style="width:50%"></i></div><p class="crumb" id="ev" style="margin-top:4px"></p>`;
  p.className = 'ff';
  p.innerHTML = `<p>${esc(Z.plan || tr('app.play_your_london_system_at_first_black'))}</p>
  <fieldset class="levels" id="lv"><legend>${tr('app.how_strong_should_black_be')}</legend>${LV.map((l, i) => `<button type="button" data-level="${i}" aria-pressed="${i === level}">${l[0]}</button>`).join('')}</fieldset>${FB}<div class="moves" id="mv"></div>
  <div class="row" id="ac"><button type="button" id="tip">${tr('app.ask_me_something')}</button><button type="button" id="un">${tr('app.take_back')}</button><button type="button" id="rs">${tr('app.resign')}</button></div><div id="end"></div>
  <label for="ss">${tr('app.starting_position')}</label><select id="ss">${(SPAR.includes(Z) ? SPAR : [Z, ...SPAR]).map((s) => `<option value="${s.id}" ${s === Z ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
  <label class="sw"><input type="checkbox" id="co" ${S.set.coach ? 'checked' : ''}>${tr('app.coach_comments_on_every_move')}</label><p class="crumb">${tr('app.the_bar_below_the_board')}</p><div class="row"><button type="button" id="nw">${tr('app.new_game')}</button></div>`;

  const keep = () => {
    try {
      sessionStorage.setItem('london-spar', JSON.stringify({ id: Z.id, h: c.history().join(' '), level }));
    } catch {}
  };
  const cfg = () => {
    S.set = { t: Date.now(), level, coach: $('#co').checked };
    save();
  };
  $('#ss').onchange = (e) => spar(e.target.value, ctx, crumb, level);
  $('#lv').onclick = (e) => {
    const chosen = e.target.closest('button');
    if (!chosen) return;
    level = +chosen.dataset.level;
    for (const b of $('#lv').querySelectorAll('button')) b.setAttribute('aria-pressed', b === chosen);
    cfg();
  };
  $('#co').onchange = () => {
    cfg();
    $('#ebar').hidden = $('#ev').hidden = !S.set.coach;
  };
  $('#nw').onclick = () => spar(Z.id, ctx, crumb, level);
  $('#ebar').hidden = $('#ev').hidden = !S.set.coach;
  const bar = (cp) => {
    const e = $('#ebar');
    if (e) {
      e.firstChild.style.width = `${50 + 50 * (2 / (1 + Math.exp(-cp / 350)) - 1)}%`;
      e.setAttribute('aria-label', evalTxt(cp));
      $('#ev').textContent = evalTxt(cp);
    }
  };
  let slip = null; // Evaluation after a bad move by White: did Black punish it?
  const look = () => {
    const f = c.fen();
    const k = t;
    const after = slip;
    slip = null;
    evN = Eng.analyse(f, { ms: 700 }).then((r) => ({ ...r, f }));
    evN.then((r) => {
      if (!alive(k) || c.fen() !== f) return;
      bar(r.cp);
      if (after !== null && r.cp - after > 130 && S.set.coach)
        $('#fb')?.insertAdjacentHTML('beforeend', `<p><strong>${tr('app.black_did_not_see_it')}</strong></p>`);
    });
  };
  const reply = async () => {
    const h = c.history();
    if (!Z.m) {
      const L = LINES.filter(
        (l) => l.k === 'rep' && l.mv.length > h.length && h.every((x, i) => l.mv[i].split('|')[0] === x),
      );
      if (L.length) {
        await sleep(350);
        // The first game of the camp is about the setup, so Black starts with the most common reply
        const calm = ctx && ctx.d === 0 && !S.done[doneKey(ctx)] ? L.filter((l) => /^d5/.test(l.mv[1])) : [];
        return pick(calm.length ? calm : L).mv[h.length].split('|')[0];
      }
    }
    const [, skill, depth, rnd] = LV[level];
    if (Math.random() < rnd) {
      const all = c.moves();
      await sleep(300);
      return pick(all);
    }
    const [r] = await Promise.all([Eng.analyse(c.fen(), { skill, depth, ms: level === 4 ? 900 : 400 }), sleep(350)]);
    return uciSan(c.fen(), r.best);
  };
  const mine = async (x) => {
    if (busy || over) return;
    busy = true;
    const k = t;
    const f = c.fen();
    const pre = evN;
    const ply = c.history().length;
    const book = LINES.find(
      (l) =>
        l.mv.length > ply && c.history().every((y, i) => l.mv[i].split('|')[0] === y) && l.mv[ply].split('|')[0] === x,
    );
    c.move(x);
    $('#tip').disabled = true;
    $('#lv').hidden = true;
    show(c, { turn: tr('app.black_is_thinking') });
    setMoves(c.history());
    $('#end').innerHTML = '';
    keep();
    const a = await pre;
    if (!alive(k)) return;
    const z = await C.pruef(play(c.history().slice(0, -1).join(' ')), x, { a });
    if (!alive(k)) return;
    const bad = !book && z.schlecht;
    const hint = book || z.fest ? '' : ALT[c.history().slice(0, -1).join(' ')]?.[x] || rule(f, x);
    const name = book ? tr('app.repertoire_move') : hint && !bad ? tr('app.playable_2') : z.g;
    const cl = book ? 'ok' : hint && !bad ? '' : z.cl;
    log.push({
      ply,
      x,
      s: bad ? z.s : '',
      loss: bad ? Math.max(1, z.l) : 0,
      l: book ? 0 : z.l,
      bs: z.bs,
      best: z.best,
      f,
      g: name,
      pn: z.text,
      gain: z.gain,
      cp0: z.vor,
      cp1: z.nach,
    });
    // Many small losses together make a bad position: mention it once per game
    const drift =
      !bad &&
      !summe &&
      z.nach <= -80 &&
      log[0].cp0 > -40 &&
      !log.some((q) => q.loss) &&
      log.reduce((q, o) => q + o.l, 0) >= 80
        ? log.reduce((q, o) => (o.l > q.l ? o : q))
        : null;
    if (drift) summe = true;
    const mehr = z.gain && z.text.includes(z.gain) ? '' : z.gain;
    const text = (now) =>
      book
        ? esc(book.mv[ply].split('|')[1] || '') || (z.schlecht ? '' : z.text)
        : bad
          ? `${hint ? `${esc(hint)} ` : ''}${z.text} ${now && z.erst && now !== z.erst && z.text.includes(de(z.erst)) ? `${tr('app.black_played_instead', de(now))} ` : ''}${z.bs ? `${tr('app.was_stronger', de(z.bs), mehr)}` : ''}`
          : (hint ? esc(hint) : z.text) +
            (z.s === 'spiel' && (z.l >= 45 || z.key === 'explain.black_replies') && z.bs
              ? ` ${tr('app.was_slightly_stronger', de(z.bs), mehr)}`
              : '');
    const paint = (now) =>
      fb(
        cl,
        `<p><strong>${num(ply, x)}${z.kurz && !hint && !book ? '' : ` ${name}.`}</strong> ${text(now)}</p>${drift ? `<p>${tr('app.several_small_inaccuracies_have_added_up_and', drift.ply === ply ? '' : ` ${tr('app.cost_you_the_most_was_stronger', num(drift.ply, drift.x), de(drift.bs), drift.gain)}`)}</p>` : ''}${bad && ['fehler', 'grob'].includes(z.s) ? `<p class="zur">${tr('app.you_may_take_the_move_back')}</p>` : ''}`,
      );
    if (S.set.coach) {
      paint();
      sicht($('#fb'), $('#fb')); // A long comment must not run out of a small screen
      if (!c.isGameOver()) bar(z.nach);
    }
    if (c.isGameOver()) return end();
    const r = await reply();
    if (!alive(k)) return;
    if (r) c.move(r);
    if (S.set.coach && bad && !c.isGameOver()) paint(r);
    slip = bad ? z.nach : null;
    busy = false;
    turn();
  };
  const turn = async () => {
    setMoves(c.history());
    keep();
    if (c.isGameOver()) return end();
    if (c.turn() === 'b') {
      const k = t;
      busy = true;
      $('#tip').disabled = true;
      show(c, { turn: tr('app.black_is_thinking') });
      const r = await reply();
      if (!alive(k)) return;
      if (r) c.move(r);
      busy = false;
      return turn();
    }
    look();
    show(c, { move: mine });
    hint();
  };
  const end = (res) => {
    over = true;
    busy = false;
    try {
      sessionStorage.removeItem('london-spar');
    } catch {}
    const own = log.length;
    const r =
      res ||
      (c.isCheckmate()
        ? c.turn() === 'b'
          ? tr('app.checkmate_you_won')
          : tr('app.checkmate_black_won')
        : tr('app.draw'));
    show(c, { turn: r });
    if (c.isGameOver()) {
      const won = c.isCheckmate() ? (c.turn() === 'b' ? 'white' : 'black') : '';
      bar(won ? (won === 'white' ? 9999 : -9999) : 0);
      $('#ev').textContent = tr(won ? `app.${won}_has_won` : 'app.game_drawn');
    }
    $('#ac').hidden = true;
    $('#fb .zur')?.remove();
    const fe = log.some((l) => l.loss);
    undone = undone.filter((u, i) => undone.findIndex((v) => v.f === u.f && v.x === u.x) === i).slice(-4);
    // The worst moves first in the choice, then in the order of the game. The others follow behind a button.
    const weight = (l) => ({ grob: 2e4, fehler: 1e4 })[l.s] ?? 0;
    const all = log
      .filter((l) => (fe ? l.loss > 0 : summe && l.l >= 40))
      .sort((a, b) => weight(b) + b.l - weight(a) - a.l);
    const inOrder = (L) => L.sort((a, b) => a.ply - b.ply);
    const w = inOrder(all.slice(0, 6));
    const others = inOrder(all.slice(6));
    const show2 = [...w, ...undone, ...others];
    const buttons = (L, from) =>
      `<div class="row">${L.map((l, i) => `<button type="button" data-w="${from + i}">${num(l.ply, l.x)} (${l.g})</button>`).join('')}</div>`;
    // Why is it a draw, and was that good or bad for White?
    const last = log.at(-1)?.cp0 ?? 0;
    const drawn =
      c.isGameOver() && !c.isCheckmate()
        ? `<p>${tr(c.isStalemate() ? 'app.draw_by_stalemate' : c.isThreefoldRepetition() ? 'app.draw_by_repetition' : c.isInsufficientMaterial() ? 'app.draw_by_material' : 'app.draw_by_fifty_moves')} ${last <= -150 ? tr('app.the_draw_saved_you') : last >= 150 ? tr('app.the_draw_cost_you') : ''}</p>`
        : '';
    if (own >= 10 || c.isGameOver()) mark(ctx);
    $('#end').innerHTML =
      `<h2>${esc(r)}</h2>${drawn}<p>${tr('app.you_played_moves_of_them_without_a', own, log.filter((l) => !l.loss).length, w.length ? (fe ? '' : `${tr('app.no_single_big_mistake_but_several_small')} `) + tr('app.these_moments_deserve_a_second_look') : own ? tr('app.no_serious_mistake_well_done') : '')}</p>${w.length ? buttons(w, 0) : ''}${others.length ? `<details><summary>${tr('app.show_the_other_moves', others.length)}</summary>${buttons(others, w.length + undone.length)}</details>` : ''}${undone.length ? `<p>${tr('app.taken_back')}</p>${buttons(undone, w.length)}` : ''}${ctx && own < 10 && !c.isGameOver() ? `<p>${tr('app.for_the_day_plan_you_need_to')}</p>` : ''}` +
      endRow(ctx, `<button type="button" id="cp">${tr('app.copy_pgn')}</button>`);
    $('#end').onclick = async (e) => {
      const l = show2[e.target.dataset.w];
      if (l) {
        show(new Chess(l.f), { arrows: uciArrow(l.best), turn: `${tr('app.position_before')} ${num(l.ply, l.x)}` });
        bar(l.cp0);
        if (log.includes(l)) setMoves(c.history(), l.ply);
        fb(
          '',
          `<p>${tr('app.played', num(l.ply, l.x), l.pn)}</p><p>${tr('app.before_after', evalTxt(l.cp0), evalTxt(l.cp1))}</p><p>${tr('app.the_arrow_shows_the_stronger_move', de(l.bs), l.gain)}</p>`,
        );
      }
      if (e.target.id === 'cp') {
        try {
          await navigator.clipboard.writeText(c.pgn());
          e.target.textContent = tr('app.copied');
        } catch {
          e.target.textContent = tr('app.could_not_copy');
        }
      }
    };
  };
  $('#rs').onclick = () => {
    if (over) return;
    t = ++tok;
    end(tr('app.game_over'));
  };
  $('#un').onclick = () => {
    if (over) return;
    const h = c.history().length;
    if (h <= n0 || !log.length) return;
    t = ++tok;
    busy = false;
    if (c.turn() === 'w') c.undo();
    c.undo();
    undone.push(...log.filter((l) => l.ply >= c.history().length && ['fehler', 'grob'].includes(l.s)));
    log = log.filter((l) => l.ply < c.history().length);
    fb('', `<p>${tr('app.move_taken_back_try_again')}</p>`);
    $('#end').innerHTML = '';
    turn();
  };
  const hint = () => {
    const f = c.fen();
    const k = t;
    const [q, a] = C.probe(c);
    const here = () => alive(k) && c.fen() === f && !busy && !over;
    let best;
    const need = async () => (best ??= uciSan(f, (await evN).best));
    C.ladder(
      $('#tip'),
      [
        () => `<p>${esc(q)}</p>`,
        async () => `<p>${esc(a)}</p><p>${esc(C.theme(c, await need()))}</p>`,
        async () => {
          const L = (await Eng.lines(f, 3)).filter((x, i, A) => !i || A[0].cp - x.cp < 250).slice(0, 2);
          const b = await need();
          const o = L.map((x) => uciSan(f, x.best)).filter((x) => x !== b)[0];
          const two = o ? [b, o].sort() : [b];
          if (here()) show(c, { marks: two.map((x) => new Chess(f).move(x).from), move: mine });
          return two.length > 1
            ? `<p>${tr('app.compare_two_candidates_or_how_does_black', de(two[0]), de(two[1]))}</p>`
            : `<p>${tr('app.there_is_only_one_really_good_move')}</p>`;
        },
        async () => {
          const r = await evN;
          const b = await need();
          if (here()) show(c, { arrows: uciArrow(r.best), move: mine });
          return `<p>${tr('app.i_would_play', de(b), besser(c, b, r))}</p>`;
        },
      ],
      (h) => {
        if (here()) fb('', h);
      },
    );
  };
  fb('', `<p>${tr('app.you_play_white_good_luck')}</p>`);
  const t0 = t;
  Eng.start().then((k) => {
    if (alive(t0) && k === 'mini' && !log.length) fb('', `<p>${tr('app.stockfish_could_not_be_loaded_here_you')}</p>`);
  });
  turn();
}

/* ---------- Overviews ---------- */
let arrived = false; // The city builds itself up only once
let busStop = null;
function home() {
  tok++;
  const nx = nextStep();
  const n = steps.filter(did).length;
  const safe = LINES.filter((l) => S.lines[l.id]?.ok).length;
  const pz = Object.keys(PUZ).filter((i) => S.puz[i]).length;
  const du = due();
  const sk = SIT.filter((o) => S.sit[o.id]?.ok).length;
  const av = C.advice();
  const ids = ['A', 'B', 'C', 'D'].flatMap((k) => SETS[k].ids);
  const d = new Date();
  const id = ids[Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - 0) / DAY) % ids.length];
  const count = lit(S);
  const stop = nx ? nx.d : DAYS.length - 1;
  const hello =
    count === SIT.length
      ? tr('light.all', SIT.length)
      : count
        ? tr('light.back', count, SIT.length)
        : tr('light.hello');
  main.innerHTML = `<section class="hero${arrived ? '' : ' arrive'}">
  <picture class="sky"><source media="(max-aspect-ratio: 4/5)" srcset="${duskTall}"><img src="${duskWide}" alt=""></picture>
  <div class="hello"><h1>${tr('app.london_system_training_camp')}</h1>
  <div class="fb"><p>${hello}</p><div class="row">${nx ? `<a class="btn go" href="#u-${nx.k}">${tr(n ? 'day.continue' : 'day.start', nx.d + 1, esc(stepName(nx.s)))}</a>` : `<a class="btn go" href="#mix">${tr('app.camp_complete_mix_the_lines')}</a>`}${du.length ? `<a class="btn" href="#faellig">${tr('reviews.due', du.length)}</a>` : ''}</div></div></div>
  <div class="pan"><div class="city">${skyline()}
  <div class="road"><ol class="stops">${DAYS.map((d, i) => `<li class="${steps.every((x) => x.d !== i || did(x)) ? 'done' : nx?.d === i ? 'here' : ''}"><a href="#tag-${i + 1}" aria-label="${tr('app.day', i + 1, esc(d.t))}" title="${esc(d.t)}"><b>${i + 1}</b></a></li>`).join('')}</ol>
  <div class="bus" style="--stop:${busStop ?? stop}"><img src="${bus}" alt="" width="620" height="376"></div></div></div></div></section>
  <div class="wrap"><p class="intro">${tr('app.ten_days_one_setup_130_replies_by')}</p>
  <div class="nums"><div>${tr('app.exercises', n, steps.length)}</div><div>${tr('app.lines_learned', safe, LINES.length)}</div><div>${tr('app.replies_solved', sk, SIT.length)}</div><div>${tr('app.puzzles', pz, Object.keys(PUZ).length)}</div></div>
  <h2>${tr('app.your_route')}</h2><p>${tr('app.one_day_takes_about_45_to_60')}</p><ol class="linie">${DAYS.map(
    (d, i) => {
      const s = steps.filter((x) => x.d === i);
      const f = s.every(did);
      return `<li class="${f ? 'fertig' : nx?.d === i ? 'jetzt' : ''}" id="tag-${i + 1}"><span class="no" aria-hidden="true">${i + 1}</span><div><h3>${tr('app.day', i + 1, esc(d.t))}</h3><p>${esc(d.x)}</p></div><div class="st">${s.map((x) => `<a href="#u-${x.k}" class="${did(x) ? 'y' : x === nx ? 'nx' : ''}">${esc(stepName(x.s))}</a>`).join('')}</div></li>`;
    },
  ).join('')}</ol>
  <section class="daily"><div class="board" id="b"></div><div><h2>${tr('app.puzzle_of_the_day_white_to_move')}</h2>${FB}<div class="row"><button type="button" id="tip">${tr('app.ask_me_something')}</button></div></div></section>
  <section class="box adv"><h2>${tr('app.your_coach_recommends')}</h2>${av.n ? `<p><strong>${esc(av.n.o.t)}</strong>. ${esc(av.n.why)}</p>` : ''}${av.w.length ? `<p>${tr('app.these_rules_are_still_shaky', av.w.map((k) => `<a href="#w-${k}">${esc(K[k].n)}</a>`).join(', '))}</p>` : ''}<div class="row"><a class="btn" href="#runde">${tr('app.five_positions_with_the_coach')}</a><a class="btn" href="#antworten">${tr('app.all_130_replies')}</a></div></section></div>`;
  arrived = true;
  light(S);
  const pan = $('.pan');
  pan.scrollLeft = ((stop + 0.5) / DAYS.length) * pan.scrollWidth - pan.clientWidth / 2;
  requestAnimationFrame(() => $('.bus')?.style.setProperty('--stop', stop));
  busStop = stop;
  mount();
  solver(id, (ok, wie) => {
    const o = S.puz[id];
    S.puz[id] = { ok: ok || !!o?.ok, t: Date.now() };
    save();
    $('#tip').remove();
    fb('ok', `<p><strong>${wie}</strong></p>${puzEnd(id)}`);
  });
}
const card = (href, fen, t, x, extra = '', h = 'h2') =>
  `<li><a href="${href}">${mini(fen)}<div><${h}>${esc(t)}</${h}><p>${esc(x)}</p>${extra}</div></a></li>`;
const lineCard = (l) => {
  const o = S.lines[l.id];
  const b = o?.ok ? o.box : 0;
  const d = o?.ok ? Math.ceil((o.due - Date.now()) / DAY) : 0;
  return card(
    `#v-${l.id}`,
    play(
      mvs(l)
        .map((x) => x[0])
        .join(' '),
    ).fen(),
    l.name,
    l.sub,
    `<p><span class="lvl">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= b ? 'f' : ''}"></i>`).join('')}</span>${o?.ok ? (d <= 0 ? tr('app.review_due') : `${tr('app.review')} ${later(d)}`) : tr('app.not_learned_yet')}</p>`,
    'h3',
  );
};
function lines() {
  tok++;
  const d = due();
  main.innerHTML = `<div class="wrap"><h1>${tr('app.lines')}</h1><p>${tr('app.you_learn_each_line_with_arrows_first')}</p><div class="row"><a class="btn go" href="#mix">${tr('app.mixed_quiz')}</a>${d.length ? `<a class="btn" href="#faellig">${tr('app.review_due_2', d.length)}</a>` : ''}</div><h2>${tr('app.your_repertoire')}</h2><ul class="list">${LINES.filter(
    (l) => l.k === 'rep',
  )
    .map(lineCard)
    .join('')}</ul><h2>${tr('app.traps_you_can_set')}</h2><ul class="list">${LINES.filter((l) => l.k === 'falle')
    .map(lineCard)
    .join('')}</ul></div>`;
}
function tactics() {
  tok++;
  main.innerHTML = `<div class="wrap"><h1>${tr('app.tactics')}</h1><p>${tr('app.puzzles_from_real_lichess_games_with_the', Object.keys(PUZ).length)}</p><ul class="list">${Object.entries(
    SETS,
  )
    .map(([k, s]) => {
      const n = s.ids.filter((i) => S.puz[i]).length;
      const o = s.ids.filter((i) => S.puz[i]?.ok).length;
      return card(
        `#p-${k}`,
        P[s.ids[0]][0],
        s.name,
        `${tr('app.puzzles_rating_to', s.ids.length, Math.min(...s.ids.map((i) => P[i][2])), Math.max(...s.ids.map((i) => P[i][2])))}`,
        `<p>${n ? `${tr('app.solved_on_the_first_try', n, o)}` : tr('app.still_open')}</p>`,
      );
    })
    .join('')}</ul></div>`;
}
function games() {
  tok++;
  main.innerHTML = `<div class="wrap"><h1>${tr('app.master_games')}</h1><p>${tr('app.guess_whites_moves_this_is_how_you')}</p><ul class="list">${Object.entries(
    GAMES,
  )
    .map(([k, g]) =>
      card(
        `#g-${k}`,
        play(
          g.pgn
            .split(' ')
            .slice(0, k === 'ding' ? 80 : 30)
            .join(' '),
        ).fen(),
        g.name,
        g.sub,
        `<p>${S.done[`g:${k}`] ? tr('app.already_played') : tr('app.still_open')}</p>`,
      ),
    )
    .join('')}</ul></div>`;
}
function sheet() {
  tok++;
  const R = [
    [tr('app.e6_and_bd6'), tr('app.bg3_then_bd3_ne5_and_f4'), 'v1'],
    [tr('app.bxg3'), tr('app.hxg3_then_g4_g5_do_not_castle'), 'v3'],
    [tr('app.c5_nc6_and_qb6'), tr('app.c3_nd2_and_then_qb3'), 'v4'],
    [tr('app.immediate_3_qb6'), tr('app.nc3_b2_is_poisoned'), 'v6'],
    [tr('app.cxd4'), tr('app.exd4_then_bd3_re1_and_ne5'), 'v7'],
    [tr('app.early_bf5'), tr('app.c4_and_qb3_against_b7'), 'v10'],
    [tr('app.cxd4_and_bg4'), tr('app.qb3_against_b7'), 'v7'],
    [tr('app.nh5'), tr('app.bg5_with_an_attack_on_the_queen'), 'v11'],
    [tr('app.g6_with_d6'), tr('app.h3_be2_and_c4'), 'v8'],
    [tr('app.g6_with_d5'), tr('app.h3_be2_and_c3'), 'v9'],
    [tr('app.b6_and_bb7'), tr('app.h3_bd3_qe2_and_prepare_e4'), 'v12'],
    ['1…f5', tr('app.against_e6_bd3_against_g6_h4'), 'v13'],
    ['1…e5', tr('app.dxe5_and_later_6_nc3'), 'v14'],
  ];
  main.innerHTML = `<div class="wrap"><h1>${tr('app.cheat_sheet')}</h1><p>${tr('app.everything_important_on_one_page_tap_a')}</p><table class="stack"><thead><tr><th>${tr('app.black_plays')}</th><th>${tr('app.you_play')}</th><th>${tr('app.practice')}</th></tr></thead><tbody>${R.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><a href="#v-${r[2]}">${esc(line(r[2]).name)}</a></td></tr>`).join('')}</tbody></table>
  <div class="two"><section><h2>${tr('app.before_every_move')}</h2><ol><li>${tr('app.is_b2_hanging')}</li><li>${tr('app.is_my_bishop_being_chased_and_does')}</li><li>${tr('app.can_my_knight_go_to_e5')}</li></ol></section><section><h2>${tr('app.bxh7_only_if')}</h2><ul><li>${tr('app.there_is_no_black_knight_on_f6')}</li><li>${tr('app.your_knight_reaches_g5_with_check')}</li><li>${tr('app.your_queen_reaches_h5')}</li></ul></section><section><h2>${tr('app.rules_for_the_setup')}</h2><ul><li>${tr('app.first_bf4_then_e3')}</li><li>${tr('app.c3_when_black_plays_c5_with_d5')}</li><li>${tr('app.ne5_and_f4_belong_together')}</li><li>${tr('app.on_b3_you_let_black_do_the')}</li></ul></section><section><h2>${tr('app.symbols')}</h2><p>${tr('app.k_king_q_queen_r_rook_b')}</p></section></div></div>`;
}

/* ---------- Connect the coach ---------- */
const C = coach({
  $,
  esc,
  de,
  stage,
  show,
  save,
  play,
  uciSan,
  uciArrow,
  alive,
  later,
  main,
  BOX,
  DAY,
  purpose,
  endRow,
  mark,
  mini,
  sleep,
  S: () => S,
  tok: () => tok,
  next: () => ++tok,
  sicht,
});

/* ---------- Addresses ---------- */
const NAV = {
  start: 'start',
  u: 'start',
  mix: 'varianten',
  faellig: 'varianten',
  v: 'varianten',
  varianten: 'varianten',
  p: 'taktik',
  taktik: 'taktik',
  s: 'sparring',
  sparring: 'sparring',
  g: 'wissen',
  partien: 'wissen',
  merkblatt: 'wissen',
  tag: 'start',
  coach: 'coach',
  runde: 'coach',
  antworten: 'antworten',
  a: 'antworten',
  k: 'antworten',
  t: 'antworten',
  wissen: 'wissen',
  w: 'wissen',
};
let prev = null;
const navPos = () => {
  const x = document.querySelector('nav [aria-current]');
  if (x) x.parentNode.scrollLeft = x.offsetLeft - x.parentNode.offsetLeft - 60;
};
document.fonts?.ready.then(navPos);
function route() {
  const h = location.hash.slice(1) || 'start';
  const [k, a, b] = h.split('-');
  tok++;
  handler = null;
  for (const x of document.querySelectorAll('nav a')) {
    if (x.getAttribute('href') === `#${NAV[k] || 'start'}`) {
      x.setAttribute('aria-current', 'page');
      navPos();
    } else x.removeAttribute('aria-current');
  }
  if (prev !== null && prev !== h && k !== 'tag') toTop();
  prev = h;
  if (k === 'u') {
    const s = steps.find((x) => x.k === `${a}-${b}`);
    if (s) {
      const [t, key, , lv] = s.s;
      const cr = `<a href="#start">${tr('app.day', s.d + 1, esc(DAYS[s.d].t))}</a> ${tr('app.exercise_of', KIND[t], s.j + 1, DAYS[s.d].s.length)}`;
      return {
        l: () => lesson(LESSONS[key], s, cr),
        v: () => variant(line(key), s, cr),
        q: () => quiz(QUIZ[key], s, cr),
        p: () => puzzles(key, s, cr),
        s: () => spar(key, s, cr, lv - 1),
        g: () => master(GAMES[key], s, cr),
        x: () => mix(s, cr),
        a: () => (key === 'echt' ? C.real(s, cr) : C.pack(key, s, cr)),
      }[t]();
    }
  }
  if (k === 'v' && line(a)) return variant(line(a), null, `<a href="#varianten">${tr('app.lines')}</a>`);
  if (k === 'p' && SETS[a]) return puzzles(a, null, `<a href="#taktik">${tr('app.tactics')}</a>`);
  if (k === 'g' && GAMES[a])
    return master(
      GAMES[a],
      null,
      `<a href="#wissen">${tr('app.knowledge')}</a> · <a href="#partien">${tr('app.master_games')}</a>`,
    );
  if (k === 's' && a)
    return spar(
      a,
      null,
      sit(a) ? `<a href="#antworten">${tr('app.replies')}</a>` : `<a href="#varianten">${tr('app.lines')}</a>`,
    );
  if (k === 'runde') return C.session(null, `<a href="#coach">${tr('app.coach')}</a>`);
  if (k === 'a' && sit(a)) return C.one(a);
  if (k === 'k' && +a && GR[a]) return C.pack(a, null, `<a href="#antworten">${tr('app.replies')}</a>`);
  if (k === 't') return C.training(a);
  if (k === 'w' && K[a]) return C.concept(a);
  if (k === 'mix') return mix(null, '');
  if (k === 'faellig') {
    const d = due();
    return d.length ? mix(null, tr('app.review'), d.length, d) : lines();
  }
  if (k === 'sparring') {
    let r = null;
    try {
      r = JSON.parse(sessionStorage.getItem('london-spar'));
    } catch {}
    if (
      r &&
      r.h.split(' ').length >
        (SPAR.find((s) => s.id === r.id)
          ?.m.split(' ')
          .filter(Boolean).length ??
          line(r.id)?.mv.length ??
          (sit(r.id) ? sitMoves(sit(r.id)).split(' ').length : 0)) &&
      !play(r.h).isGameOver() &&
      play(r.h).turn() === 'w'
    )
      return spar(r.id, null, '', r.level, r.h);
    return spar('frei', null, '');
  }
  (
    ({
      varianten: lines,
      taktik: tactics,
      partien: games,
      merkblatt: sheet,
      coach: C.hub,
      antworten: C.answers,
      wissen: C.wissen,
    })[k] || home
  )();
  if (k === 'tag') document.getElementById(h)?.scrollIntoView();
}
// Every change of the view is animated. A small board that was clicked flies into the exercise.
main.addEventListener('click', (e) => {
  const board = e.target.closest('.list a')?.querySelector('.mini');
  if (board && !$('.board')) board.style.viewTransitionName = 'board';
});
addEventListener('hashchange', () => {
  if (!document.startViewTransition || calm()) return route();
  const change = document.startViewTransition(route);
  for (const step of [change.ready, change.finished]) step.catch(() => {}); // The next change can cut this one short
});
route();
light(S);
setTimeout(() => Eng.start(), 1500);
