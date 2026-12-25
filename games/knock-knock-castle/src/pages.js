// All kinds of pages. Every function is done when the child has finished the page.
import { locale, tr } from '../../../src/kit/i18n.js';
import { TUT } from './acts.js';
import { Brett } from './board.js';
import * as C from './chess.js';
import { PFIG } from './lines.js';
import { img } from './media.js';
import * as R from './rules.js';
import { fx, musik, sag, spiele, still } from './sound.js';
import {
  $,
  anim,
  beben,
  bild,
  duell,
  EFFEKTE,
  effekt,
  esc,
  figbild,
  hand,
  hol,
  ICON,
  konfetti,
  krach,
  mach,
  misch,
  mitte,
  pop,
  ruhig,
  sprueh,
  tuer,
  wackel,
  wahlaus,
  warte,
  zuf,
  zustand,
} from './stage.js';
import { ALLGEMEIN, FIG, HELDEN, POOLWER } from './story.js';

const nm = (w) => (w === 'erzaehler' ? '' : (zustand.frueh && FIG[w].vorher) || FIG[w].name);
// Arranges things again when the device is turned
const beiGroesse = (el, f) => {
  f();
  const o = new ResizeObserver(() => (el.isConnected ? f() : o.disconnect()));
  o.observe(el);
};
const ortbild = (o) => `url(${img(`b_${o}`)})`;
export const setzeOrt = (o) => {
  const e = $('#ort');
  if (e.dataset.o === o) return;
  e.dataset.o = o;
  e.style.backgroundImage = ortbild(o);
  e.replaceChildren();
  hol(img(`b_${o}`));
};
export const allg = (k, t) => {
  const v = ALLGEMEIN[k];
  if (Array.isArray(v)) {
    const i = Math.floor(Math.random() * v.length);
    return [`x.${k}.${i}`, v[i]];
  }
  const z = [v[t]].flat();
  const i = Math.floor(Math.random() * z.length);
  return [`x.${k}.${t}.${i}`, z[i]];
};
// Why was that wrong? The bubble shows the reason for a moment, also for families without sound.
const GRUND = new Set(
  'nein imweg zuerst daneben doppelt andere aua zurueck kette schraeg leer achtung fastschach fastmatt fastgabel fastrette nochschach'.split(
    ' ',
  ),
);
function zeigGrund(k, t, text) {
  const b = $('.spielseite .blase');
  if (!b || !GRUND.has(k)) return;
  const wer = b.dataset.wer === 'zack' && t === 'B' ? 'zack' : t ? PFIG[t] : POOLWER[k];
  if (!b.vorher) {
    b.vorher = b.innerHTML;
    b.style.height = `${b.offsetHeight}px`; // The board must not move
  }
  b.innerHTML = innenblase(wer, text);
  b.classList.add('grund');
  for (let g = 100; g > 70 && b.scrollHeight > b.clientHeight; g -= 5) b.lastElementChild.style.fontSize = `${g}%`;
  clearTimeout(b.uhr);
  b.uhr = setTimeout(() => ohneGrund(b), 3600);
}
function ohneGrund(b) {
  clearTimeout(b.uhr);
  if (b.vorher) b.innerHTML = b.vorher;
  b.vorher = null;
  b.style.height = '';
  b.classList.remove('grund');
}
export const ruf = (k, t) => {
  const [id, text] = allg(k, t);
  zeigGrund(k, t, text);
  return sag(id, text);
};

// Why can the piece not go there? A wall in the way is another reason than a wrong direction.
const gehtNicht = (B, i, j) => {
  const S = B.S;
  const q = R.hindernis(S, i, j);
  if (q >= 0) B.schuettel(q);
  return ruf(q >= 0 ? 'imweg' : 'nein', S.zauber?.[S.b[i]] || S.b[i]);
};

const innenblase = (wer, text) => `${nm(wer) ? `<b>${esc(nm(wer))}</b>` : ''}<span>${esc(text)}</span>`;
const blase = (wer, text) => `<div class="blase" data-wer="${wer}" aria-live="polite">${innenblase(wer, text)}</div>`;
const sage = (ui, wer, text) => {
  const b = $('.blase', ui);
  ohneGrund(b);
  b.innerHTML = innenblase(wer, text);
};
const figur = (src, kl) => `<div class="fig ${kl}"><div class="atmet"><img src="${src}" alt=""></div></div>`;
// Speaks a line and lets the character wobble
export async function sprich(X, id, text, fig) {
  X.letzte = () => sprich(X, id, text, fig);
  fig?.classList.add('spricht');
  await X.h(sag(id, text));
  fig?.classList.remove('spricht');
}
const knopfWeiter = (ui) =>
  new Promise((r) => {
    let b = $('.weiter', ui);
    if (!b) {
      b = mach(`<button type="button" class="weiter" aria-label="${tr('app.go_on')}">${ICON.pfeil}</button>`);
      ui.append(b);
      anim(
        b,
        [
          { opacity: 0, transform: 'scale(.3)' },
          { opacity: 0, transform: 'scale(.3)', offset: 0.65 },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 1000 },
      );
    }
    const t0 = performance.now();
    b.onclick = () => {
      if (performance.now() - t0 < 900) return;
      fx('tipp');
      still();
      r();
    };
  }); // short lock against wild tapping
const tick = (f) =>
  f?.addEventListener('pointerdown', () => {
    fx('plopp');
    anim(
      f.firstElementChild,
      [
        { transform: 'scale(1.12,.84)' },
        { transform: 'scale(.92,1.12) translateY(-5%)', offset: 0.4 },
        { transform: 'none' },
      ],
      { duration: 420 },
    );
  });
const setz = (X, html) => {
  const u = mach(html);
  X.el.replaceChildren(u);
  return u;
};
const spielseite = (X, wer, pose, text, { hilfe = true, fuss = '', klasse = '' } = {}) =>
  setz(
    X,
    `<section class="spielseite ${klasse}"><div class="kopf"><div class="wer"><div class="atmet"><img src="${wer === 'erzaehler' ? figbild(zustand.held) : figbild(wer, pose)}" alt=""></div></div>${blase(wer, text)}</div><div class="feldplatz"></div><div class="fuss">${hilfe ? `<button type="button" class="rund hilfe" aria-label="${tr('page.help')}"><img src="${img('d_birne')}" alt=""></button>` : ''}${fuss}</div></section>`,
  );
const BALKEN = `<div class="balken" role="img" aria-label="${tr('page.strength')}"><i></i></div>`;

/* ---- Door ---- */
export async function tuerseite(X, t, T) {
  const wer = T.gast;
  const ui = setz(
    X,
    `<section class="tuerseite">${blase('erzaehler', T.tuer)}<div class="halter">${tuer(t, { gast: T.boss ? img(T.schatten) : figbild(wer, T.gastpose || (FIG[wer].pose && !T.boss && FIG[wer].pose) || '') })}</div><div class="punkte"><i></i><i></i><i></i></div></section>`,
  );
  const tu = $('.tuer', ui);
  const innen = $('.innen img', tu);
  if (innen && T.schatten && !T.boss) innen.src = img(T.schatten);
  fx(T.laut);
  wackel(tu);
  // Doors with a round window: somebody looks out
  if (t % 6 === 1)
    $('.blatt', tu).append(
      mach(
        '<svg class="augen" viewBox="0 0 100 133" preserveAspectRatio="none" aria-hidden="true"><clipPath id="guck"><circle cx="50" cy="42" r="13.500"/></clipPath><g clip-path="url(#guck)"><g class="blick"><path d="M34 60V44a16 16 0 0 1 32 0v16z" fill="#1c1433"/><g fill="#fff"><ellipse cx="44.500" cy="44" rx="4.500" ry="5.500"/><ellipse cx="55.500" cy="44" rx="4.500" ry="5.500"/></g><g fill="#1c1433"><circle cx="45.500" cy="45" r="2.200"/><circle cx="54.500" cy="45" r="2.200"/></g></g></g></svg>',
      ),
    );
  const k = mach(`<button type="button" class="klopfen" aria-label="${tr('page.knock_on_the_door')}"></button>`);
  tu.append(k);
  const h = hand(tu);
  let n = 0;
  const wieder = setInterval(() => {
    if (!X.lebt()) return clearInterval(wieder);
    if (n < 3) {
      fx(T.laut);
      wackel(tu);
    }
  }, 5200);
  sprich(X, `${t}.tuer`, T.tuer);
  await new Promise(
    (r) =>
      (k.onclick = () => {
        if (n >= 3) return;
        h.remove();
        fx('klopf');
        $$('.punkte i', ui)[n].classList.add('da');
        n++;
        anim(
          tu,
          [
            { transform: 'none' },
            { transform: 'scale(.965) rotate(.6deg)' },
            { transform: 'scale(1.015)' },
            { transform: 'none' },
          ],
          { duration: 200 },
        );
        if (n === 3) r();
      }),
  );
  clearInterval(wieder);
  still();
  await X.h(warte(420));
  fx('knarz');
  k.remove();
  const bl = $('.blatt', tu);
  await X.h(
    anim(
      bl,
      [{ transform: 'none' }, { transform: 'rotateY(-12deg)', offset: 0.35 }, { transform: 'rotateY(-108deg)' }],
      { duration: 1150, easing: 'ease-in-out', fill: 'forwards' },
    ),
  );
  if (innen) pop(innen);
  const [x, y] = mitte(tu);
  sprueh(x, y, 'stern', 16, 220);
  await X.h(warte(500));
  await X.h(
    anim(
      tu,
      [
        { transform: 'none', opacity: 1 },
        { transform: 'scale(3.2)', opacity: 0 },
      ],
      { duration: 520, easing: 'ease-in', fill: 'forwards' },
    ),
  );
}
const $$ = (s, e) => [...e.querySelectorAll(s)];

/* ---- Somebody says something ---- */
async function sagen(p, X) {
  const held = p.wer === 'erzaehler' ? p.held || (X.t ? '' : null) : null;
  const haupt = p.wer !== 'erzaehler' ? figbild(p.wer, p.pose) : held !== null ? figbild(zustand.held, held) : '';
  let f = '';
  if (p.alle)
    f = [
      'rumms',
      'moppel_froh',
      'donna',
      'hoppla',
      'kruemel',
      'stampfer_lieb',
      'uhu',
      'grummel_lieb',
      'blech',
      'flocke',
    ]
      .map(
        (n, i) =>
          `<div class="fig" style="left:${i * 9.6 - 3}%;bottom:${i % 2 ? 24 : 12}%;width:24%;height:42%;z-index:${i % 2 ? 1 : 2}"><div class="atmet"><img src="${img(n)}" alt=""></div></div>`,
      )
      .join('');
  if (p.felder) f += '<div class="felder"><i class="hell"></i><i class="dunkel"></i></div>';
  if (p.mit) f += figur(figbild(p.mit), 'links');
  if (p.mit2) f += figur(figbild(p.mit2), 'rechts');
  if (haupt) f += figur(haupt, `haupt${p.fx === 'huepfen' || p.fx === 'disko' ? ' huepft' : ''}`);
  if (p.kaefig)
    f += `<div class="kaefig"><svg viewBox="0 0 200 260" preserveAspectRatio="none">${[14, 48, 82, 118, 152, 186].map((x) => `<path d="M${x} 250V${70 - Math.sin(((x - 14) / 172) * 3.14) * 46}" stroke="#1c1433" stroke-width="12"/><path d="M${x} 250V${70 - Math.sin(((x - 14) / 172) * 3.14) * 46}" stroke="#8feaf5" stroke-width="7"/>`).join('')}<path d="M10 72Q100-24 190 72" fill="none" stroke="#1c1433" stroke-width="13"/><path d="M10 72Q100-24 190 72" fill="none" stroke="#8feaf5" stroke-width="7"/><rect x="4" y="244" width="192" height="14" rx="5" fill="#8feaf5" stroke="#1c1433" stroke-width="4"/></svg></div>`;
  if (p.ding)
    f += `<div class="fig ding">${/stern|krone|goldmaus/.test(p.ding) ? '<div class="strahl"></div>' : ''}<div class="atmet" style="animation-name:schweb"><img src="${bild(p.ding)}" alt=""></div></div>`;
  const ui = setz(X, `<section class="sag">${blase(p.wer, p.text)}<div class="platz">${f}</div></section>`);
  const figs = $$('.fig', ui);
  const h = $('.haupt', ui);
  await X.h(Promise.race([Promise.all(figs.map((g) => hol($('img', g).src))), warte(900)]));
  if (p.dunkel) ui.append(mach('<div class="dunkelheit" style="transform:translate(50vw,62vh)"></div>'));
  // Each square lies exactly under the feet of its character, whatever the size of the screen
  const flaeche = $('.felder', ui);
  if (flaeche)
    beiGroesse(flaeche.parentElement, () =>
      [$('.links', ui), h].forEach((g, i) => {
        const q = flaeche.children[i];
        const breit = Math.min(g.offsetWidth, g.offsetHeight * 0.62) * 1.05;
        q.style.width = `${breit}px`;
        q.style.left = `${g.offsetLeft + g.offsetWidth / 2 - breit / 2}px`;
      }),
    );
  figs.forEach((g, i) => {
    tick(g);
    pop(g, g.classList.contains('ding') ? 380 : i * 70);
  });
  if (h) fx('hopp');
  if (p.maus) X.app.maus($('.platz', ui), p.maus, X);
  if (p.tuerauf) {
    const tu = mach(tuer(X.t + X.nr));
    tu.style.cssText += ';position:absolute;left:50%;bottom:0;height:100%;translate:-50% 0;z-index:9';
    $('.platz', ui).append(tu);
    fx('klick');
    await X.h(warte(350));
    fx('knarz');
    await X.h(
      anim($('.blatt', tu), [{ transform: 'none' }, { transform: 'rotateY(-108deg)' }], {
        duration: 800,
        fill: 'forwards',
      }),
    );
    await X.h(
      anim(
        tu,
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: 'scale(1.5)' },
        ],
        { duration: 350, fill: 'forwards' },
      ),
    );
    tu.remove();
  }
  if (p.fx) setTimeout(() => X.lebt() && EFFEKTE[p.fx]?.(), 260);
  let li;
  if (p.fx === 'disko') {
    musik('fest');
    const l = mach('<div class="licht"></div>');
    $('.platz', ui).prepend(l);
    let k = 0;
    li = setInterval(() => {
      if (!l.isConnected) return clearInterval(li);
      l.style.background = ['#ff4fa3', '#ffd23f', '#4fd0ff', '#7dff8a'][k++ % 4];
    }, 420);
  }
  const w = knopfWeiter(ui);
  const b = $('.weiter', ui);
  sprich(X, X.id, p.text, h).then(() => b.classList.add('ruft'));
  await X.h(w);
  if (p.platzt) {
    EFFEKTE.knall();
    sprueh(...mitte(h), '#2b2540', 26, 320);
    await X.h(
      anim(
        h,
        [
          { transform: 'none', opacity: 1 },
          { transform: 'scale(1.12,.9)', opacity: 1, offset: 0.25 },
          { transform: 'scale(1.4)', opacity: 1, offset: 0.6 },
          { transform: 'scale(2)', opacity: 0 },
        ],
        { duration: 620, fill: 'forwards' },
      ),
    );
    await X.h(warte(350));
  }
  clearInterval(li);
  if (p.fx === 'disko') musik(null);
}

/* ---- Chess puzzle ---- */
async function raetsel(p, X, ui, textid) {
  const S0 = R.aufbau(p);
  const platz = $('.feldplatz', ui);
  const wer = $('.wer', ui);
  const B = new Brett(platz, S0, {
    ding: p.ding || 'stern',
    wand: p.wand || 'mauer',
    klasse: p.leuchtet ? 'leuchtet' : '',
    nurHieb: !!p.schraeg || !!p.kette || p.art === 'schlag1',
  });
  anim(
    B.el,
    [
      { transform: 'rotateX(70deg) scale(.6)', opacity: 0 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 420 },
  );
  if (p.zeig) B.rot(true);
  let uhr;
  let stufe = 0;
  let fehler = 0;
  let h = null;
  let gezeigt = -1; // Square under the hand
  let hilf; // Every kind of puzzle has its own help. Declare it here, because `tipp()` starts before the end of this function.
  let ok;
  const fertig = new Promise((r) => (ok = r));
  // Small children do not wait long. On the first days the hand comes earlier.
  const klein = X.t > 0 && X.t < 5;
  const geduld = klein ? 1 : 2;
  const weghand = () => {
    h?.remove();
    h = null;
    B.f.forEach((b) => b.classList.remove('hilf'));
  };
  const zeigauf = (i) => {
    weghand();
    gezeigt = i;
    h = hand(B.el);
    const w = B.S.w;
    h.style.left = `calc(var(--q)*${(i % w) + 0.35})`;
    h.style.top = `calc(var(--q)*${Math.floor(i / w) + 0.4})`;
    B.f[i].classList.add('hilf');
  };
  const start = () => {
    clearTimeout(uhr);
    uhr = setTimeout(
      () => {
        if (X.lebt() && B.el.isConnected && !B.sperre) hilf();
      },
      klein ? 5000 : 9000,
    );
  };
  const ruhe = () => {
    B.sperre = true;
    B.gemerkt = null;
    clearTimeout(uhr);
    weghand();
  };
  $('.hilfe', ui).onclick = () => {
    if (!B.sperre) {
      fx('pling');
      hilf();
    }
  };
  if (p.art === 'tipp') {
    await tipp();
    return B;
  }
  hilf = () => {
    const l = R.weg(p, B.S);
    if (!l) return;
    const [i, j] = l[0];
    const viele = C.figuren(B.S, true).filter((x) => C.legal(B.S, x).length).length > 1;
    if (viele && stufe === 0 && B.wahl !== i) {
      stufe = 1;
      zeigauf(i);
    } else {
      stufe = 0;
      if (B.wahl !== i) B.waehle(i);
      zeigauf(j);
    }
    start();
  };
  const auswahl = (i) => {
    const m = C.figuren(B.S, true).filter((x) => C.legal(B.S, x).length);
    if (i !== undefined && m.includes(i)) B.waehle(i);
    else if (m.length === 1) B.waehle(m[0]);
    else {
      B.wahl = null;
      B.aus();
    }
  };
  const zurueck = async () => {
    ruf('zurueck');
    await X.h(warte(1000));
    B.neu(S0);
    if (p.zeig) B.rot(true);
    auswahl();
  };
  B.ohne = () => {
    fx('falsch');
    C.figuren(B.S, true).forEach((x) => B.schuettel(x));
    ruf('zuerst');
    if (++fehler >= geduld) {
      fehler = 0;
      hilf();
    } else start();
  };
  B.gewaehlt = (i) => {
    if (!h || B.sperre) return;
    if (gezeigt === i) return hilf(); // The child took the piece under the hand: now show the square
    const l = R.weg(p, B.S);
    if (l && l[0][0] === i) return;
    weghand();
    stufe = 0;
    start();
  };
  B.ruf = async (i, j) => {
    const S = B.S;
    const T = S.b[i];
    weghand();
    if (!C.legal(S, i).includes(j)) {
      fx('falsch');
      B.schuettel(i);
      B.lock(j);
      C.zuege(S, i).includes(j) && C.schach(S, true)
        ? ruf('nochschach')
        : T === 'P' && !S.zauber?.P && j === i - 2 * S.w
          ? ruf('doppelt')
          : gehtNicht(B, i, j);
      if (++fehler >= geduld) {
        fehler = 0;
        stufe = 1;
        hilf();
      } else start();
      return;
    }
    const z = R.zug(p, S, i, j);
    const vorher = R.weg(p, S);
    const hieb = C.dunkel(S.b[j]);
    ruhe();
    if (p.welcher && !z.nein && !z.fertig && !hieb && vorher && vorher[0][0] !== i) z.nein = 'andere';
    if (z.nein) {
      const zur = await X.h2(B.gehe(i, j, z.n, { zurueck: true }));
      fx('falsch');
      if (z.nein === 'aua') {
        B.rot(true);
        if (z.von !== undefined) B.stups(z.von, j);
        ruf('aua', T);
        await X.h(warte(1100));
      } else if (z.nein === 'fastmatt') {
        const m = C.alle(z.n, false);
        const f = m.find((m) => z.n.b[m[0]] === 'k') || m[0];
        const s = Promise.race([ruf('fastmatt'), warte(2200)]);
        await X.h(warte(500));
        if (f && f[1] !== j) await X.h(B.stups(f[0], f[1], 1));
        else if (f) await X.h(B.stups(f[0], j));
        await X.h(s);
      } else if (z.nein === 'schraeg') {
        ruf('schraeg');
        await X.h(warte(450));
        fehler = geduld;
      } else {
        const k = z.nein === 'fastmatt2' ? 'fastschach' : z.nein;
        if (z.von !== undefined) B.stups(z.von, j);
        ruf(k);
        await X.h(warte(450));
      }
      await X.h(zur());
      if (z.nein === 'aua' && !p.zeig) setTimeout(() => B.el.isConnected && B.rot(false), 1400);
      B.sperre = false;
      B.waehle(i);
      // A child that corrects itself quickly is not ignored
      const q = B.gemerkt;
      if (q !== null && q !== j && C.legal(B.S, i).includes(q)) return B.ruf(i, q);
      if (++fehler >= geduld) {
        fehler = 0;
        stufe = 1;
        hilf();
      } else start();
      return;
    }
    ohneGrund($('.blase', ui)); // The move is right: an old reason must not stay
    await X.h(B.gehe(i, j, z.n));
    if (p.zeig) B.rot(true);
    if (z.fertig) {
      B.aus();
      B.rot(false);
      if (z.ruf) {
        beben(8);
        ruf(z.ruf);
        await X.h(krach(z.ruf === 'matt' ? tr('page.checkmate') : tr('page.check'), '#f0403f', 1300));
      } else if (p.art === 'gabel') {
        fx('blitz');
        for (const x of C.zuege(z.n, j))
          if (C.dunkel(z.n.b[x])) {
            B.schuettel(x);
            sprueh(...mitte(B.fg[x]), 'stern', 7, 60);
          }
        await X.h(warte(900));
      }
      return ok();
    }
    if (!R.weg(p, z.n)) {
      await X.h(warte(350));
      await zurueck();
    } else {
      if (hieb) ruf('hat', T);
      else if (z.n.dinge.size < S.dinge.size || (R.weg(p, z.n) || []).length < (vorher || []).length) ruf('ja', T);
      auswahl(j);
    }
    B.sperre = false;
    fehler = 0;
    stufe = 0;
    start();
  };
  auswahl();
  sprich(X, textid, p.text, wer).then(start);
  start();
  await X.h(fertig);
  clearTimeout(uhr);
  return B;

  async function tipp() {
    const S = B.S;
    const soll = new Set(R.felder(p, S));
    const was = p.was;
    let los = false;
    if (was === 'spiegel') B.el.append(mach('<div class="linie"></div>'));
    const geister = () =>
      C.figuren(S, false)
        .map((i) => B.fg[i])
        .filter(Boolean);
    const zeigen = async () => {
      geister().forEach((g) => (g.style.opacity = 1));
      await X.h(warte(2600));
      fx('geist');
      await Promise.all(
        geister()
          .filter((g) => !g.dataset.da)
          .map((g) => anim(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 600 }).then(() => (g.style.opacity = 0))),
      );
      los = true;
    };
    hilf = () => {
      if (was === 'geist' && stufe === 0) {
        stufe = 1;
        if (los) {
          los = false;
          zeigen().then(start);
        }
        return;
      }
      if (was === 'kreuz') {
        const [a, b] = C.figuren(S, true);
        const zug = stufe === 0 ? a : b;
        if (stufe < 2) {
          C.zuege(S, zug).forEach((i) => B.f[i].classList.add('spur'));
          B.schuettel(zug);
          stufe++;
          return start();
        }
      }
      if (was === 'bedroht' && stufe === 0) {
        const v = C.angreifer(S, [...soll][0], false)[0];
        B.schuettel(v);
        C.zuege(S, v).forEach((i) => B.f[i].classList.add('spur'));
        stufe = 1;
        return start();
      }
      if (was === 'treffer' && stufe === 0) {
        C.zuege(S, C.figuren(S, true)[0]).forEach((i) => B.f[i].classList.add('spur'));
        stufe = 1;
        return start();
      }
      zeigauf([...soll][0]);
      start();
    };
    B.tippe = async (i) => {
      if (!los) return;
      weghand();
      // Tapping a hero is a question, not a mistake: it shows where this hero can go
      if (was === 'kreuz' && C.weiss(S.b[i])) {
        fx('tipp');
        B.schuettel(i);
        C.zuege(S, i).forEach((x) => B.f[x].classList.add('spur'));
        return start();
      }
      if (soll.has(i)) {
        soll.delete(i);
        const [x, y] = mitte(B.f[i]);
        sprueh(x, y, 'stern', 10, 80);
        fx('stern');
        B.f[i].classList.add('an');
        if (was === 'treffer') {
          const o = B.fg[i];
          fx('schlag');
          anim(o, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).then(() => o.remove());
        }
        if (was === 'geist') {
          B.fg[i].style.opacity = 1;
          B.fg[i].dataset.da = 1;
          fx('blubb');
          stufe = 0;
        }
        if (was === 'spiegel') {
          const q = Math.floor(i / S.w) * S.w + S.w - 1 - (i % S.w);
          const g = B.fg[q].cloneNode(true);
          g.style.setProperty('--x', i % S.w);
          g.firstElementChild.style.scale = '-1 1';
          B.el.append(g);
          pop(g.firstElementChild);
        }
        if (was === 'kreuz') {
          const g = mach(
            `<div class="fg ding" style="--x:${i % S.w};--y:${Math.floor(i / S.w)}"><img src="${bild(p.ding || 'stern')}" alt=""></div>`,
          );
          B.el.append(g);
          pop(g.firstElementChild);
        }
        if (was === 'bedroht') {
          const v = C.angreifer(S, i, false)[0];
          B.stups(v, i);
        }
        if (!soll.size) {
          B.sperre = true;
          clearTimeout(uhr);
          await X.h(warte(900));
          ok();
        } else start();
      } else {
        fx('falsch');
        wackel(B.f[i]);
        const g = B.fg[i];
        if (g) wackel(g.firstElementChild);
        ruf('daneben');
        if (++fehler >= geduld) {
          fehler = 0;
          hilf();
        } else start();
      }
    };
    const v = sprich(X, textid, p.text, wer);
    if (was === 'geist') {
      await v;
      await zeigen();
    } else los = true;
    start();
    await X.h(fertig);
  }
}
const LOB = async (X, B) => {
  const [x, y] = mitte(B.el);
  sprueh(x, y, 'stern', 22, 240);
  fx('tada');
  const v = ruf('lob');
  for (const i in B.fg)
    if (C.weiss(B.S.b[i]))
      anim(
        B.fg[i].firstElementChild,
        [0, -22, 0, -14, 0].map((k) => ({ transform: `translateY(${k}%)` })),
        { duration: 900 },
      );
  await X.h(Promise.all([v, warte(1200)]));
};
async function schach(p, X) {
  const ui = spielseite(X, p.wer, p.pose, p.text);
  if (p.schloss) {
    const s = mach(
      `<div style="position:relative;width:62px;height:62px"><img src="${img('d_schluessel')}" alt="" style="width:62px"></div>`,
    );
    $('.fuss', ui).append(s);
  }
  const B = await raetsel(p, X, ui, X.id);
  if (p.schloss) {
    fx('klick');
    await X.h(krach(tr('page.click'), '#ffb52f', 800));
  }
  await LOB(X, B);
}

/* ---- Fight ---- */
async function kampf(p, X) {
  musik('kampf');
  const n = p.runden.length;
  let leben = n;
  for (let k = 0; k < n; k++) {
    const r = p.runden[k];
    const ui = spielseite(X, r.wer, r.pose, r.text, { klasse: 'zweikampf' });
    const g = mach(
      `<div class="wer gegner"><div class="atmet"><img src="${img(p.wer)}" alt=""></div><div class="herzen">${Array.from({ length: n }, (_, i) => (i < leben ? ICON.herz : ICON.herzleer)).join('')}</div></div>`,
    );
    $('.kopf', ui).append(g);
    if (!k) pop(g.firstElementChild);
    await raetsel(r, X, ui, `${X.id}.r${k}`);
    leben--;
    await X.h(duell(r.wer, k === n - 1 && p.schreck ? p.schreck : p.wer));
    if (!X.lebt()) return X.h();
    $('.herzen', g).children[leben].outerHTML = ICON.herzleer;
    const kopf = $('.kopf', ui);
    kopf.classList.add('rechts');
    sage(kopf, p.wer, p.spruch[k]);
    wackel(g.firstElementChild);
    await sprich(X, `${X.id}.s${k}`, p.spruch[k], g);
    await X.h(warte(350));
  }
  await haue(X, p.schreck || p.wer, tr('page.your_turn_tap_really_fast'), null);
  musik(null);
}
async function haue(X, gegner, text, id) {
  const ui = setz(
    X,
    `<section class="sag">${blase('erzaehler', text)}<div class="platz">${figur(img(gegner), 'haupt')}</div><div class="unten" style="align-items:center;padding:0 16px">${BALKEN}<button type="button" class="rund" id="hau" aria-label="${tr('page.bop')}" style="position:relative;width:112px;height:112px;background:var(--gelb)"><img src="${img('d_handschuh')}" alt="" style="width:78px;height:78px"></button></div></section>`,
  );
  const f = $('.haupt', ui);
  const i = $('.balken i', ui);
  const b = $('#hau', ui);
  f.style.bottom = '20%';
  f.style.height = '74%';
  pop(f);
  const h = hand(b);
  let n = 0;
  if (id) sprich(X, id, text, f);
  else ruf('hau');
  await X.h(
    new Promise(
      (r) =>
        // A child hits the glove or the monster itself.
        (b.onclick = f.onclick =
          () => {
            if (n >= 16) return;
            h.remove();
            n++;
            i.style.setProperty('--p', n / 16);
            fx(n % 2 ? 'schlag' : 'klopf');
            anim(b, [{ transform: 'scale(.86)' }, { transform: 'none' }], { duration: 130 });
            const [x, y] = mitte(f);
            const t = mach(
              `<div class="teil" style="left:${x - 45}px;top:${y - 45}px;width:90px;height:90px"><img src="${img('d_handschuh')}" alt="" width="90"></div>`,
            );
            const s = n % 2 ? -1 : 1;
            effekt().append(t);
            anim(
              t,
              [
                { transform: `translate(${s * 190}px,150px) scaleX(${s}) scale(.7)` },
                { transform: `translate(${zuf(-40, 40)}px,${zuf(-60, 20)}px) scaleX(${s}) scale(1.1)` },
              ],
              { duration: 150 },
            ).then(() => {
              sprueh(x + zuf(-40, 40), y + zuf(-60, 20), 'stern', 5, 70);
              t.remove();
            });
            anim(
              f.firstElementChild,
              [
                { transform: 'none' },
                { transform: `translateX(${-s * 6}%) rotate(${-s * 5}deg)` },
                { transform: 'none' },
              ],
              { duration: 170 },
            );
            if (n >= 16) r();
          }),
    ),
  );
  await X.h(warte(200));
  await X.h(duell(zustand.held, gegner, tr('effect.kaboom'), true));
}
const hau = async (p, X) => {
  setzeOrt(p.ort || X.T.ort);
  musik('kampf');
  await haue(X, p.gegner || p.wer, p.text, X.id);
  musik(null);
};

/* ---- Search ---- */
const FALTER =
  '<svg viewBox="0 0 60 50" width="100%"><g stroke="#1c1433" stroke-width="2.500"><path d="M30 25C20 2 2 4 6 18c2 7 12 9 24 7zM30 25C40 2 58 4 54 18c-2 7-12 9-24 7z" fill="#ff8fc0"/><path d="M30 26C18 26 8 32 13 42c5 7 15-2 17-16zM30 26c12 0 22 6 17 16-5 7-15-2-17-16z" fill="#ffd23f"/><path d="M30 14v26" stroke-width="5" stroke-linecap="round"/></g></svg>';
async function such(p, X) {
  const n = p.wo.length;
  const ui = spielseite(X, p.wer, p.pose, p.text, { klasse: 'breit' });
  const platz = $('.feldplatz', ui);
  const sz = mach('<div class="szene"></div>');
  platz.append(sz);
  let W;
  let H;
  let rest = p.wo.filter((w) => w.split(':')[1] === p.finde).length;
  let uhr;
  let ok;
  const fertig = new Promise((r) => (ok = r));
  const L = misch(p.wo).map((w, i) => {
    const [a, b] = w.split(':');
    const e = mach(
      `<button type="button" class="sache" aria-label="${tr('page.something_to_uncover')}"><div class="vorn"><img src="${bild(a)}" alt=""></div></button>`,
    );
    sz.append(e);
    pop(e, i * 70);
    return { e, b };
  });
  beiGroesse(sz, () => {
    W = sz.clientWidth;
    H = sz.clientHeight;
    const sp = W > H * 3.2 ? n : W > H * 1.15 ? 3 : 2;
    const ze = Math.ceil(n / sp);
    const G = Math.min((W / sp) * 0.82, (H / ze) * 0.82, 210);
    L.forEach(({ e }, i) => {
      const z = Math.floor(i / sp);
      const inz = Math.min(sp, n - z * sp);
      e.style.setProperty('--g', `${G}px`);
      e.style.left = `${(W * ((i % sp) + 0.5)) / inz + (z % 2 ? 1 : -1) * W * 0.03}px`;
      e.style.top = `${(H * (z + 0.56)) / ze + ((i % sp) % 2 ? H * 0.03 : -H * 0.02)}px`;
    });
  });
  let D = null;
  if (p.dunkel) {
    D = mach('<div class="dunkelheit"></div>');
    ui.append(D);
    const hin = (x, y) => {
      const r = ui.getBoundingClientRect();
      D.style.transform = `translate(${x - r.left}px,${y - r.top}px)`;
    };
    hin(innerWidth / 2, innerHeight * 0.6);
    ui.addEventListener('pointermove', (e) => hin(e.clientX, e.clientY));
    ui.addEventListener('pointerdown', (e) => hin(e.clientX, e.clientY));
    D.hin = hin;
  }
  const hilf = () => {
    const z = L.find((o) => o.b === p.finde && !o.auf);
    if (z) {
      wackel(z.e);
      if (D) D.hin(...mitte(z.e));
      const h = hand(z.e);
      h.style.left = '40%';
      setTimeout(() => h.remove(), 2600);
    }
    start();
  };
  const start = () => {
    clearTimeout(uhr);
    uhr = setTimeout(() => X.lebt() && sz.isConnected && hilf(), 13000);
  };
  $('.hilfe', ui).onclick = hilf;
  L.forEach(
    (o) =>
      (o.e.onclick = async () => {
        if (o.auf) return;
        o.auf = true;
        start();
        fx('klopf');
        const v = $('.vorn', o.e);
        await anim(
          v,
          [{ transform: 'none' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(7deg)' }, { transform: 'none' }],
          { duration: 260 },
        );
        fx('plopp');
        const drin = mach(
          `<div style="position:absolute;inset:8%;${o.b === p.finde ? 'z-index:3' : ''}">${o.b === 'schmetterling' ? FALTER : `<img src="${o.b === 'klecks' ? img('klecks_schreck') : bild(o.b)}" alt="">`}</div>`,
        );
        o.e.append(drin);
        anim(
          v,
          [
            { transform: 'none', opacity: 1 },
            { transform: 'translate(-34%,-26%) rotate(-55deg) scale(.7)', opacity: 0 },
          ],
          { duration: 420, fill: 'forwards' },
        );
        pop(drin);
        const [x, y] = mitte(o.e);
        if (o.b === p.finde) {
          rest--;
          fx('stern');
          sprueh(x, y, 'stern', 16, 150);
          if (!rest) {
            clearTimeout(uhr);
            if (D) anim(D, [{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' });
            await X.h(warte(700));
            ruf('lob');
            fx('tada');
            await X.h(
              anim(
                drin,
                [{ transform: 'none' }, { transform: 'scale(1.5) rotate(8deg)' }, { transform: 'scale(1.35)' }],
                { duration: 900, fill: 'forwards' },
              ),
            );
            await X.h(warte(600));
            ok();
          }
        } else if (o.b === 'klecks') {
          fx('blubb');
          ruf('blubb');
          await warte(900);
          sprueh(x, y, '#2b2540', 12, 120);
          fx('platsch');
          drin.remove();
        } else if (o.b === 'schmetterling') {
          fx('funkel');
          anim(
            drin,
            [
              { transform: 'none' },
              { transform: 'translate(40%,-90%) rotate(18deg)', offset: 0.4 },
              { transform: `translate(-30%,-${H * 1.3}px) rotate(-14deg)` },
            ],
            { duration: 2600, easing: 'ease-in-out', fill: 'forwards' },
          );
        } else {
          fx('boing');
          anim(drin, [{ transform: 'none' }, { transform: 'translateY(-16%) rotate(12deg)' }, { transform: 'none' }], {
            duration: 500,
          });
        }
      }),
  );
  sprich(X, X.id, p.text, $('.wer', ui));
  start();
  await X.h(fertig);
}

/* ---- Throw and catch ---- */
async function wurf(p, X) {
  const ui = spielseite(X, p.wer, p.pose, p.text, { klasse: 'breit', hilfe: false, fuss: BALKEN });
  const platz = $('.feldplatz', ui);
  const sz = mach('<div class="szene"></div>');
  const bar = $('.balken i', ui);
  platz.append(sz);
  let W;
  let H;
  beiGroesse(sz, () => {
    W = sz.clientWidth;
    H = sz.clientHeight;
  });
  let n = 0;
  let ok;
  let uhr;
  let lebt = true;
  const fertig = new Promise((r) => (ok = r));
  const tempo = p.tempo || 1;
  musik('kampf');
  const treffer = () => {
    n++;
    bar.style.setProperty('--p', n / p.treffer);
    if (n === p.treffer) {
      lebt = false;
      clearTimeout(uhr);
      setTimeout(ok, 650);
    }
  };
  if (p.ziel === 'blase') {
    const neu = () => {
      if (!lebt || !X.lebt()) return;
      const g = zuf(74, 120);
      const x = zuf(0, W - g);
      const b = mach(
        `<button type="button" class="seifen" aria-label="${tr('page.soap_bubble')}" style="width:${g}px;height:${g}px;left:${x}px;top:${H}px"></button>`,
      );
      sz.append(b);
      const a = b.animate(
        [
          { transform: 'none' },
          { transform: `translate(${zuf(-40, 40)}px,${-H * 0.5}px)` },
          { transform: `translate(${zuf(-40, 40)}px,${-H - g * 1.4}px)` },
        ],
        { duration: zuf(4600, 7000) },
      );
      a.onfinish = () => b.remove();
      b.onpointerdown = () => {
        if (b.dataset.weg) return;
        b.dataset.weg = 1;
        const [q, r] = mitte(b);
        sprueh(q, r, '#bfe9ff', 8, 70);
        fx('plopp');
        b.remove();
        treffer();
      };
      b.onclick = (e) => {
        if (e.detail === 0) b.onpointerdown();
      };
      uhr = setTimeout(neu, sz.children.length < 4 ? 260 : 620);
    };
    neu();
  } else {
    const Z = p.ziele || [p.ziel || 'klecks'];
    const L = [0, 1, 2, 3, 4].map(() => {
      const e = mach(
        `<button type="button" class="loch" aria-label="${tr('page.goal')}"><div class="ziel"><img alt=""></div><div class="topf"><img src="${bild(p.aus || 'topf')}" alt=""></div></button>`,
      );
      sz.append(e);
      const o = { e, z: $('.ziel', e), frei: true, oben: false };
      e.onpointerdown = async () => {
        if (p.wurf) {
          const [zx, zy] = mitte(e);
          const t = mach(
            `<div class="teil" style="left:${zx - 40}px;top:${zy - 55}px;width:80px;height:80px"><img src="${bild(p.wurf)}" alt="" width="80"></div>`,
          );
          const E = effekt();
          E.append(t);
          fx('wusch');
          const war = o.oben;
          if (war) o.oben = false;
          await anim(
            t,
            [
              {
                transform: `translate(${E.clientWidth / 2 - zx}px,${E.clientHeight - zy + 60}px) scale(1.5) rotate(0)`,
              },
              { transform: 'translate(0,-10px) scale(.9) rotate(500deg)' },
            ],
            { duration: 230, easing: 'ease-out' },
          );
          t.remove();
          fx('platsch');
          sprueh(zx, zy - 20, p.wurf === 'torte' || p.wurf === 'schneeball' ? '#fff' : '#ffd23f', 10, 100);
          if (!war) return;
        } else {
          if (!o.oben) return;
          o.oben = false;
          fx('plopp');
        }
        if (!lebt) return;
        const im = $('img', o.z);
        if (o.art === 'klecks') im.src = img('klecks_schreck');
        o.a?.cancel();
        treffer();
        await anim(
          o.z,
          [
            { transform: 'none' },
            { transform: 'scale(1.25,.7)' },
            { transform: 'scale(.9,1.2) rotate(8deg)' },
            { transform: 'translateY(130%)' },
          ],
          { duration: 620 },
        );
        o.frei = true;
      };
      e.onclick = (ev) => {
        if (ev.detail === 0) e.onpointerdown();
      };
      return o;
    });
    beiGroesse(sz, () => {
      W = sz.clientWidth;
      H = sz.clientHeight;
      const quer = W > H * 1.25;
      const flach = W > H * 3.2;
      const P = flach
        ? [0.1, 0.3, 0.5, 0.7, 0.9].map((x) => [x, 0.95])
        : quer
          ? [
              [0.17, 0.5],
              [0.5, 0.44],
              [0.83, 0.5],
              [0.33, 0.98],
              [0.67, 0.98],
            ]
          : [
              [0.25, 0.4],
              [0.75, 0.4],
              [0.5, 0.69],
              [0.25, 0.98],
              [0.75, 0.98],
            ];
      const g = Math.min(flach ? W / 5.6 : quer ? W / 4.6 : W / 2.7, H / (flach ? 1.5 : quer ? 2.7 : 3.5), 190);
      L.forEach(({ e }, k) => {
        const [x, y] = P[k];
        e.style.setProperty('--g', `${g}px`);
        e.style.left = `${W * x}px`;
        e.style.top = `${Math.min(H - g * 0.28, H * y)}px`;
      });
    });
    let pech = 0;
    const neu = () => {
      if (!lebt || !X.lebt()) return;
      const o = wahlaus(L.filter((l) => l.frei));
      if (o) {
        o.frei = false;
        o.oben = true;
        o.art = wahlaus(Z);
        $('img', o.z).src = bild(o.art);
        if (p.ziel === 'wecker') fx('wecker');
        const d = (1700 + pech * 250) * tempo;
        o.a = o.z.animate(
          [
            { transform: 'translateY(120%)' },
            { transform: 'translateY(-6%)', offset: 0.12 },
            { transform: 'none', offset: 0.18 },
            { transform: 'none', offset: 0.86 },
            { transform: 'translateY(120%)' },
          ],
          { duration: d },
        );
        o.a.onfinish = () => {
          if (o.oben) {
            o.oben = false;
            o.frei = true;
            pech = Math.min(4, pech + 1);
          }
        };
      }
      uhr = setTimeout(neu, (p.ziel && p.ziel !== 'wecker' ? 1050 : 720) * tempo + pech * 60);
    };
    hol(img('klecks_schreck'));
    neu();
  }
  sprich(X, X.id, p.text, $('.wer', ui));
  await X.h(fertig);
  musik(null);
  konfetti(24);
  fx('tada');
  await X.h(ruf('lob'));
}

/* ---- Splat alert ---- */
export async function alarm(p, X, { endlos = 0, sprechen = true } = {}) {
  const ui = spielseite(X, p.wer, p.pose, p.text, {
    hilfe: !endlos,
    fuss: endlos
      ? `<div class="zaehler"><img src="${img('klecks')}" alt=""><span id="punkte">0</span></div>${BALKEN}`
      : BALKEN,
  });
  const g = p.gross;
  const S = C.lies(Array.from({ length: g }, () => '.'.repeat(g)));
  S.b[Math.floor((g * g) / 2) + (g % 2 ? 0 : 1)] = p.figur;
  const B = new Brett($('.feldplatz', ui), S);
  const bar = $('.balken i', ui);
  let n = 0;
  let ok;
  let fehl = 0;
  let uhr;
  let ende = false;
  const fertig = new Promise((r) => (ok = r));
  musik('kampf');
  const ich = () => B.S.b.indexOf(p.figur);
  let h = null;
  let warteuhr;
  const weghand = () => {
    clearTimeout(warteuhr);
    h?.remove();
    h = null;
    B.f.forEach((f) => f.classList.remove('hilf'));
  };
  const warten = () => {
    clearTimeout(warteuhr);
    warteuhr = setTimeout(() => X.lebt() && B.el.isConnected && !ende && hilf(), 5000);
  };
  // The hand shows a splat that the piece can catch now
  const hilf = () => {
    if (B.sperre) return;
    weghand();
    const z = C.zuege(B.S, ich()).filter((i) => B.S.b[i] === 'p');
    if (!z.length) return;
    h = hand(B.el);
    B.f[z[0]].classList.add('hilf');
    h.style.left = `calc(var(--q)*${(z[0] % g) + 0.35})`;
    h.style.top = `calc(var(--q)*${Math.floor(z[0] / g) + 0.4})`;
    spuren();
    warten();
  };
  const spuren = () => {
    for (const x of C.zuege(B.S, ich())) B.f[x].classList.add('spur');
    setTimeout(() => B.f.forEach((f) => f.classList.remove('spur')), 1500);
  };
  if (!endlos) $('.hilfe', ui).onclick = hilf;
  const dreck = () => C.figuren(B.S, false);
  const dazu = () => {
    const frei = B.S.b.map((c, i) => (c === '.' && !(p.figur === 'P') ? i : -1)).filter((i) => i >= 0);
    const z = C.zuege(B.S, ich());
    const e = dreck().some((i) => z.includes(i)) ? frei : frei.filter((i) => z.includes(i));
    const i = wahlaus(e.length ? e : frei);
    if (i === undefined) return;
    B.S.b[i] = 'p';
    const x = mach(`<div class="fg boes" style="--x:${i % g};--y:${Math.floor(i / g)}">${B.inhalt('p', i)}</div>`);
    B.el.append(x);
    B.fg[i] = x;
    pop(x.firstElementChild);
    fx('blubb');
  };
  const erreichbar = () => C.zuege(B.S, ich()).some((i) => B.S.b[i] === 'p');
  const voll = () => {
    const soll = endlos ? 3 : Math.min(3, p.treffer - n);
    while (dreck().length < soll) dazu();
    if (!erreichbar()) dazu();
    B.namen();
  };
  // The last ones run away
  const flucht = () =>
    Promise.all(
      dreck().map((i, k) =>
        anim(
          B.fg[i].firstElementChild,
          [
            { transform: 'none', opacity: 1 },
            { transform: 'translateY(-30%) scale(1.1,.9)', opacity: 1, offset: 0.3 },
            { transform: `translate(${i % g < g / 2 ? '-' : ''}300%,20%) rotate(40deg)`, opacity: 0 },
          ],
          { duration: 700, delay: k * 120, easing: 'ease-in', fill: 'forwards' },
        ),
      ),
    );
  B.tippe = async (i) => {
    if (B.sperre || ende) return;
    const a = ich();
    if (i === a) return;
    const leer = B.S.b[i] !== 'p';
    if (leer || !C.zuege(B.S, a).includes(i)) {
      fx('falsch');
      B.schuettel(a);
      if (leer) ruf('leer');
      else gehtNicht(B, a, i);
      if (++fehl > 1) {
        fehl = 0;
        hilf();
      } else warten();
      return;
    }
    B.sperre = true;
    fehl = 0;
    ohneGrund($('.blase', ui));
    weghand();
    const m = C.ziehe(B.S, a, i);
    await X.h(B.gehe(a, i, m));
    n++;
    if (endlos) {
      $('#punkte', ui).textContent = n;
    } else bar.style.setProperty('--p', n / p.treffer);
    if (!endlos && n >= p.treffer) {
      if (dreck().length) {
        fx('blubb');
        await X.h(flucht());
      }
      return ok();
    }
    voll();
    B.sperre = false;
    warten();
  };
  voll();
  warten();
  if (sprechen) sprich(X, X.id, p.text, $('.wer', ui));
  if (endlos) {
    const t0 = performance.now();
    uhr = setInterval(() => {
      const r = 1 - (performance.now() - t0) / endlos;
      bar.style.setProperty('--p', Math.max(0, r));
      if (r <= 0 || !X.lebt()) {
        clearInterval(uhr);
        ende = true;
        ok();
      }
    }, 200);
  }
  await X.h(fertig);
  weghand();
  musik(null);
  if (!endlos) await LOB(X, B);
  return n;
}

/* ---- Dance and remember ---- */
async function tanz(p, X) {
  const g = p.gross;
  const ui = spielseite(X, p.wer, p.pose, p.text);
  const B = new Brett($('.feldplatz', ui), C.lies(Array.from({ length: g }, () => '.'.repeat(g))));
  const T = [72, 74, 76, 77, 79, 81, 83, 84, 86];
  const f = mach(
    `<div class="fg" style="--x:1;--y:1;transition:transform .28s cubic-bezier(.3,1.4,.5,1)"><img src="${figbild(p.wer, p.pose)}" alt=""></div>`,
  );
  B.el.append(f);
  let pos = 4;
  let ok;
  const hin = async (i) => {
    pos = i;
    f.style.setProperty('--x', i % g);
    f.style.setProperty('--y', Math.floor(i / g));
    spiele(T[i], 0.4);
    anim(f.firstElementChild, [{ transform: 'none' }, { transform: 'translateY(-30%)' }, { transform: 'none' }], {
      duration: 280,
    });
    B.f[i].classList.add('an');
    setTimeout(() => B.f[i].classList.remove('an'), 430);
  };
  let reihe;
  let zeigt = false;
  let k = 0;
  let h = null;
  let uhr;
  let pech = 0;
  let leit = false;
  const ab = () => {
    h?.remove();
    h = null;
    B.f.forEach((b) => b.classList.remove('hilf'));
    clearTimeout(uhr);
  };
  // After two mistakes or a long pause, a hand shows the next square
  const zeig = () => {
    ab();
    if (zeigt || k >= reihe.length) return;
    if (leit) {
      const i = reihe[k];
      B.f[i].classList.add('hilf');
      h = hand(B.el);
      h.style.left = `calc(var(--q)*${(i % g) + 0.35})`;
      h.style.top = `calc(var(--q)*${Math.floor(i / g) + 0.4})`;
    }
    uhr = setTimeout(() => {
      if (X.lebt() && B.el.isConnected && !zeigt) {
        leit = true;
        vor();
      }
    }, 12000);
  };
  const vor = async () => {
    ab();
    zeigt = true;
    await X.h(warte(500));
    for (const i of reihe) {
      await hin(i);
      await X.h(warte(720));
    }
    zeigt = false;
    k = 0;
    zeig();
  };
  $('.hilfe', ui).onclick = () => {
    if (!zeigt) {
      leit = true;
      vor();
    }
  };
  await sprich(X, X.id, p.text, $('.wer', ui));
  for (const n of p.folgen) {
    reihe = [];
    pech = 0;
    leit = false;
    while (reihe.length < n) {
      const i = Math.floor(Math.random() * g * g);
      if (i !== reihe.at(-1) && (reihe.length || i !== pos)) reihe.push(i);
    }
    const fertig = new Promise((r) => (ok = r));
    B.tippe = async (i) => {
      if (zeigt) return;
      if (i === reihe[k]) {
        hin(i);
        k++;
        zeig();
        if (k === reihe.length) {
          zeigt = true;
          ok();
        }
      } else {
        zeigt = true;
        ab();
        fx('falsch');
        wackel(B.f[i]);
        if (++pech > 1) leit = true;
        await X.h(warte(400));
        vor();
      }
    };
    vor();
    await X.h(fertig);
    ab();
    await X.h(warte(500));
    sprueh(...mitte(B.el), 'stern', 18, 200);
    fx('tada');
    await X.h(Promise.all([ruf('lob'), warte(900)]));
  }
}
async function huetchen(p, X) {
  const ui = spielseite(X, p.wer, p.pose, p.text, { hilfe: false, klasse: 'breit' });
  const sz = mach('<div class="szene"></div>');
  $('.feldplatz', ui).append(sz);
  let W = 1;
  let H = 1;
  let g = 1;
  let ziel = null;
  const px = (k) => (W * (k + 0.5)) / 3 - g / 2;
  const st = mach(`<div class="sache" style="margin:0;left:0"><img src="${img('d_stern')}" alt=""></div>`);
  sz.append(st);
  const L = [0, 1, 2].map((k) => {
    const e = mach(
      `<button type="button" class="sache" aria-label="${tr('page.hiding_place', k + 1)}" style="margin:0;left:0;z-index:2"><img src="${bild(p.bild || 'hut')}" alt=""></button>`,
    );
    sz.append(e);
    return { e, p: k };
  });
  const stelle = () => {
    if (ziel) st.style.transform = `translateX(${px(ziel.p) + g * 0.19}px)`;
  };
  beiGroesse(sz, () => {
    W = sz.clientWidth;
    H = sz.clientHeight;
    g = Math.min(W / 3.1, H * 0.6, 230);
    st.style.setProperty('--g', `${g * 0.62}px`);
    st.style.top = `${H * 0.5}px`;
    stelle();
    L.forEach((o) => {
      o.e.style.setProperty('--g', `${g}px`);
      o.e.style.top = `${H * 0.5 - g * 0.42}px`;
      o.e.style.transform = `translateX(${px(o.p)}px)`;
    });
  });
  const lupf = (o, t) =>
    anim(
      o.e,
      [
        { transform: `translateX(${px(o.p)}px)` },
        { transform: `translate(${px(o.p)}px,-${g * 0.75}px) rotate(-12deg)`, offset: 0.25 },
        { transform: `translate(${px(o.p)}px,-${g * 0.75}px) rotate(-12deg)`, offset: 0.75 },
        { transform: `translateX(${px(o.p)}px)` },
      ],
      { duration: t },
    );
  sprich(X, X.id, p.text, $('.wer', ui));
  let runde = 0;
  let mal = p.tausch[0];
  while (runde < p.tausch.length) {
    ziel = wahlaus(L);
    const setz = () => {
      stelle();
      st.style.opacity = 1;
    };
    setz();
    fx('funkel');
    await X.h(lupf(ziel, 1900));
    st.style.opacity = 0;
    await X.h(warte(250));
    for (let k = 0; k < mal; k++) {
      const [a, b] = misch(L);
      const pa = a.p;
      const pb = b.p;
      const d = Math.max(330, 560 - k * 25 - runde * 70);
      a.p = pb;
      b.p = pa;
      fx('saus');
      await X.h(
        Promise.all(
          [
            [a, pa, -1],
            [b, pb, 1],
          ].map(([o, von, s]) =>
            anim(
              o.e,
              [
                { transform: `translateX(${px(von)}px)` },
                { transform: `translate(${(px(von) + px(o.p)) / 2}px,${s * g * 0.32}px) scale(${1 + s * 0.08})` },
                { transform: `translateX(${px(o.p)}px)` },
              ],
              { duration: d, easing: 'ease-in-out' },
            ).then(() => (o.e.style.transform = `translateX(${px(o.p)}px)`)),
          ),
        ),
      );
      if (ruhig) await X.h(warte(400));
    }
    const o = await X.h2(new Promise((r) => L.forEach((l) => (l.e.onclick = () => r(l)))));
    L.forEach((l) => (l.e.onclick = null));
    setz();
    if (o === ziel) {
      fx('tada');
      lupf(o, 1500);
      sprueh(...mitte(o.e), 'stern', 18, 160);
      await X.h(Promise.all([ruf('lob'), warte(1500)]));
      runde++;
      mal = p.tausch[runde];
    } else {
      fx('falsch');
      st.style.opacity = 0;
      await X.h(lupf(o, 1000));
      st.style.opacity = 1;
      await X.h(lupf(ziel, 1300));
      mal = Math.max(2, mal - 1);
    }
  }
}

/* ---- Decide ---- */
const trenn = (w) =>
  w.replace(
    /(Bananen|Kissen|Kuschel|Box|Taschen|Regen|Zauber|Sternen|Fliegen|Stinke|Ab|ab)(?=schale|schlacht|socke|handschuh|tuch|schirm|wolke|trank|staub|pilz|klatschen)/g,
    '$1\u00AD',
  );
/** After a free choice, the character and the thing play what the text says. */
async function folge(p, X, i) {
  const o = p.opt[i];
  const st = o.stimme || p.wer;
  const wer = ['grummel', 'fies'].includes(st) ? img(`${st}_lieb`) : figbild(st, st === p.wer && !p.frei ? p.pose : '');
  const ding = bild(o.bild);
  const ui = setz(
    X,
    `<section class="sag">${blase(st, o.antwort)}<div class="platz szenerie">${figur(p.frei ? figbild(p.wer, p.pose) : wer, 'akteur')}${ding === wer ? '' : figur(ding, 'requisit')}</div></section>`,
  );
  const [a, d] = $$('.fig', ui);
  await X.h(Promise.race([Promise.all([wer, ding].map(hol)), warte(900)]));
  pop(a);
  if (d) pop(d, 120);
  const weiter = knopfWeiter(ui);
  sprich(X, `${X.id}.a${i}`, o.antwort, a).then(() => $('.weiter', ui)?.classList.add('ruft'));
  setTimeout(() => {
    if (!X.lebt() || !ui.isConnected) return;
    EFFEKTE[p.fx]?.();
    TUT[o.tut]($('.atmet', a), d && $('.atmet', d));
    // The character gets free in the middle of the act
    if (p.frei)
      setTimeout(
        () => {
          $('img', a).src = wer;
          fx('plopp');
        },
        ruhig ? 0 : 900,
      );
  }, 650);
  await X.h(weiter);
}
async function wahl(p, X) {
  const ui = setz(
    X,
    `<section class="spielseite breit" style="grid-template-rows:auto 1fr"><div class="kopf"><div class="wer fig-ich"><div class="atmet"><img src="${p.bildwer ? img(p.bildwer) : p.wer === 'erzaehler' ? figbild(zustand.held) : figbild(p.wer, p.pose)}" alt=""></div></div>${blase(p.wer, p.text)}</div><div class="karten">${p.opt.map((o, i) => `<button type="button" class="karte" data-i="${i}"><img src="${bild(o.bild)}" alt=""><span>${trenn(esc(o.wort))}</span></button>`).join('')}</div></section>`,
  );
  const w = $('.wer', ui);
  const K = $$('.karte', ui);
  K.forEach((k, i) => pop(k, 150 + i * 110));
  let los = true;
  (async () => {
    await sprich(X, X.id, p.text, w);
    for (let i = 0; i < K.length && los && X.lebt(); i++) {
      K[i].classList.add('hell');
      await sag(`${X.id}.w${i}`, p.opt[i].wort);
      K[i].classList.remove('hell');
    }
  })();
  for (;;) {
    const i = await X.h2(new Promise((r) => K.forEach((k, i) => (k.onclick = () => r(i)))));
    const o = p.opt[i];
    const k = K[i];
    los = false;
    fx('pling');
    K.forEach((x) => x.classList.remove('hell'));
    k.classList.add('hell');
    anim(k, [{ transform: 'scale(.9)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 260 });
    const st = o.stimme || p.wer;
    if (!p.opt.some((q) => q.falsch)) {
      if (p.merken) X.app.merk[p.merken] = o.merke;
      await X.h(warte(280));
      return folge(p, X, i);
    }
    if (st !== p.wer || p.bildwer) $('img', w).src = ['grummel', 'fies'].includes(st) ? img(`${st}_lieb`) : figbild(st);
    sage(ui, st, o.antwort);
    if (o.falsch) {
      k.disabled = true;
      await sprich(X, `${X.id}.a${i}`, o.antwort, w);
      k.style.opacity = 0.4;
      k.classList.remove('hell');
      continue;
    }
    fx('tada');
    sprueh(...mitte(k), 'stern', 14, 140);
    K.forEach((x, j) => {
      x.onclick = null;
      if (j !== i)
        anim(x, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.6)' }], { duration: 250, fill: 'forwards' });
    });
    const weiter = knopfWeiter(ui);
    sprich(X, `${X.id}.a${i}`, o.antwort, w).then(() => $('.weiter', ui)?.classList.add('ruft'));
    await X.h(weiter);
    return;
  }
}
async function held(p, X) {
  const ui = setz(
    X,
    `<section class="spielseite breit" style="grid-template-rows:auto 1fr;align-items:center"><div class="kopf" style="justify-content:center">${blase('erzaehler', p.text)}</div><div class="heldenwahl">${Object.entries(
      HELDEN,
    )
      .map(
        ([k, h]) =>
          `<button type="button" class="karte" data-h="${k}"><img src="${img(k)}" alt=""><span>${h.name}</span><small>${h.text}</small></button>`,
      )
      .join('')}</div></section>`,
  );
  $('.blase', ui).classList.add('ohne');
  $$('.karte', ui).forEach((k, i) => pop(k, i * 110));
  sprich(X, X.id, p.text);
  const t0 = performance.now();
  const h = await X.h2(
    new Promise((r) =>
      $$('.karte', ui).forEach((k) => (k.onclick = () => performance.now() - t0 > 900 && r(k.dataset.h))),
    ),
  );
  X.app.setzeHeld(h);
  fx('tada');
  blitzheld(h);
  await X.h(warte(1500));
}
const blitzheld = async (h) => {
  const d = mach(
    `<div class="duell" style="--a:#2f5fd0;--b:#ffd23f"><img src="${img(`${h}_jubel`)}" alt="" style="position:absolute;inset:8%;width:84%;height:84%"></div>`,
  );
  effekt().append(d);
  beben();
  pop(d.firstElementChild);
  await warte(1300);
  await anim(d, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 });
  d.remove();
};

/* ---- Small game ---- */
async function spiel(p, X) {
  const rennen = p.art === 'rennen';
  let weniger = 0;
  for (;;) {
    const ui = spielseite(X, p.wer, p.pose, p.text);
    const wer = $('.wer', ui);
    const wahl = X.app.merk.freund || 'Q';
    const S = C.lies(p.brett.replace('X', wahl).split('|'), { rennen });
    const weg = misch(C.figuren(S, false).filter((i) => S.b[i] === 'p')).slice(0, Math.min(3, weniger));
    weg.forEach((i) => (S.b[i] = '.'));
    const B = new Brett($('.feldplatz', ui), S);
    let h;
    let uhr;
    let gewarnt = '';
    let ok;
    const fertig = new Promise((r) => (ok = r));
    const stand = (W) => {
      const S = B.S;
      if (rennen) {
        const v = C.vorn(S);
        if (v) return v === 'w' ? 'sieg' : 'nieder';
        if (!C.figuren(S, false).length) return 'sieg';
        if (!C.figuren(S, true).length) return 'nieder';
        return C.alle(S, W).length ? '' : C.alle(S, !W).length ? 'aussetzen' : 'remis';
      }
      if (C.matt(S, false)) return 'matt';
      if (C.matt(S, true)) return 'nieder';
      if (C.figuren(S, false).length === 1) return 'sieg';
      if (C.figuren(S, true).length === 1) return 'nieder';
      return C.alle(S, W).length ? '' : 'remis';
    };
    const start = () => {
      clearTimeout(uhr);
      uhr = setTimeout(() => X.lebt() && B.el.isConnected && !B.sperre && hilf(), 15000);
    };
    const hilf = () => {
      const m = C.antwort(B.S, true, 1, () => 0);
      if (!m) return;
      h?.remove();
      B.waehle(m.i);
      h = hand(B.el);
      h.style.left = `calc(var(--q)*${(m.j % S.w) + 0.35})`;
      h.style.top = `calc(var(--q)*${Math.floor(m.j / S.w) + 0.4})`;
      B.f.forEach((f, x) => f.classList.toggle('hilf', x === m.j));
      start();
    };
    let zuge = 0;
    $('.hilfe', ui).onclick = () => !B.sperre && hilf();
    B.ruf = async (i, j) => {
      const S = B.S;
      const T = S.b[i];
      h?.remove();
      B.f.forEach((f) => f.classList.remove('hilf'));
      if (!C.legal(S, i).includes(j)) {
        fx('falsch');
        B.schuettel(i);
        C.zuege(S, i).includes(j)
          ? ruf('nochschach')
          : T === 'P' && j === i - 2 * S.w
            ? ruf('doppelt')
            : gehtNicht(B, i, j);
        return;
      }
      B.sperre = true;
      clearTimeout(uhr);
      const n = C.ziehe(S, i, j);
      const W = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
      // Warn once when a big piece would simply be lost
      if (!rennen && T !== 'P' && T !== 'K' && !C.matt(n, false) && gewarnt !== `${i}-${j}`) {
        const a = C.angreifer(n, j, false).filter((x) => C.legal(n, x).includes(j));
        if (
          a.length &&
          (!C.angreifer(n, j, true).length || a.some((x) => (W[n.b[x].toUpperCase()] || 99) < W[T])) &&
          W[S.b[j].toUpperCase()] !== W[T]
        ) {
          gewarnt = `${i}-${j}`;
          const z = await X.h2(B.gehe(i, j, n, { zurueck: true }));
          fx('falsch');
          B.stups(a[0], j);
          ruf('achtung');
          await X.h(warte(1400));
          await X.h(zuruf(z));
          B.sperre = false;
          B.waehle(i);
          return start();
        }
      }
      await X.h(B.gehe(i, j, n));
      B.aus();
      B.wahl = null;
      for (;;) {
        let e = stand(false);
        if (e && e !== 'aussetzen') return ok(e);
        if (C.schach(B.S, false) && !rennen) {
          ruf('schach');
          krach(tr('page.check'), '#f0403f', 900);
        }
        await X.h(warte(650));
        if (e !== 'aussetzen') {
          const m = C.antwort(B.S, false, 0);
          await X.h(B.gehe(m.i, m.j, C.ziehe(B.S, m.i, m.j)));
        }
        e = stand(true);
        if (e === 'aussetzen') continue;
        if (e) return ok(e);
        break;
      }
      if (!rennen && ++zuge >= 14) {
        await X.h(ruf('zaehlen'));
        for (const W of [true, false])
          for (const x of C.figuren(B.S, W)) {
            B.f[x].classList.add('an');
            fx(W ? 'pling' : 'plopp');
            await X.h(warte(230));
            B.f[x].classList.remove('an');
          }
        return ok(C.vorteil(B.S) > 0 ? 'sieg' : 'remis');
      }
      if (C.schach(B.S, true) && !rennen) {
        B.schuettel(C.koenig(B.S, true));
        ruf('nochschach');
      }
      B.sperre = false;
      start();
    };
    sprich(X, X.id, p.text, wer).then(start);
    let e = await X.h2(fertig);
    clearTimeout(uhr);
    if (e === 'matt') {
      ruf('matt');
      await X.h(krach(tr('page.checkmate'), '#f0403f', 1400));
      e = 'sieg';
    }
    sage(ui, p.wer, p[e]);
    if (e !== 'nieder') {
      konfetti();
      fx('tada');
    } else fx('falsch');
    $('.hilfe', ui).remove();
    const w = knopfWeiter(ui);
    if (e === 'nieder') $('.weiter', ui).innerHTML = ICON.zurueck;
    sprich(X, `${X.id}.${e}`, p[e], wer).then(() => $('.weiter', ui)?.classList.add('ruft'));
    await X.h(w);
    if (e !== 'nieder') return;
    weniger++;
  }
}
const zuruf = (z) => z();

/* ---- Party ---- */
async function krone(p, X) {
  const ui = setz(
    X,
    `<section class="sag">${blase('erzaehler', p.text)}<div class="platz"><button type="button" class="fig haupt" aria-label="${tr('page.fix_the_crown')}" style="height:60%;bottom:16%"><div class="strahl fig" style="inset:0;width:100%;height:100%"></div><div class="atmet"><img src="${img('d_krone_kaputt')}" alt=""></div></button></div><div class="unten" style="padding:0 16px">${BALKEN}</div></section>`,
  );
  const k = $('.haupt', ui);
  const im = $('.atmet img', k);
  const E = effekt();
  const h = hand(k);
  sprich(X, X.id, p.text);
  let n = 0;
  await X.h(
    new Promise(
      (r) =>
        (k.onclick = () => {
          if (n >= 15) return;
          h.remove();
          n++;
          $('.balken i', ui).style.setProperty('--p', n / 15);
          const [x, y] = mitte(k);
          for (let i = 0; i < 2; i++) {
            const t = mach(
              `<div class="teil" style="left:${x - 28}px;top:${y - 28}px;width:56px"><img src="${img('d_stern')}" alt="" width="56"></div>`,
            );
            const a = zuf(0, 6.3);
            const d = Math.max(E.clientWidth, E.clientHeight) * 0.6;
            E.append(t);
            anim(
              t,
              [
                { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) rotate(400deg)` },
                { transform: 'none' },
              ],
              { duration: 420, delay: i * 90, easing: 'ease-in', fill: 'backwards' },
            ).then(() => {
              fx('pling');
              t.remove();
              sprueh(x + zuf(-60, 60), y + zuf(-40, 40), 'stern', 4, 50);
            });
          }
          anim(
            im,
            [
              { transform: 'none' },
              { transform: `scale(${1.04 + n * 0.01}) rotate(${n % 2 ? 4 : -4}deg)` },
              { transform: 'none' },
            ],
            { duration: 180 },
          );
          if (n === 15) r();
        }),
    ),
  );
  await X.h(warte(600));
  EFFEKTE.blitz();
  im.src = img('d_krone');
  fx('tada');
  konfetti(70);
  await X.h(
    anim(
      im,
      [{ transform: 'scale(.2) rotate(-180deg)' }, { transform: 'scale(1.3)', offset: 0.7 }, { transform: 'none' }],
      { duration: 1100 },
    ),
  );
  await X.h(warte(900));
}
async function urkunde(p, X) {
  const d = new Date().toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
  const name = X.app.S.name || HELDEN[zustand.held].name;
  const ui = setz(
    X,
    `<section class="sag" style="justify-content:center;padding-bottom:100px"><div class="urkunde"><h1>${tr('page.chess_superhero')}</h1><div class="bild"><img src="${figbild(zustand.held, 'jubel')}" alt=""></div><strong>${esc(name)}</strong><p>${tr('page.knocked_on_thirty_doors_found_thirty')}</p><p>${d}</p></div></section>`,
  );
  pop($('.urkunde', ui));
  konfetti(80);
  fx('tada');
  musik('fest');
  const w = knopfWeiter(ui);
  sprich(X, X.id, p.text);
  await X.h(w);
  musik(null);
}
export const SEITEN = {
  sag: sagen,
  schach,
  kampf,
  hau,
  such,
  wurf,
  alarm,
  tanz,
  huetchen,
  wahl,
  held,
  spiel,
  krone,
  urkunde,
};
export { $$, blase, figur, knopfWeiter, LOB, raetsel, sage, setz, spielseite };
