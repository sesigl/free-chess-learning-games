// The coach: asks questions, gives help in steps and remembers what the player knows.
import { Chess } from 'chess.js';
import { keyed, tr, num as zahlwort } from '../../../src/kit/i18n.js';
import gentleman from '../site/art/coach.webp?url';
import { FIRST, GR, K, KG, MP, SIT } from './content.js';
import * as Eng from './engine.js';
import {
  AKK,
  besser,
  run as bilanz,
  DEIN,
  DER,
  grund,
  halt,
  kostet,
  lau,
  loose,
  NOM,
  opfer,
  passend,
  punish,
  rueck,
  see,
  stufe,
  urteil,
  VAL,
  plus as vorteil,
  zeigen,
} from './explain.js';
import { light, skyline, windowOn } from './skyline.js';
import { explainTerms } from './terms.js';

export { GR, K, KG, SIT };
export const sit = (id) => SIT.find((s) => s.id === id);
export const sitMoves = (o) => `${o.m} ${o.r}`;
export default function coach(A) {
  const { $, esc, de, stage, show, save, play, uciSan, alive, main, BOX, DAY, purpose, endRow, mark, sicht } = A;
  const S = () => A.S();
  const plain = (s) => s.replace(/[+#]/g, '');
  // Moves with their numbers, from the position c on
  const zugfolge = (c, L) => {
    let n = c.moveNumber();
    let w = c.turn() === 'w';
    return L.map((s, i) => {
      const p = w ? `${n}.` : i ? '' : `${n}…`;
      if (!w) n++;
      w = !w;
      return p + de(s);
    }).join(' ');
  };
  const pct = (x) => (x >= 10 ? Math.round(x) : x >= 0.1 ? zahlwort(Math.round(x * 10) / 10) : tr('percent.tiny'));
  const now = () => Date.now();
  const nennt = (o, x) => plain(o.w).startsWith(plain(de(x))); // The text already starts with the move

  /* ---------- What the player knows ---------- */
  const st = (id) => S().sit[id];
  const ks = (id) => S().kon[id];
  // To repeat: due, not solved yet, or solved only with help
  const offen = (o) => {
    const z = st(o.id);
    return !!z && (z.due <= now() || !z.ok || (z.box <= 1 && (z.s ?? (z.h ? 0.6 : 1)) < 1));
  };
  const dueSit = () => SIT.filter((o) => st(o.id)?.ok && st(o.id).due <= now());
  function learn(ids, score) {
    for (const k of ids) {
      const o = ks(k) || { p: 0.5, n: 0 };
      S().kon[k] = { ...o, p: +(o.p * 0.65 + score * 0.35).toFixed(3), n: o.n + 1, t: now() };
    }
    save();
  }
  const kState = (k) => {
    const o = ks(k);
    return !o?.n
      ? [tr('coach.not_practiced_yet'), 0]
      : o.p >= 0.72 && o.n >= 3
        ? [tr('coach.solid'), 3]
        : o.p < 0.45
          ? [tr('coach.shaky'), 1]
          : [tr('coach.building_up'), 2];
  };
  const weak = () =>
    Object.keys(K)
      .filter((k) => ks(k)?.n && ks(k).p < 0.5)
      .sort((a, b) => ks(a).p - ks(b).p);
  function record(o, score, help) {
    if (o.kind === 'kon') {
      S().done[`w:${o.id}`] = now();
      return learn([o.id], score);
    }
    const p = st(o.id) || { box: 0 };
    const box =
      score === 1 ? Math.min(5, p.box + (p.ok && p.due > now() ? 0 : 1)) : score >= 0.6 ? Math.max(1, p.box) : 1;
    S().sit[o.id] = {
      box: Math.max(1, box),
      ok: true,
      h: help,
      s: score,
      t: now(),
      due: now() + BOX[Math.max(1, box)] * DAY,
    };
    learn(o.k, score);
  }
  // Next useful exercise: due ones, then weaknesses, then the most common new ones
  function choose(seen = new Set(), lastBad = null) {
    const free = (o) => !seen.has(o.id);
    const byF = (a, b) => b.f - a.f || b.s - a.s;
    if (lastBad) {
      // Whoever gives away a piece needs that rule first, whatever the position is about
      const lost = lastBad.lost && !seen.has('w:ungedeckt') && !S().done['w:ungedeckt'];
      if (lost) return { o: kon('ungedeckt'), why: tr('coach.you_gave_something_away', K.ungedeckt.n) };
      const k = lastBad.k.find((k) => ks(k)?.p < 0.5) || lastBad.k[0];
      if (!seen.has(`w:${k}`) && !S().done[`w:${k}`])
        return { o: kon(k), why: `${tr('coach.that_came_down_to_the_rule_let', K[k].n)}` };
      const o = SIT.filter((x) => free(x) && x.k.includes(k)).sort(byF)[0];
      if (o) return { o: norm(o), why: `${tr('coach.one_more_position_for_the_rule_so', K[k].n)}` };
    }
    const d = dueSit()
      .filter(free)
      .sort((a, b) => st(a.id).due - st(b.id).due)[0];
    if (d) return { o: norm(d), why: tr('coach.this_position_is_due_for_review') };
    const w = weak()[0];
    if (w) {
      const o = SIT.filter((x) => free(x) && x.k.includes(w) && !(st(x.id)?.box > 1)).sort(byF)[0];
      if (o) return { o: norm(o), why: `${tr('coach.the_rule_is_still_shaky_for_you', K[w].n)}` };
    }
    const n = SIT.filter((o) => free(o) && !st(o.id)).sort((a, b) =>
      a.g <= 2 && b.g > 2 ? -1 : b.g <= 2 && a.g > 2 ? 1 : byF(a, b),
    )[0];
    if (n) return { o: norm(n), why: tr('coach.this_position_is_new_to_you_and') };
    const o = SIT.filter(free).sort((a, b) => st(a.id).box - st(b.id).box || st(a.id).t - st(b.id).t)[0];
    return o ? { o: norm(o), why: tr('coach.a_refresher_it_has_been_a_while') } : null;
  }
  // Turns a motif id such as 'sh5' into a readable move
  const label = (m) =>
    ({
      '00': tr('coach.kingside_castling'),
      '000': tr('coach.queenside_castling'),
      sd7e5: tr('coach.nd7_against_ne5'),
    })[m] ||
    '…' +
      (/^[slt]/.test(m) || /^d[a-h]\d$/.test(m) || ['dxd6', 'dxb2'].includes(m)
        ? de({ s: 'N', l: 'B', t: 'R', d: 'Q' }[m[0]] + m.slice(1))
        : m);
  function freq(o) {
    const m = MP[o.mo] || 0;
    return m > o.s
      ? `${tr('coach.comes_up_in_of_100_london_games', label(o.mo), m < 10 ? `${tr('about')} ` : '', Math.max(1, Math.round(m)))}`
      : `${tr('coach.in_of_100_games_you_get_exactly', o.s < 10 ? `${tr('about')} ` : '', Math.max(1, Math.round(o.s)))}`;
  }

  /* ---------- One shape for all exercises ---------- */
  const norm = (o, m = o.m) => ({
    ...o,
    m,
    kind: 'sit',
    pos: () => play(m),
    qq: {
      x: o.q[0],
      a: Array.isArray(o.q[1]) ? o.q[1] : null,
      s: Array.isArray(o.q[1]) ? null : o.q[1].split(' '),
      e: o.q[2],
      wrong: o.wrong,
    },
    rec: [o.r],
  });
  const kon = (id) => {
    const o = K[id];
    const b = o.b;
    return {
      id,
      kind: 'kon',
      t: o.n,
      k: [id],
      pos: () => (b.f ? new Chess(b.f) : play(b.m)),
      qq: { x: b.q, a: b.a || null, s: b.s ? b.s.split(' ') : null, e: b.e, wrong: b.wrong },
      rec: b.z || null,
      h: b.h,
      w: b.e,
      ok: {},
      no: b.n || {},
      l: b.l || {},
      c: b.c || {},
      d: b.d || {},
      bv: b.bv || {},
      nz: b.nz || {},
      e: b.v,
      p: [],
      x: [],
    };
  };

  /* ---------- Facts on the board ---------- */
  function probe(c, win, ziel) {
    // one question to think about and its answer; win: tactics, White wins; ziel: the move to find
    if (win && !c.isCheck()) {
      const L = c.moves();
      const ch = L.filter((m) => /[+#]/.test(m)).length;
      const cp = L.filter((m) => m.includes('x')).length;
      return [
        tr('coach.count_first_how_many_checks_do_you'),
        `${tr('coach.you_have_and_look_at_them_in', tr('checks', ch), tr('captures', cp))}`,
      ];
    }
    if (c.isCheck())
      return [tr('coach.you_are_in_check_what_are_the'), tr('coach.move_the_king_block_or_capture_check')];
    const w = loose(c, 'w')[0];
    const b = loose(c, 'b')[0];
    if (w && w.type !== 'p')
      return [
        tr('coach.black_attacks_something_that_is_not_protected'),
        `${tr('coach.it_is_about_on', DEIN[w.type], w.square)}`,
      ];
    if (b?.type === 'p' && (!ziel || ziel.includes(`x${b.square}`)))
      return [
        tr('coach.you_can_take_an_undefended_black_pawn'),
        `${tr('coach.it_is_about_the_pawn_on_calculate', b.square)}`,
      ];
    if (b && b.type !== 'p')
      return [
        tr('coach.one_black_piece_is_poorly_protected_which'),
        `${tr('coach.look_at_on', AKK[b.type], b.square)}`,
      ];
    if (w)
      return [
        tr('coach.one_of_your_pawns_is_under_pressure'),
        `${tr('coach.the_target_is_on', DER[w.type], w.square)}`,
      ];
    const f = c.fen().split(' ');
    f[1] = 'b';
    f[3] = '-';
    let matt = false;
    try {
      matt = new Chess(f.join(' ')).moves().some((m) => m.endsWith('#'));
    } catch {}
    if (matt)
      return [tr('coach.imagine_it_were_blacks_move_now_what'), tr('coach.black_threatens_mate_take_care_of_your')];
    const ply = c.moveNumber();
    const home = [
      ['n', 'b1'],
      ['n', 'g1'],
      ['b', 'c1'],
      ['b', 'f1'],
    ].filter(([t, s]) => {
      const q = c.get(s);
      return q && q.type === t && q.color === 'w';
    });
    const k = c.get('e1')?.type === 'k';
    if (ply === 1)
      return [tr('coach.what_should_your_first_move_achieve'), tr('coach.it_should_claim_space_in_the_center')];
    if (ply <= 12 && home.length && ply % 3 !== 0)
      return [
        tr('coach.which_of_your_knights_and_bishops_are'),
        tr('undeveloped', home.length, home.map(([t, s]) => `${NOM[t]} ${s}`).join(', ')),
      ];
    if (ply >= 5 && ply <= 14 && k && ply % 2)
      return [tr('coach.how_safe_is_your_king_in_the'), tr('coach.it_is_still_on_e1_the_more')];
    return [tr('coach.does_black_threaten_something_next_move_look'), tr('coach.none_of_your_pieces_is_hanging_right')];
  }
  function theme(c, san) {
    const L = c.moves();
    const ch = L.filter((m) => /[+#]/.test(m)).length;
    const cp = L.filter((m) => m.includes('x')).length;
    const [_p, pk] = keyed(() => purpose(c.fen(), san));
    if (/[+#]/.test(san))
      return ch > 1
        ? `${tr('coach.you_can_choose_from_checks_which_one', ch)}`
        : tr('coach.there_is_exactly_one_check_what_happens');
    if (san.includes('x'))
      return cp > 1
        ? `${tr('coach.you_can_capture_in_ways_count_each', cp)}`
        : tr('coach.there_is_only_one_capture_count_attackers');
    if (san.startsWith('O-O')) return tr('coach.is_your_king_well_placed_where_it');
    if (pk === 'app.the_move_attacks_on') return tr('coach.there_is_a_move_that_attacks_something');
    if (pk === 'app.this_gets_out_of_the_attack')
      return loose(c, 'w').length
        ? tr('coach.one_of_your_pieces_is_under_attack')
        : tr('coach.black_offers_a_trade_do_you_want');
    if (pk === 'app.the_move_develops_a_piece') return tr('coach.which_of_your_pieces_has_not_moved');
    if (/^[a-h]/.test(san)) return tr('coach.this_time_a_pawn_moves_which_one');
    return tr('coach.which_of_your_pieces_is_placed_worst');
  }
  // Help in steps for lines, tactics and sparring. steps: [()=>html|Promise], onStep(n)
  function ladder(btn, steps, onStep) {
    let n = 0;
    const own = (btn._own = {});
    const lab = () => {
      btn.textContent =
        n === 0
          ? tr('app.ask_me_something')
          : n < steps.length - 1
            ? `${tr('coach.more_help_of', n + 1, steps.length)}`
            : tr('app.show_the_move');
    };
    lab();
    btn.disabled = false;
    btn.onclick = async () => {
      if (n >= steps.length || btn.disabled) return;
      btn.disabled = true;
      const h = await Promise.resolve(steps[n]()).catch(() => `<p>${tr('coach.that_did_not_work_try_again')}</p>`);
      if (btn._own !== own) return;
      onStep(h, n);
      n++;
      if (n < steps.length) {
        lab();
        btn.disabled = false;
      }
    };
  }

  /* ---------- One exercise with the coach ---------- */
  function task(o, { crumb = '', why = '', done, row }) {
    const c = o.pos();
    const p = stage(o.t, crumb);
    const t = A.next();
    const old = o.kind === 'sit' && st(o.id)?.box > 1;
    let phase = '';
    let help = 0;
    let err = 0;
    let qerr = 0;
    let busy = false;
    const last = c.history({ verbose: true }).at(-1);
    const lastTxt = last && last.color === 'b' ? `${tr('coach.black_played', `…${de(last.san)}`)} ` : '';
    p.innerHTML = `${o.kind === 'sit' ? `<p class="crumb">${esc(freq(o)[0].toUpperCase() + freq(o).slice(1))}.</p><p class="crumb so-far">${tr('coach.moves_so_far', zugfolge(new Chess(), c.history()))}</p>` : `<p class="crumb">${KG[K[o.id].g]}</p>`}${why ? `<p>${esc(why)}</p>` : ''}
  <div class="co" id="co"><div id="log" aria-live="polite"></div><div class="opts" id="op"></div><div class="row" id="ac"></div></div><div id="end"></div>`;
    const wrap = $('.stage');
    wrap.classList.add('auf');
    const log = $('#log');
    const say = (cls, h) => {
      const d = document.createElement('div');
      d.className = `fb ${cls}`;
      d.innerHTML = h;
      explainTerms(d);
      log.append(d);
      if (log.children.length > 1) requestAnimationFrame(() => near($('#end .row') || $('#ac'), d));
      return d;
    };
    const helpBtn = (txt, fn, of) => {
      $('#ac').innerHTML = `<button type="button" id="hp">${txt}</button>${of || ''}`;
      $('#hp').onclick = fn;
    };
    const good = (san) => o.rec?.map(plain).includes(plain(san));
    const mvAt = (san) => new Chess(c.fen()).move(san);
    // 1. Question to think about
    const question = () => {
      phase = 'q';
      const q = o.qq;
      let k = 0;
      let refused = null; // The coach has just refused a tap on an own piece
      let later = 0;
      say('q', `<p>${esc(q.x)}</p>`);
      // Whoever already plays the move does not have to answer the question
      const playNow = (x, m) => {
        clearTimeout(later);
        if (phase !== 'q') return;
        if (q.s?.includes(m.to) && !good(x)) return pick(m.to);
        if (refused) {
          refused.remove();
          qerr--;
        }
        $('#op').innerHTML = '';
        move(true);
        tryMove(x);
      };
      const canMove = o.rec ? { move: playNow } : {};
      let pick = () => {};
      const right = () => {
        $('#op').innerHTML = '';
        say(
          'ok',
          `<p><strong>${qerr > 2 ? tr('coach.the_answer') + (q.a ? `: ${esc(q.a[0])}` : '') : tr('coach.exactly')}.</strong> ${esc(q.e)}</p>`,
        );
        if (!o.rec) return finish(null);
        move();
      };
      const skip = o.rec ? `<button type="button" id="sk">${tr('coach.move_right_away')}</button>` : '';
      if (q.a) {
        const ord = q.a.map((_x, i) => i).sort((a, b) => hash(o.id + a) - hash(o.id + b));
        show(c, { ...canMove, turn: tr('coach.answer_the_question') });
        $('#op').innerHTML = ord.map((i) => `<button type="button" data-k="${i}">${esc(q.a[i])}</button>`).join('');
        const drop = (b) => {
          b.classList.add('n');
          b.disabled = true;
        };
        $('#op').onclick = (e) => {
          const b = e.target.closest('button');
          if (!b || phase !== 'q') return;
          if (b.dataset.k === '0') return right();
          qerr++;
          drop(b);
          if ($('#op').querySelectorAll('button:not(:disabled)').length < 2) {
            qerr = 3;
            return right();
          }
          say('no', `<p>${esc(q.wrong[b.dataset.k - 1])} ${tr('app.try_again')}</p>`);
        };
        helpBtn(
          tr('coach.help_me_with_the_question'),
          () => {
            qerr++;
            const w = [...$('#op').querySelectorAll('button:not(:disabled)')].filter((b) => b.dataset.k !== '0');
            if (k++ || w.length < 2) {
              qerr = 3;
              return right();
            }
            drop(w[0]);
            say(
              '',
              `<p>${o.h && !o.rec ? esc(o.h[0]) : tr('coach.i_crossed_out', w[0].textContent, esc(q.wrong[w[0].dataset.k - 1]))}</p>`,
            );
          },
          skip,
        );
      } else {
        const tried = [];
        // What stands on the square, and how often each side controls it
        const count = (s, f) => {
          const white = c.attackers(s, 'w').length;
          const black = c.attackers(s, 'b').length;
          const [guards, attackers] = f?.color === 'b' ? [black, white] : [white, black];
          return f
            ? tr('coach.square_piece', tr('coach.times', attackers), tr('coach.times', guards))
            : tr('coach.square_empty', tr('coach.times', white), tr('coach.times', black));
        };
        const refuse = (s) => {
          if (phase !== 'q') return;
          qerr++;
          tried.push(s);
          if (qerr > 2) {
            show(c, { good: q.s, turn: '' });
            return right();
          }
          const f = c.get(s);
          refused = say(
            'no',
            `<p>${tr('coach.not', f ? `${tr('coach.on', DER[f.type], s)}` : s, count(s, f), qerr > 1 ? tr('coach.one_more_try') : tr('app.try_again'))}</p>`,
          );
        };
        pick = (s, startsMove) => {
          clearTimeout(later);
          if (phase !== 'q') return;
          refused = null;
          if (q.s.includes(s)) {
            show(c, { good: q.s, turn: '' });
            return right();
          }
          // An own piece: perhaps the move follows. The coach waits a moment before he answers.
          if (startsMove) later = setTimeout(() => alive(t) && refuse(s), 1300);
          else refuse(s);
        };
        const paint = (m) =>
          show(c, {
            ...canMove,
            turn: tr('coach.click_the_square_on_the_board'),
            marks: m,
            pick: (s, own) => pick(s, own),
          });
        paint();
        helpBtn(
          tr('coach.help_me_with_the_question'),
          () => {
            qerr++;
            if (k === 0) {
              k++;
              if (!o.rec && o.h) return say('', `<p>${esc(o.h[0])}</p>`);
              const [z] = q.s;
              const f = c.get(z);
              const wing = z[0] < 'd' ? 'queenside' : z[0] > 'e' ? 'kingside' : 'center';
              const what = f ? `${f.color === 'w' ? 'your' : 'black'}_${f.type === 'p' ? 'pawn' : 'piece'}` : 'nothing';
              return say('', `<p>${tr('coach.square_hint', tr(`coach.${wing}`), tr(`coach.${what}`))}</p>`);
            }
            if (k < 2) {
              k = 2;
              const z = q.s[0];
              const Z = c.get(z);
              const all = 'abcdefgh'.split('').flatMap((f) => [1, 2, 3, 4, 5, 6, 7, 8].map((r) => f + r));
              const far = (s) => Math.max(Math.abs(s.charCodeAt(0) - z.charCodeAt(0)), Math.abs(s[1] - z[1]));
              // believable wrong answers: first the same kind of piece, then empty squares nearby
              const rang = (s) => {
                const f = c.get(s);
                return (
                  (Z
                    ? f.type === Z.type
                      ? 0
                      : 'pk'.includes(f.type) !== 'pk'.includes(Z.type)
                        ? 20
                        : 8
                    : s[1] > 2 && s[1] < 7
                      ? 0
                      : 9) +
                  far(s) +
                  (hash(o.id + s) % 5)
                );
              };
              const pool = all
                .filter(
                  (s) =>
                    !q.s.includes(s) && !tried.includes(s) && !!c.get(s) === !!Z && (!Z || c.get(s).color === Z.color),
                )
                .sort((a, b) => rang(a) - rang(b))
                .slice(0, 3);
              paint([z, ...pool]);
              return say('', `<p>${tr('coach.it_is_one_of_the_four_marked')}</p>`);
            }
            qerr = 3;
            show(c, { good: q.s, turn: '' });
            right();
          },
          skip,
        );
      }
      const s = $('#sk');
      if (s)
        s.onclick = () => {
          $('#op').innerHTML = '';
          move();
        };
    };
    // 2. Find the move
    const LB = [
      tr('coach.give_me_a_hint'),
      tr('coach.which_rule_helps_here'),
      tr('coach.which_piece_is_it'),
      tr('coach.show_me_the_move'),
    ];
    const wait = (x = {}) => show(c, { ...x, move: tryMove });
    let view = {};
    const move = (silent = false) => {
      phase = 'm';
      if (!silent)
        say(
          'q',
          `<p>${o.qq.x && o.kind === 'kon' ? esc(o.qq.x) : (old ? lastTxt : '') + (old ? tr('coach.what_do_you_play') : tr('coach.and_now_which_move_do_you_play'))}</p>`,
        );
      wait();
      const b = () =>
        helpBtn(
          LB[help],
          more,
          `<span class="lvl" aria-hidden="true">${LB.map((_, i) => `<i class="${i < help ? 'f' : ''}"></i>`).join('')}</span>`,
        );
      const more = () => {
        const m = mvAt(o.rec[0]);
        help++;
        if (help === 1) say('', `<p>${esc(o.h[0])}</p>`);
        else if (help === 2)
          say(
            '',
            `<p><strong>${esc(K[o.rk || o.k[0]].n)}:</strong> ${esc(K[o.rk || o.k[0]].r)}</p><p>${tr('coach.how_does_that_help_you_in_this')}</p>`,
          );
        else if (help === 3) {
          view = { marks: [m.from] };
          wait(view);
          say('', `<p>${tr('coach.the_piece_to_move_is_on', DER[m.piece], m.from, esc(o.h[1]))}</p>`);
        } else {
          view = { arrows: [m.from + m.to] };
          wait(view);
          say(
            '',
            `<p>${tr('coach.now_play_the_move_yourself', nennt(o, o.rec[0]) ? '' : `<strong>${de(o.rec[0])}</strong>. `, esc(o.w))}</p>`,
          );
          $('#ac').innerHTML = '';
          return;
        }
        b();
      };
      b();
    };
    const demo = async (sans) => {
      // shows the refutation and restores the position
      if (busy) return;
      busy = true;
      const g = new Chess(c.fen());
      const shown = [];
      for (const s of sans) {
        try {
          shown.push(g.move(s).san);
        } catch {
          break;
        }
        show(g, { turn: `${tr('coach.the_coach_shows_what_follows')}: ${zugfolge(c, shown)}` });
        await A.sleep(900);
        if (!alive(t)) return;
      }
      await A.sleep(1100);
      if (!alive(t)) return;
      busy = false;
      phase === 'm' ? wait(view) : show(fin(), { turn: tr('app.solved') });
    };
    const showBtn = (d, x) => {
      const l = folge(o, x);
      if (!l.length) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = tr('coach.show_me_what_follows');
      b.onclick = () => demo([x, ...l]);
      d.append(b);
    };
    async function tryMove(x) {
      if (busy || phase !== 'm') return;
      const k = plain(x);
      if (good(x)) return finish(x);
      if (o.ok[k] != null) return finish(x);
      if (o.no[k] != null) {
        const v = o.l[k] ?? -1;
        const soft = v - (o.l[plain(o.r || '')] ?? 0) > -0.2 && v > -0.45;
        if (!soft) err++; // almost as good: explain it, but do not count it as a mistake
        if (v <= -2) o.lost = true;
        const d = say(
          soft ? '' : 'no',
          `<p><strong>${de(x)}</strong>${soft ? ` ${tr('coach.works_too')}` : v > -0.45 ? (` ${tr('coach.works_but_is_inaccurate')}`) : ''}. ${esc(o.no[k])} ${soft ? tr('coach.find_the_move_that_fits_our_setup') : tr('app.try_again')}</p>`,
        );
        showBtn(d, x);
        return wait(view);
      }
      const f = c.fen();
      const g = new Chess(f);
      g.move(x);
      let l = o.l[k] == null ? null : -o.l[k] * 100;
      let e = null;
      if (l === null) {
        busy = true;
        wait(view);
        $('#turn').textContent = tr('app.checking_your_move');
        const a = await Eng.analyse(f, { ms: 450 });
        e = g.isGameOver() ? null : await Eng.analyse(g.fen(), { ms: 450 });
        l = e ? a.cp + e.cp : 0;
        if (!alive(t) || phase !== 'm') return;
        busy = false;
      }

      wait(view);
      const [u, h] = satz(o, x, l, e);
      if (u === 'zählt') return finish(x);
      if (u === 'auch') return say('', `<p>${tr('coach.works_too_still_find_the_move_that', de(x), h)}</p>`);
      if (u === 'opfer')
        return showBtn(say('', `<p>${tr('coach.something_else_fits_our_setup_better_keep', de(x), h)}</p>`), x);
      if (u === 'spielbar')
        return showBtn(
          say(
            '',
            `<p>${tr(l >= 45 ? 'coach.is_playable_but_gives_away_a_part' : 'coach.is_playable_but_something_else_fits_the', de(x), h)}</p>`,
          ),
          x,
        );
      err++;
      if (l >= 200) o.lost = true;
      showBtn(say('no', `<p>${tr('coach.is_not_good_here_try_again', de(x), h)}</p>`), x);
    }
    let played = null;
    const fin = () => {
      const g = new Chess(c.fen());
      if (played) g.move(played);
      return g;
    };
    // 3. Solution: the reason
    const finish = (x) => {
      phase = 'd';
      played = x;
      wrap.classList.add('fertig');
      const h = help;
      const score = !o.rec
        ? qerr === 0
          ? 1
          : qerr < 3
            ? 0.6
            : 0.2
        : h === 0 && err === 0
          ? 1
          : h <= 2 && err <= 1
            ? 0.6
            : 0.2;
      if (o.rec) show(fin(), { turn: tr('app.solved') });
      const dark = o.kind === 'sit' && !st(o.id)?.ok;
      record(o, score, h);
      $('#op').innerHTML = '';
      $('#ac').innerHTML = '';
      if (x) {
        const alt = !good(x);
        say(
          'ok',
          alt
            ? `<p>${tr('coach.counts_too', de(x), okTxt(o, x))}</p><p>${nennt(o, o.rec[0]) ? tr('coach.for_comparison_the_camp_move') : `${tr('coach.in_the_camp_we_play', de(o.rec[0]))}`} ${esc(o.w)}</p>`
            : h > 3
              ? `<p>${tr('coach.this_position_comes_back_tomorrow_without_the', de(x))}</p>`
              : `<p><strong>${nennt(o, x) ? tr('app.correct') : de(x) + tr('coach.correct')}</strong> ${esc(o.w)}</p>`,
        );
      }
      const wie =
        score === 1
          ? tr('coach.on_the_first_try')
          : score < 0.6
            ? tr('coach.take_another_look')
            : h
              ? tr('coach.with_some_help')
              : tr(Math.min(3, Math.max(2, (o.rec ? err : qerr) + 1)) === 3 ? 'solved.third_try' : 'solved.second_try');
      const nx = done?.(o, score, row, x, wie) || row?.() || '';
      $('#end').innerHTML =
        (dark ? windowOn(o.g, S()) : '') + nx + (o.kind === 'sit' ? after(o, x) : rules(o.id, true));
      bind(o, demo, t);
      const r = $('#rp');
      if (r) r.onclick = () => task(o, { crumb, why, done, row });
    };

    if (o.kind === 'kon' && o.rec) move();
    else if (old) {
      say('', `<p>${tr('coach.review_this_time_without_the_warm_up')}</p>`);
      move();
    } else question();
  }
  // Brings the newest message and its buttons into view without a jump to the top
  const near = (e, von = e) => sicht(von, e);
  // Verdict and reason for a move without its own text. l, e: loss and calculation when they are not stored
  function satz(o, x, l, e) {
    const c = o.pos();
    const k = plain(x);
    const line = o.c[k] || '';
    const best = o.rec?.[0] || o.r;
    const b = o.bv[k] || [0, 0];
    const g = new Chess(c.fen());
    const cap = g.move(x).captured;
    l ??= -100 * (o.l[k] ?? 0);
    if (line) e ??= { cp: -100 * (o.e + o.l[k] - (o.l[plain(best)] ?? 0)), pv: uci(g.fen(), line) };
    const u = urteil(c, x, l, b, best, line);
    return [
      u,
      u === 'opfer'
        ? opfer(c, x, line)
        : u === 'schlecht'
          ? e
            ? punish(g.fen(), e, VAL[cap] || 0, {
                c,
                san: x,
                best,
                e: o.e,
                droht: o.d[k],
                b,
                nz: o.nz[k],
                sicher: true,
              })
            : rueck(c, x, best) || grund(c, x, '', l)
          : u === 'spielbar'
            ? grund(c, x, line, l, o.d[k], o.nz[k])
            : grund(c, x, '', l) || tr('coach.according_to_the_engine_the_move_is'),
    ];
  }
  /* ---------- Free moves: the same scale as for the replies ---------- */
  const epd = (c) => c.fen().split(' ').slice(0, 3).join(' ');
  let AT = null;
  const kennt = (c) => {
    if (!AT) {
      AT = {};
      for (const o of SIT) AT[epd(play(o.m))] = o;
    }
    return AT[epd(c)];
  };
  const LABEL = {
    camp: [tr('coach.camp_move'), 'ok'],
    best: [tr('coach.best_move'), 'ok'],
    gut: [tr('coach.good_move'), 'ok'],
    spiel: [tr('app.playable_2'), ''],
    ungenau: [tr('coach.inaccurate'), ''],
    fehler: [tr('coach.mistake'), 'no'],
    grob: [tr('coach.blunder'), 'no'],
  };
  const zuege = (fen, pv) => {
    const g = new Chess(fen);
    const r = [];
    for (const u of pv || [])
      try {
        r.push(g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
      } catch {
        break;
      }
    return r.join(' ');
  };
  // Grade of a move in one of the 130 positions: for the list "What others play here" and for sparring
  const rang = (o, x) => {
    const k = plain(x);
    const l = -100 * (o.l[k] ?? 0);
    if (k === plain(o.r)) return 'camp';
    if (o.ok[k] != null) return l > 35 || o.tag?.[k]?.includes('p') ? 'spiel' : 'gut';
    const danach = 100 * (o.e + (o.l[k] ?? 0) - (o.l[plain(o.r)] ?? 0));
    if (o.no[k] != null)
      return o.tag?.[k]?.includes('f') && l <= 50
        ? 'spiel'
        : l <= 70 || (l <= 150 && danach >= -35 && !(o.bv[k]?.[0] >= 1))
          ? 'ungenau'
          : l <= 150
            ? 'fehler'
            : 'grob';
    const u = satz(o, x)[0];
    const c = o.pos();
    return u === 'schlecht'
      ? stufe(c, x, l, o.bv[k] || [0, 0], o.r, danach)
      : u === 'opfer' || u === 'spielbar' || lau(c, x, l)
        ? 'spiel'
        : 'gut';
  };
  // If White gives away material without need in the calculation, an equally good line without this loss counts
  async function ehrlich(fen, e, taken) {
    if (Eng.kind !== 'sf' || Math.abs(e.cp) > 9000 || !e.pv?.length) return e;
    const q = bilanz(fen, e.pv, taken);
    const v = Math.max(q.v, 1);
    if (q.v > 90 || (q.v < 1 && !(q.first?.i === 1 && q.v1 > 0))) return e;
    const h = halt(fen, e.pv, taken, q.v > 0 ? q.n : q.Q.find((z) => z[0] >= q.first.i)?.[0] || q.n, v);
    if (!h) return e;
    const A = await Eng.analyse(h.fen, { ms: 300 });
    const B = await Eng.analyse(h.fen, { ms: 300, nur: h.z.join(' ') });
    if (!B.pv.length || A.cp - B.cp > 25) return e;
    const n = { ...e, pv: [...e.pv.slice(0, h.i), ...B.pv] };
    const r = bilanz(fen, n.pv, taken);
    return r.v < q.v || (r.v === q.v && r.v1 < q.v1) ? n : e;
  }
  // Judges move x in position c. a: calculation before the move, if it exists. s: grade, l: loss in centipawns, erst: Black's reply that is shown
  async function pruef(c, x, { a, ms = 500 } = {}) {
    const f = c.fen();
    const k = plain(x);
    const g = new Chess(f);
    const mv = g.move(x);
    const O = kennt(c);
    a = await (a || Eng.analyse(f, { ms }));
    let b = g.isGameOver() ? null : await Eng.analyse(g.fen(), { ms });
    const nach = b ? -b.cp : g.isCheckmate() ? 9999 : 0;
    const benannt = (s, l, t, o) => ({
      s,
      l,
      text: Array.isArray(t) ? t[0] : t,
      key: Array.isArray(t) ? t[1] : '',
      schlecht: ['ungenau', 'fehler', 'grob'].includes(s),
      g: LABEL[s][0],
      cl: LABEL[s][1],
      vor: a.cp,
      nach,
      ...o,
    });
    const z = (label, l, t, o = {}) => benannt(o.fest || o.matt ? label : passend(label, a.cp, a.cp - l), l, t, o);
    if (O && (k === plain(O.r) || O.l[k] != null)) {
      const o = norm(O);
      const l = -100 * (O.l[k] ?? 0);
      const best = O.r;
      const m = new Chess(f).move(best);
      const R = {
        bs: best,
        best: m.from + m.to,
        gain: nennt(o, best) ? esc(O.w) : vorteil(c, best) || esc(O.w),
        erst: '',
        fest: true,
      };
      if (k === plain(O.r)) return z('camp', 0, esc(O.w), R);
      if (O.ok[k] != null) return z(rang(o, x), l, okTxt(o, x), { ...R, kurz: O.tag?.[k]?.includes('k') });
      if (O.no[k] != null) return z(rang(o, x), l, esc(O.no[k]), R);
      let u;
      const h = keyed(() => {
        const q = satz(o, x);
        u = q[0];
        return q[1];
      });
      R.erst = (O.c[k] || '').split(' ')[0];
      return z(rang(o, x), l, u === 'opfer' ? `${tr('coach.the_move', h[0])}` : h, R);
    }
    const bs = uciSan(f, a.best);
    const R = { bs, best: a.best, gain: '', erst: '' };
    let l = b ? Math.max(0, a.cp + b.cp) : g.isCheckmate() ? 0 : Math.max(0, a.cp);
    if (nach < -9000 && a.cp < -9000) return z('spiel', 0, tr('coach.nothing_helps_here'), { ...R, matt: true });
    if (x === bs || g.isCheckmate()) return z('best', 0, vorteil(c, x), R);
    if (a.cp > 9000 && nach > 9000)
      return bs.endsWith('#')
        ? z('ungenau', 1, tr('coach.you_still_win_but_this_was_mate', de(bs)), { ...R, matt: true })
        : z('gut', 0, tr('coach.this_gives_mate_too'), R);
    // In a lost position the numbers jump. Compare both moves again under the same conditions, with more time.
    if (b && l > 20 && a.cp <= -300 && nach > -9000 && Eng.kind === 'sf') {
      const only = (nur) => Eng.analyse(f, { ms: 900, nur });
      const best = await only(a.best);
      const own = await only(mv.from + mv.to + (mv.promotion || ''));
      l = Math.max(0, best.cp - own.cp);
    }
    // Calculate close cases a second time and use the average
    else if (b && l > 20 && l < 130 && Eng.kind === 'sf') {
      const n = await Eng.analyse(f, { ms, nur: mv.from + mv.to + (mv.promotion || '') });
      if (Math.abs(n.cp) < 9000) l = (l + Math.max(0, a.cp - n.cp)) / 2;
    }
    if (b && l > 25) b = await ehrlich(g.fen(), b, VAL[mv.captured] || 0);
    const line = b ? zuege(g.fen(), b.pv) : '';
    const B = line ? kostet(c, x, line) : [0, 0];
    const h = new Chess(f);
    const bm = h.move(bs);
    let V = a.pv?.length > 1 ? kostet(c, bs, zuege(h.fen(), a.pv.slice(1))) : [0, 0];
    if (V[0] >= 1 && B[0] >= 1 && l > 25)
      V = kostet(
        c,
        bs,
        zuege(h.fen(), (await ehrlich(h.fen(), { cp: -a.cp, pv: a.pv.slice(1) }, VAL[bm.captured] || 0)).pv),
      );
    const D = [0, 1].map((i) => Math.max(0, B[i] - V[i]));
    R.gain = besser(c, bs, a, l);
    R.erst = line.split(' ')[0];
    const u = urteil(c, x, l, D, bs, line);
    // In a lost position, a forgotten recapture easily disappears in the noise of the numbers
    const vz = c.history({ verbose: true }).at(-1);
    if (
      u !== 'schlecht' &&
      nach <= -300 &&
      vz?.captured &&
      mv.to !== vz.to &&
      !mv.san.includes('+') &&
      Eng.kind === 'sf'
    ) {
      const w = c
        .moves({ verbose: true })
        .filter((m) => m.captured && m.to === vz.to && (!m.promotion || m.promotion === 'q'))
        .sort((p, q) => (VAL[p.piece] || 99) - (VAL[q.piece] || 99))[0];
      if (w && VAL[w.captured] - see(new Chess(w.after), w.to) > Math.max(0, VAL[mv.captured] || 0)) {
        const n = await Eng.analyse(f, { ms: 300, nur: w.from + w.to + (w.promotion || '') });
        if (n.cp - nach > 25 && n.cp < 9000)
          return z('ungenau', Math.max(l, n.cp - nach), rueck(c, x, w.san), {
            ...R,
            bs: w.san,
            best: w.from + w.to,
            gain: vorteil(c, w.san),
          });
      }
    }
    if (u === 'zählt' || u === 'auch')
      return lau(c, x, l)
        ? z(
            'spiel',
            l,
            keyed(() => grund(c, x, '', l)),
            R,
          )
        : z('gut', l, vorteil(c, x), R);
    if (u === 'opfer') return z('spiel', l, `${tr('coach.the_move', opfer(c, x, line))}`, R);
    if (u === 'spielbar')
      return z(
        'spiel',
        l,
        keyed(() => grund(c, x, line, l)),
        R,
      );
    let s = stufe(c, x, l, D, bs, nach);
    if (D[0] < 3 && (nach >= 600 || (nach >= 250 && l < 300))) s = l > 90 || a.cp > 9000 ? 'ungenau' : 'spiel';
    // In a lost position it matters whether something concrete is lost in addition
    else if (s === 'grob' && a.cp <= -500 && nach > -9000 && D[0] < 3 && !rueck(c, x, bs))
      s = D[0] >= 1 ? 'fehler' : 'ungenau';
    const t = b
      ? punish(g.fen(), b, VAL[mv.captured] || 0, { c, san: x, best: bs, e: a.cp / 100 })
      : tr('coach.this_makes_the_game_a_draw');
    return z(s, l, t + (V[0] >= 1 && D[0] >= 1 ? ` ${tr('coach.you_could_not_get_away_without_a', de(bs))}` : ''), R);
  }
  const hash = (s) => {
    let h = 7;
    for (const x of s) h = (h * 31 + x.charCodeAt(0)) % 9973;
    return h;
  };
  // Short texts get the provable purpose of the move in addition
  const okTxt = (o, x) => {
    const loss = o.l[plain(x)] ?? -0.2;
    const a =
      o.ok[plain(x)] ||
      (loss >= -0.12
        ? tr('coach.just_as_good_according_to_the_engine')
        : tr('coach.almost_as_good_according_to_the_engine'));
    const text =
      !o.ok[plain(x)] || o.tag?.[plain(x)]?.includes('s')
        ? `${esc(a.endsWith('.') ? a : `${a}.`)} ${grund(o.pos(), x, '', -100 * loss)}`
        : esc(a);
    return loss <= -0.45 ? `${text} ${tr('coach.it_costs_about_half_a_pawn')}` : text;
  };
  // Moves that "Show me what happens" plays: those that fit the text, otherwise the first three of the calculation
  const folge = (o, x) => {
    const k = plain(x);
    return o.fo?.[k] != null ? o.fo[k].split(' ').filter(Boolean) : o.c[k] ? zeigen(o.pos(), x, o.c[k]) : [];
  };
  const uci = (fen, line) => {
    const g = new Chess(fen);
    const r = [];
    for (const s of line.split(' '))
      try {
        const m = g.move(s);
        r.push(m.from + m.to + (m.promotion || ''));
      } catch {
        break;
      }
    return r;
  };
  function after(o, x = o.r) {
    const rows = o.p.filter(([x, p, _l]) => p >= 2 || x === o.r).slice(0, 6);
    if (!rows.some((r) => plain(r[0]) === plain(o.r))) rows.unshift([o.r, 0, o.l[plain(o.r)]]);
    const mx = Math.max(1, ...rows.map((r) => r[1]));
    const wort = (x, l) => {
      const s = rang(o, x);
      return [
        s === 'gut' ? (l >= -0.12 ? tr('coach.very_good') : tr('coach.good')) : LABEL[s][0],
        ['fehler', 'grob'].includes(s) ? 'bad' : '',
      ];
    };
    return `<h2>${tr('coach.what_black_is_up_to')}</h2><p>${esc(o.i)}</p>
  ${rows.length > 1 ? `<h2>${tr('coach.what_others_play_here')}</h2><p class="crumb">${tr('coach.tap_a_move_and_i_will_explain', o.n < 60 ? ` ${tr('coach.the_numbers_are_based_on_few_games')}` : '')}</p><div class="rank">${rows.map(([x, p, l]) => `<button type="button" data-x="${x}"><b>${de(x)}</b><span class="tr"><i style="width:${(p / mx) * 100}%"></i></span><span>${p && o.n >= 20 ? tr('percent', p) : p ? '' : tr('rare')}</span><em class="${wort(x, l)[1]}">${wort(x, l)[0]}</em></button>`).join('')}</div><div id="ex"></div>` : ''}
  ${
    o.x.length
      ? `<h2>${plain(x) === plain(o.r) ? tr('coach.what_to_expect_next') : tr('coach.what_to_expect_after', de(o.r))}</h2>${o.nn < 60 ? `<p class="crumb">${tr('coach.this_is_based_on_few_games_and')}</p>` : ''}<ul class="nxt">${o.x
          .filter((y) => y[1] >= 2)
          .map(
            ([x, p, i]) =>
              `<li>${i ? `<a href="#a-${i}">…${de(x)}</a>` : `<b>…${de(x)}</b>`} <span>${o.nn < 20 ? '' : o.nn < 60 && p < 5 ? tr('rare') : `${tr('coach.in_of_100_cases', o.nn < 60 ? `${tr('about')} ${Math.round(p / 10) * 10}` : p)}`}</span></li>`,
          )
          .join('')}</ul>`
      : ''
  }
  <h2>${tr('coach.the_rule_behind_it')}</h2>${o.k.map((k, i) => rules(k, !i)).join('')}<div class="row"><a class="btn" href="#s-${o.id}">${tr('app.play_on_from_here')}</a></div>`;
  }
  const rules = (k, open) => {
    const r = K[k];
    return `<details class="rule" ${open ? 'open' : ''}><summary>${esc(r.n)}</summary><p><strong>${esc(r.r)}</strong></p><p>${esc(r.w)}</p><p>${tr('coach.exception', esc(r.x))}</p><p><a href="#w-${k}">${tr('coach.exercises_for_this_rule')}</a></p></details>`;
  };
  function bind(o, demo, t) {
    const e = $('.rank');
    if (!e) return;
    e.onclick = (v) => {
      const b = v.target.closest('button');
      if (!b || !alive(t)) return;
      const x = b.dataset.x;
      const k = plain(x);
      const good = k === plain(o.r);
      e.querySelectorAll('button').forEach((z) => z.setAttribute('aria-pressed', z === b));
      $('#ex').innerHTML =
        `<div class="fb"><p><strong>${de(x)}</strong>: ${good ? esc(o.w) : o.ok[k] ? okTxt(o, x) : o.no[k] ? esc(o.no[k]) : (([u, h]) => (u === 'opfer' ? `${tr('coach.the_move', h)}` : h) + (o.l[k] < -0.12 ? ` ${tr('coach.gives_you_more', de(o.r))}` : ''))(satz(o, x))}</p></div>`;
      const m = new Chess(o.pos().fen()).move(x);
      show(o.pos(), { arrows: [m.from + m.to], turn: tr('coach.before_your_move') });
      const F = folge(o, x);
      if (F.length && !good) {
        const d = $('#ex .fb');
        const z = document.createElement('button');
        z.type = 'button';
        z.textContent = tr('coach.show_me_what_follows');
        z.onclick = () => demo([x, ...F]);
        d.append(z);
      }
      requestAnimationFrame(() => sicht($('#ex')));
    };
  }

  /* ---------- Training sets ---------- */
  // next(lastWasBad)->{o,why}|null; total: number of exercises, if known
  function series({ title, crumb, next, total, ctx, again, back }) {
    const res = [];
    let bad = null;
    const run = () => {
      const n = next(bad);
      if (!n) return sum();
      task(n.o, {
        crumb:
          (crumb ? `${crumb} · ` : '') +
          (total
            ? `${tr('coach.position_of', title, res.length + 1, total)}`
            : `${tr('coach.position', title, res.length + 1)}`),
        why: n.why,
        done: (o, score, _, _x, wie) => {
          res.push([o, score, wie]);
          bad = score < 0.6 && o.kind === 'sit' ? o : null;
          const end = total && res.length >= total;
          setTimeout(() => {
            const b = $('#nx');
            if (b) b.onclick = end ? sum : run;
          });
          return `<div class="row"><button type="button" class="go" id="nx">${end ? tr('coach.to_the_results') : tr('coach.next_position')}</button></div>`;
        },
      });
    };
    const sum = () => {
      const p = stage(title, crumb);
      $('.stage').classList.add('results');
      const f = res.filter((r) => r[1] === 1).length;
      const by = {};
      A.next();
      show(new Chess(), { turn: tr('coach.round_finished') });
      res.forEach(([o, s]) => o.k.forEach((k) => (by[k] ??= []).push(s)));
      const L = Object.entries(by)
        .map(([k, a]) => [k, a.reduce((x, y) => x + y) / a.length])
        .sort((a, b) => a[1] - b[1]);
      const lo = L.filter((x) => x[1] < 0.7).slice(0, 3);
      // Praise only the rule that a solved position is about, not every rule that touches it
      const main = new Set(res.filter((r) => r[1] === 1).map(([o]) => (o.kind === 'kon' ? o.id : o.rk || o.k[0])));
      const hi = L.filter((x) => x[1] >= 0.9 && main.has(x[0])).slice(-3);
      if (ctx) mark(ctx);
      p.innerHTML =
        `<h2>${tr('app.of_solved_on_the_first_try', f, res.length)}</h2>${hi.length ? `<p>${tr('coach.you_had_these', hi.map((x) => esc(K[x[0]].n)).join(', '))}</p>` : ''}${lo.length ? `<p>${tr('coach.we_keep_working_on', lo.map((x) => `<a href="#w-${x[0]}">${esc(K[x[0]].n)}</a>`).join(', '))}</p>` : ''}<ul>${res.map(([o, _s, w]) => `<li><a href="#${o.kind === 'sit' ? 'a' : 'w'}-${o.id}">${esc(o.t)}</a>: ${w}</li>`).join('')}</ul>` +
        endRow(
          ctx,
          (again ? `<button type="button" id="again">${tr('coach.another_round')}</button>` : '') + (back || ''),
        );
      const g = $('#again');
      if (g) g.onclick = again;
    };
    run();
  }
  const list = (ids, why) => {
    let i = 0;
    return () => {
      if (i >= ids.length) return null;
      const id = ids[i++];
      return { o: id.kind ? id : norm(id), why: typeof why === 'function' ? why(id) : why || '' };
    };
  };
  function session(ctx, crumb) {
    const seen = new Set();
    series({
      title: tr('coach.coach_round'),
      crumb,
      ctx,
      total: 5,
      back: `<a class="btn" href="#coach">${tr('coach.to_the_coach')}</a>`,
      again: () => session(null, `<a href="#coach">${tr('app.coach')}</a>`),
      next: (bad) => {
        const n = choose(seen, bad);
        if (n) seen.add(n.o.kind === 'kon' ? `w:${n.o.id}` : n.o.id);
        return n;
      },
    });
  }
  function pack(g, ctx, crumb) {
    const all = SIT.filter((o) => o.g === +g);
    const open = all.filter((o) => !st(o.id)?.ok);
    const ids = open.length ? open : all;
    series({
      title: GR[g],
      crumb,
      ctx,
      total: ids.length,
      next: list(ids),
      again: () => pack(g, ctx, crumb),
      back: `<a class="btn" href="#antworten">${tr('coach.all_replies')}</a>`,
    });
  }
  const FROM = `<a href="#antworten">${tr('app.replies')}</a>`;
  function training(k) {
    const go = (title, ids) =>
      series({
        title,
        crumb: FROM,
        total: ids.length,
        next: list(ids),
        again: () => training(k),
        back: `<a class="btn" href="#antworten">${tr('coach.all_replies')}</a>`,
      });
    const byF = (a, b) => b.f - a.f;
    if (k === 'oft') {
      const n = SIT.filter((o) => !st(o.id)?.ok)
        .sort(byF)
        .slice(0, 10);
      return go(tr('coach.the_most_common'), n.length ? n : [...SIT].sort(byF).slice(0, 10));
    }
    if (k === 'schwach') {
      const n = SIT.filter(offen)
        .sort((a, b) => st(a.id).due - st(b.id).due)
        .slice(0, 10);
      return n.length ? go(tr('coach.for_review'), n) : answers();
    }
    return real();
  }
  // As in real games: Black replies by frequency until the game leaves the known area
  function real(ctx, crumb = FROM) {
    const roll = (L) => {
      const s = L.reduce((a, x) => a + x[1], 0);
      let r = Math.random() * s;
      for (const x of L) if ((r -= x[1]) <= 0) return x;
      return L[0];
    };
    // hist: the moves that were really played, because the same position can also arise by transposition
    let cur = sit(roll(FIRST.filter((x) => x[2]))[2]);
    let hist = cur.m;
    let games = 1;
    const res = [];
    const run = () => {
      task(norm(cur, hist), {
        crumb: `${tr('coach.game_of_3_move', crumb, games, cur.m.split(' ').length / 2 + 1)}`,
        done: (o, score, _, x, wie) => {
          res.push([o, score, wie]);
          const L = o.x.filter((x) => x[2]);
          const sum = L.reduce((a, x) => a + x[1], 0);
          let nx = null;
          if (L.length && sum >= 15) nx = roll(L);
          setTimeout(() => {
            const b = $('#nx');
            if (b)
              b.onclick = () => {
                if (nx) {
                  hist += ` ${cur.r} ${nx[0]}`;
                  cur = sit(nx[2]);
                  run();
                } else if (games < 3) {
                  games++;
                  cur = sit(roll(FIRST.filter((x) => x[2]))[2]);
                  hist = cur.m;
                  run();
                } else {
                  if (ctx) mark(ctx);
                  sumUp(res, ctx, crumb);
                }
              };
          });
          return `<div class="row"><button type="button" class="go" id="nx">${nx ? `${tr('coach.black_plays', de(nx[0]))}` : games < 3 ? tr('coach.opening_complete_next_game') : tr('coach.to_the_results')}</button></div>${nx && x && plain(x) !== plain(cur.r) ? `<p>${tr('coach.your_was_good_too_we_continue_with', de(x), de(cur.r))}</p>` : ''}${nx ? `<p class="crumb">${tr('coach.of_100_opponents_play_this_here', nx[1])}</p>` : ''}`;
        },
      });
    };
    run();
  }
  function sumUp(res, ctx, crumb) {
    const p = stage(tr('coach.three_games_like_in_real_life'), crumb);
    const f = res.filter((r) => r[1] === 1).length;
    A.next();
    show(new Chess(), { turn: tr('coach.round_finished') });
    p.innerHTML =
      `<h2>${tr('coach.of_moves_on_the_first_try', f, res.length)}</h2><p>${tr('coach.black_chose_the_replies_as_often_as')}</p><ul>${res.map(([o, _s, w]) => `<li><a href="#a-${o.id}">${esc(o.t)}</a>: ${w}</li>`).join('')}</ul>` +
      endRow(ctx, `<button type="button" id="again">${tr('coach.three_new_games')}</button>`);
    $('#again').onclick = () => real(ctx, crumb);
  }
  const one = (id, crumb) => {
    const o = sit(id);
    const i = SIT.indexOf(o);
    const n = SIT[i + 1];
    task(norm(o), {
      crumb: crumb || FROM,
      row: () =>
        `<div class="row">${n ? `<a class="btn go" href="#a-${n.id}">${tr('coach.next', esc(n.t))}</a>` : ''}<button type="button" id="rp">${tr('app.once_more')}</button></div>`,
    });
  };
  function concept(id) {
    const L = SIT.filter((o) => o.k.includes(id)).sort((a, b) => b.f - a.f);
    task(kon(id), {
      crumb: `<a href="#wissen">${tr('app.knowledge')}</a>`,
      row: () =>
        `<div class="row">${L.length ? `<button type="button" class="go" id="mr">${tr('practice.positions', Math.min(5, L.length))}</button>` : ''}<a class="btn" href="#wissen">${tr('coach.all_rules')}</a></div>`,
    });
    const h = main.querySelector('.side');
    h.addEventListener('click', (e) => {
      if (e.target.id === 'mr') {
        const ids = [...L].sort((a, b) => (st(a.id)?.box || 0) - (st(b.id)?.box || 0)).slice(0, 5);
        series({
          title: K[id].n,
          crumb: `<a href="#wissen">${tr('app.knowledge')}</a>`,
          total: ids.length,
          next: list(ids),
          back: `<a class="btn" href="#wissen">${tr('coach.all_rules')}</a>`,
        });
      }
    });
  }

  /* ---------- Overviews ---------- */
  const lvl = (b) =>
    `<span class="lvl" aria-hidden="true">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= b ? 'f' : ''}"></i>`).join('')}</span>`;
  let sortF = false;
  function answers() {
    A.next();
    const ok = SIT.filter((o) => st(o.id)?.ok).length;
    const d = SIT.filter(offen).length;
    const row = (o) => {
      const m = MP[o.mo] || 0;
      const mot = m > o.s;
      const f = o.f;
      const z = st(o.id);
      return `<li><a href="#a-${o.id}"><span class="nm"><i class="pane${z?.ok ? ' f' : ''}" aria-hidden="true"></i>${esc(o.t)}</span><span class="pc1"><span class="tr"><i style="width:${Math.min(100, f * 1.25)}%"></i></span><b>${pct(f)} %</b></span><span class="sub">${mot ? tr('coach.at_any_time', esc(label(o.mo).replace(/^die /, ''))) : tr('coach.exactly_this_position')}</span>${z ? `<span class="sb">${lvl(z.box)}<span class="vh">${tr('coach.level_of_5', z.box)}</span></span>` : `<span class="sb">${tr('coach.new')}</span>`}</a></li>`;
    };
    main.innerHTML = `<div class="answers-city"><div class="pan"><div class="city">${skyline()}</div></div></div><div class="wrap"><h1>${tr('coach.130_replies')}</h1><p>${tr('coach.this_is_what_you_will_face_when')}</p>
  <div class="row"><a class="btn go" href="#t-oft">${tr('coach.most_common_first')}</a><a class="btn" href="#t-echt">${tr('coach.like_in_real_games')}</a>${d ? `<a class="btn" href="#t-schwach">${tr('coach.for_review_2', d)}</a>` : ''}</div>
  <p>${tr('coach.of_solved_the_bar_shows_in_how', ok, SIT.length)}</p>
  <div class="row"><button type="button" id="s0" aria-pressed="${!sortF}">${tr('coach.by_topic')}</button><button type="button" id="s1" aria-pressed="${sortF}">${tr('coach.by_frequency')}</button></div>
  ${
    sortF
      ? (
          (M, E) =>
            `<h2>${tr('coach.exactly_this_position_2')}</h2><p>${tr('coach.this_is_how_often_it_is_on')}</p><ul class="ans">${E.map(row).join('')}</ul><h2>${tr('coach.moves_that_show_up_in_many_positions')}</h2><p>${tr('coach.here_only_blacks_move_counts_no_matter')}</p><ul class="ans">${M.map(row).join('')}</ul>`
        )(
          SIT.filter((o) => (MP[o.mo] || 0) > o.s).sort((a, b) => MP[b.mo] - MP[a.mo]),
          SIT.filter((o) => (MP[o.mo] || 0) <= o.s).sort((a, b) => b.s - a.s),
        )
      : GR.slice(1)
          .map((n, i) => {
            const L = SIT.filter((o) => o.g === i + 1);
            return `<section><div class="gh"><h2>${esc(n)}</h2><a class="btn" href="#k-${i + 1}">${tr('coach.of_practice', L.filter((o) => st(o.id)?.ok).length, L.length)}</a></div><ul class="ans">${L.map(row).join('')}</ul></section>`;
          })
          .join('')
  }
  <p class="crumb">${tr('coach.source_148_597_rated_lichess_games_with')}</p></div>`;
    light(S());
    $('#s0').onclick = () => {
      sortF = false;
      answers();
    };
    $('#s1').onclick = () => {
      sortF = true;
      answers();
    };
  }
  function wissen() {
    A.next();
    main.innerHTML = `<div class="wrap"><h1>${tr('app.knowledge')}</h1><p>${tr('coach.forty_rules_behind_the_moves_each_one')}</p><div class="row"><a class="btn" href="#merkblatt">${tr('app.cheat_sheet')}</a><a class="btn" href="#partien">${tr('app.master_games')}</a></div>
  ${KG.map(
    (n, g) =>
      `<section><h2>${n}</h2><ul class="ans kn">${Object.entries(K)
        .filter(([, o]) => o.g === g)
        .map(
          ([k, o]) =>
            `<li><a href="#w-${k}"><span class="nm">${esc(o.n)}</span><span class="sub">${esc(o.r)}</span><span class="sb">${lvl2(k)}${kState(k)[0]}</span></a></li>`,
        )
        .join('')}</ul></section>`,
  ).join('')}</div>`;
  }
  const lvl2 = (k) =>
    `<span class="lvl" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= kState(k)[1] ? 'f' : ''}"></i>`).join('')}</span>`;
  function advice() {
    const n = choose();
    const d = dueSit().length;
    return { n, d, w: weak().slice(0, 3) };
  }
  function hub() {
    A.next();
    const { n, d, w } = advice();
    const seen = Object.values(S().sit).length;
    main.innerHTML = `<div class="wrap"><div class="meet"><div><h1>${tr('coach.your_coach')}</h1><p>${tr('coach.the_coach_does_not_tell_you_the')}</p>
  <section class="box cw"><h2>${tr('coach.round_with_five_positions')}</h2><p>${tr('coach.the_coach_picks_what_helps_you_most')}</p>${n ? `<p>${tr('coach.first_up', esc(n.o.t), esc(n.why))}</p>` : ''}<div class="row"><a class="btn go" href="#runde">${tr('coach.start_the_round')}</a></div></section></div><img src="${gentleman}" alt="" width="448" height="897"></div>
  <h2>${tr('coach.what_the_coach_knows_about_you')}</h2>${seen || w.length ? `<p>${tr('coach.of_positions_practiced', seen, SIT.length, d ? tr('positions.due', d) : '')}</p>` : `<p>${tr('coach.nothing_yet_after_the_first_round_you')}</p>`}
  ${[
    [3, tr('coach.solid_2')],
    [2, tr('coach.building_up')],
    [1, tr('coach.shaky_2')],
  ]
    .map(([v, t]) => [t, Object.keys(K).filter((k) => kState(k)[1] === v)])
    .filter((x) => x[1].length)
    .map(([t, L]) => `<p><strong>${t}:</strong> ${L.map((k) => `<a href="#w-${k}">${esc(K[k].n)}</a>`).join(', ')}</p>`)
    .join('')}<div class="row"><a class="btn" href="#wissen">${tr('coach.see_all_rules')}</a></div></div>`;
  }

  return {
    pruef,
    probe,
    grund,
    theme,
    ladder,
    task,
    session,
    pack,
    real,
    training,
    one,
    concept,
    answers,
    wissen,
    hub,
    advice,
    dueSit,
    label,
    freq,
  };
}
