// Knock-Knock Castle: map, progress, album, page for grown-ups, secret doors
import { getHost } from '../../../src/kit/host.js';
import { tr } from '../../../src/kit/i18n.js';
import { reportProgress } from '../../../src/kit/progress.js';
import * as C from './chess.js';
import { DEFAULT_LIMIT, dayNumber, doorsLeft, doorsToday, LIMITS } from './limit.js';
import { img } from './media.js';
import { $$, alarm, allg, raetsel, ruf, SEITEN, setz, setzeOrt, spielseite, sprich, tuerseite } from './pages.js';
import { an, fx, lade, musik, sag, spiele, still, trommel, vergiss, wecke, weckeWieder } from './sound.js';
import {
  $,
  anim,
  bild,
  duell,
  effekt,
  esc,
  figbild,
  hand,
  hol,
  ICON,
  konfetti,
  mach,
  mitte,
  pop,
  ruhig,
  sprueh,
  taste,
  tuer,
  wackel,
  wahlaus,
  warte,
  zustand,
} from './stage.js';
import { ALLGEMEIN, FIG, INTRO, TAGE } from './story.js';

const B = $('#buehne');
const KEY = 'burg-klopfklopf';
/* ---------- Progress, kept in this browser only ---------- */
const leer = () => ({
  v: 1,
  held: '',
  set: {
    t: 0,
    stimme: true,
    ton: true,
    musik: true,
    figuren: 'helden',
    modus: 'tag',
    limit: DEFAULT_LIMIT,
    name: '',
    wach: 0,
  },
  tage: {},
  maus: {},
  stand: { t: 0, k: 0, ts: 0 },
  rekord: 0,
  intro: 0,
  neu: 0,
  angesagt: '',
  geheim: {}, // Secret doors that the map has already shown
});
let S = leer();
try {
  const o = JSON.parse(localStorage.getItem(KEY));
  if (o?.v) S = { ...S, ...o, set: { ...S.set, ...o.set } };
} catch {}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch {}
  reportProgress('knock-knock-castle', Object.keys(S.tage).length, 30);
}
const stell = (k, v) => {
  S.set = { ...S.set, [k]: v, t: Date.now() };
  wende();
  save();
};
const wende = () => {
  an.ton = S.set.ton;
  an.stimme = S.set.stimme;
  an.musik = S.set.musik;
  zustand.held = S.held || 'falke';
  zustand.figuren = S.set.figuren;
};
wende();

/* ---------- Flow ---------- */
let lauf = 0;
const app = {
  get merk() {
    return (S.merk ??= {});
  },
  get S() {
    return S;
  },
  setzeHeld(h) {
    S.held = h;
    S.set.t = Date.now();
    wende();
    save();
  },
  maus: zeigMaus,
};
function kontext(t) {
  const me = ++lauf;
  zustand.frueh = false;
  effekt().replaceChildren();
  effekt().classList.remove('fang');
  still();
  const X = {
    el: null,
    t,
    nr: 0,
    T: t ? TAGE[t - 1] : { ort: 'hof' },
    id: '',
    app,
    lebt: () => me === lauf,
    h: async (p) => {
      const v = await p;
      if (me !== lauf) await new Promise(() => {});
      return v;
    },
  };
  X.h2 = X.h;
  return X;
}
const fertig = (t) => !!S.tage[t];
const naechste = () => {
  for (let t = 1; t <= 30; t++) if (!fertig(t)) return t;
  return 0;
};
const uebrig = () => doorsLeft(S.tage, S.set.modus === 'frei' ? 0 : S.set.limit, Date.now());
// Does the whole castle sleep until tomorrow? Then nothing can be played, also no finished door and no secret game.
// Only with a daily limit, and not if the grown-ups woke up the next door
const ruht = () => {
  const n = naechste();
  return !uebrig() && (!n || S.set.wach !== n);
};
// Is this the next door, and is it asleep?
const schlaeft = (t) => t > 0 && t === naechste() && ruht();
// The last new door for today
const letzteHeute = (t) => t > 0 && t === naechste() && (uebrig() === 1 || (!uebrig() && S.set.wach === t));
const offen = (t) => !ruht() && (fertig(t) || S.set.modus === 'frei' || t === naechste());
const sterne = () => Object.keys(S.tage).length;
const maeuse = () => Object.keys(S.maus).length;
// A child with a star never sees the opening story again, also if it was skipped
const begonnen = () => !!S.intro || sterne() > 0;
const laden = async (l) => {
  await Promise.race([Promise.all(l.map(hol)), warte(6000)]);
};
const bilderVon = (T) => {
  const o = new Set([img(`b_${T.ort}`)]);
  const z = (p) => {
    if (!p || typeof p !== 'object') return;
    if (p.wer && p.wer !== 'erzaehler') o.add(figbild(p.wer, p.pose));
    if (p.bildwer) o.add(img(p.bildwer));
    for (const k of ['mit', 'mit2']) if (p[k]) o.add(figbild(p[k]));
    for (const k of ['ding', 'wand', 'wurf', 'aus']) if (p[k]) o.add(bild(p[k]));
    if (p.t === 'schach' || p.art) for (const n of ['pieps', 'rumms', 'klecks']) o.add(img(`s_${n}`));
    p.opt?.forEach((q) => o.add(bild(q.bild)));
    p.wo?.forEach((w) => w.split(':').forEach((b) => b !== 'schmetterling' && o.add(bild(b))));
    p.runden?.forEach(z);
  };
  (T.seiten || INTRO).forEach(z);
  if (T.gast) o.add(figbild(T.gast, T.gastpose));
  if (T.schatten) o.add(img(T.schatten));
  return [...o];
};

function leiste(X, n) {
  const o = mach(
    `<div class="oben"><button type="button" class="rund" id="heim" aria-label="${tr('app.back_to_the_castle')}">${ICON.haus}</button><div class="pfad" aria-hidden="true">${Array.from({ length: n }, () => '<i></i>').join('')}</div><button type="button" class="rund" id="nochmal" aria-label="${tr('app.hear_it_again')}">${ICON.ohr}</button></div>`,
  );
  $('#heim', o).onclick = () => {
    fx('tipp');
    musik(null);
    karte(X.neu ? X.t : 0);
  };
  $('#nochmal', o).onclick = () => {
    fx('tipp');
    X.letzte?.();
  };
  return o;
}
// Pip says something about the end of the day. The child taps the arrow to go on.
async function pipSagt(X, k, pose, ort) {
  setzeOrt(ort);
  X.id = `x.${k}.0`;
  await SEITEN.sag({ wer: 'pieps', pose, text: ALLGEMEIN[k][0] }, X);
}
// The limit must not surprise a child: before the last door of the day, Pip says so. Once for each door and day.
async function sagAn(X, t) {
  const heute = `${dayNumber(Date.now())}-${t}`;
  if (!letzteHeute(t) || S.angesagt === heute) return;
  fx('schnarch');
  await pipSagt(X, doorsToday(S.tage, Date.now()) ? 'nocheine' : 'nureine', 'muede', 'hof');
  S.angesagt = heute;
  save();
}
async function spielTag(t, ab = 0) {
  const X = kontext(t);
  const T = X.T;
  const seiten = t ? T.seiten : INTRO;
  setzeOrt(t ? 'hof' : INTRO[0].ort);
  vergiss(t);
  musik(null);
  B.replaceChildren(mach('<div class="flaeche" style="position:absolute;inset:0"></div>'));
  X.el = B.firstElementChild;
  const o = leiste(X, seiten.length);
  B.append(o);
  const l = Promise.all([lade(t), lade('x'), laden(bilderVon(T))]);
  if (t && (!ab || letzteHeute(t))) {
    await X.h(Promise.race([l, warte(2500)]));
    await sagAn(X, t);
    if (!ab) await tuerseite(X, t, T);
  }
  await X.h(Promise.race([l, warte(6000)]));
  for (let k = ab; k < seiten.length; k++) {
    const p = seiten[k];
    X.nr = k;
    X.id = `${t}.${k}`;
    if (t) {
      S.stand = { t, k, ts: Date.now() };
      // The star counts as soon as the child finds it, also when the child taps the house now.
      if (k === seiten.length - 1) geschenkt(X, t);
      save();
    }
    $$('.pfad i', o).forEach((e, i) => {
      e.className = i < k ? 'da' : i === k ? 'jetzt' : '';
    });
    zustand.frueh = t === 25 && k < 4;
    setzeOrt(p.ort || T.ort);
    try {
      await SEITEN[p.t](p, X);
    } catch (error) {
      // A child must never be stuck on a broken page. The message makes the browser tests fail.
      console.error(`Page ${X.id}:`, error);
    }
    still();
  }
  if (!t) {
    S.intro = 1;
    save();
    return spielTag(1);
  }
  await geschafft(X, t, T);
}
function geschenkt(X, t) {
  if (fertig(t)) return;
  X.neu = true;
  S.tage[t] = Date.now();
  if (S.set.wach === t) S.set.wach = 0;
}
async function geschafft(X, t, T) {
  const neu = X.neu;
  S.stand = { t: 0, k: 0, ts: Date.now() };
  save();
  setzeOrt('hof');
  const ui = setz(
    X,
    `<section class="sag"><div class="blase ohne"><span>${tr(neu ? 'app.a_new_star_for_the_star' : 'app.you_did_it')}</span></div><div class="platz" style="display:grid;place-items:center"><div style="position:relative;width:min(60vw,44vh)"><div class="strahl fig" style="inset:-40%;bottom:-40%"></div><button type="button" id="st" aria-label="${tr('app.stars')}" style="width:100%;position:relative"><img src="${img('d_stern')}" alt="" style="width:100%"></button></div></div><p class="zaehler" style="margin-bottom:30px;font-size:28px;height:60px"><img src="${img('d_krone')}" alt=""><span>${tr('app.of_30', sterne())}</span></p></section>`,
  );
  konfetti(60);
  fx('tada');
  pop($('#st', ui));
  // Time to look at the star and to play with it. Tapping must not hold the child here.
  let bis = performance.now() + 4200;
  const spaetestens = bis + 1800;
  $('#st', ui).onclick = (e) => {
    fx('pling');
    const [x, y] = mitte(e.currentTarget);
    sprueh(x, y, 'stern', 12, 190);
    anim(
      e.currentTarget.firstElementChild,
      [
        { transform: 'none' },
        { transform: 'scale(1.2) rotate(-14deg)', offset: 0.3 },
        { transform: 'scale(.94) rotate(9deg)', offset: 0.65 },
        { transform: 'none' },
      ],
      { duration: 520 },
    );
    bis = Math.min(spaetestens, Math.max(bis, performance.now() + 1600));
  };
  await X.h(ruf(neu ? 'stern' : 'lob'));
  while (performance.now() < bis) await X.h(warte(150));
  await X.h(
    anim($('#st', ui), [{ transform: 'none' }, { transform: 'translateY(60%) scale(.1) rotate(360deg)' }], {
      duration: 500,
      easing: 'ease-in',
      fill: 'forwards',
    }),
  );
  fx('pling');
  if (neu) await sagAn(X, naechste());
  const nacht = neu && schlaeft(naechste());
  // "Tomorrow …" is only true when exactly this next door sleeps now
  if (t === TAGE.length || schlaeft(t + 1)) await zeigMorgen(X, t, T, nacht);
  // The last picture of the day is a cosy one
  if (nacht) {
    fx('schnarch');
    await pipSagt(X, 'nacht', 'schlaeft', 'bett');
  }
  karte(neu ? t : 0);
}
async function zeigMorgen(X, t, T, weiter) {
  const m = TAGE[t];
  const g = m ? (m.schatten ? img(m.schatten) : figbild(m.gast, m.gastpose)) : '';
  if (m) lade(t);
  const u = setz(
    X,
    `<section class="sag"><div class="blase ohne"><span>${esc(T.morgen)}</span></div><div class="platz">${m ? `<div class="fig haupt"><div class="strahl fig" style="inset:0;width:100%;height:100%"></div><div class="atmet"><div style="position:absolute;inset:0;background:#120c2e;-webkit-mask:url(${g}) 50% 100%/contain no-repeat;mask:url(${g}) 50% 100%/contain no-repeat"></div></div></div>` : `<div class="fig haupt"><div class="atmet"><img src="${figbild(zustand.held, 'jubel')}" alt=""></div></div>`}</div><div class="unten">${weiter ? taste('pfeil', tr('app.go_on')) : taste('haus', tr('app.back_to_the_castle'))}</div></section>`,
  );
  setzeOrt(m ? 'schatten' : 'fest');
  pop($('.haupt', u));
  fx('geist');
  sprich(X, `${t}.morgen`, T.morgen);
  await X.h(new Promise((r) => ($('.knopf', u).onclick = r)));
  fx('tipp');
}
/* ---------- Golden mice ---------- */
const GEHEIM = [
  { n: 5, name: tr('app.splat_alert'), bild: 'klecks', stock: 1, x: 24, y: 29.5, f: () => arcade() },
  { n: 12, name: tr('app.monster_disco'), bild: 'disko', stock: 3, x: 50, y: 93, f: () => disko() },
  { n: 20, name: tr('app.hero_arena'), bild: 'handschuh', stock: 4, x: 50, y: 88.5, f: () => arena() },
];
// Has the child met this character behind a finished door?
const kennt = (w) => TAGE.some((T, i) => fertig(i + 1) && T.seiten.some((p) => p.wer === w));
const geheimOffen = (g) => maeuse() >= g.n || sterne() >= 30 || S.set.modus === 'frei';
function zeigMaus(platz, [x, y], X) {
  if (S.maus[X.t]) return;
  const m = mach(
    `<button type="button" class="maus" aria-label="${tr('app.golden_mouse')}" style="left:calc(${x}% - 32px);top:calc(${y}% - 29px)"><img src="${img('goldmaus')}" alt=""></button>`,
  );
  platz.append(m);
  setTimeout(() => X.lebt() && m.isConnected && fx('quiek'), 1100);
  // Until the child has caught the first mouse, a hand shows that it can be tapped
  const h = maeuse() ? null : hand(platz);
  if (h) {
    h.style.left = `calc(${x}% - 10px)`;
    h.style.top = `calc(${y}% - 2px)`;
  }
  m.onclick = async (e) => {
    e.stopPropagation();
    if (S.maus[X.t]) return;
    h?.remove();
    S.maus[X.t] = Date.now();
    save();
    m.style.overflow = 'visible';
    m.style.zIndex = 20;
    const i = m.firstElementChild;
    i.style.animation = 'none';
    const [a, b] = mitte(m);
    sprueh(a, b, 'stern', 14, 120);
    fx('quiek');
    ruf('maus');
    const z = mach(
      `<div class="zaehler teil" style="left:50%;top:10px;translate:-50% 0;z-index:9"><img src="${img('goldmaus')}" alt=""><span>${tr('app.of_30', maeuse())}</span></div>`,
    );
    effekt().append(z);
    pop(z);
    await anim(
      i,
      [
        { transform: 'none' },
        { transform: 'translateY(-90%) scale(1.7) rotate(360deg)', offset: 0.5 },
        { transform: 'translateY(-90%) scale(1.7) rotate(360deg)', offset: 0.75 },
        { transform: 'translateY(-300%) scale(.2)', opacity: 0 },
      ],
      { duration: 1500, fill: 'forwards' },
    );
    m.remove();
    const g = GEHEIM.find((g) => g.n === maeuse());
    if (g) {
      $('span', z).textContent = tr('app.secret_door_open');
      fx('klick');
      konfetti();
      ruf('geheim');
      await warte(1800);
    }
    z.remove();
  };
}
/* ---------- Title ---------- */
function titel() {
  kontext(0);
  setzeOrt('hof');
  const da = begonnen();
  B.replaceChildren(
    mach(
      `<section class="titel"><div class="nacht">${Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 41 + 7) % 100}%;top:${(i * 29 + 3) % 46}%;--n:${i}"></i>`).join('')}<b></b><img src="${img('klecks')}" alt=""></div><div><h1>${tr('app.knock_knock_castle')}</h1><p>${tr('app.30_doors_and_somebody_lives_behind')}</p></div><div class="reihe"><img src="${img('rumms')}" alt="" data-w="rumms" style="left:0;height:62%;width:34%"><img src="${img('moppel_froh')}" alt="" data-w="moppel" style="right:-1%;height:66%;width:36%"><img src="${img('hoppla')}" alt="" data-w="hoppla" style="left:19%;height:80%;width:30%"><img src="${img('donna')}" alt="" data-w="donna" style="right:20%;height:84%;width:30%"><img src="${img('pieps_jubel')}" alt="" data-w="pieps" style="left:27%;height:66%;width:46%"></div><div class="knoepfe">${da ? taste('spiel', tr('app.keep_playing'), { id: 'los' }) : taste('ohr', tr('app.play_with_voices'), { id: 'stimme' }) + taste('buch', tr('app.play_and_read_it_myself'), { id: 'selbst', klasse: 'weiss klein' })}</div></section>`,
    ),
    mach(
      `<div class="oben"><span class="frei"></span><button type="button" class="rund" id="eltern" aria-label="${tr('app.for_grown_ups')}">${ICON.gross}</button></div>`,
    ),
  );
  $('#eltern').onclick = () => {
    fx('tipp');
    tor(eltern);
  };
  const helden = $$('.reihe [data-w]', B);
  helden.forEach((e, i) => pop(e, i * 90));
  const huepf = (e) =>
    anim(
      e,
      [
        { transform: 'scale(1.1,.86)' },
        { transform: 'translateY(-16%) scale(.95,1.1) rotate(-3deg)', offset: 0.4 },
        { transform: 'translateY(0) scale(1.05,.94)', offset: 0.75 },
        { transform: 'none' },
      ],
      { duration: 520 },
    );
  // Now and then a hero hops, so that a child sees: these can be poked.
  const zeit = setInterval(() => {
    if (!helden[0].isConnected) clearInterval(zeit);
    else if (!ruhig && !document.hidden) huepf(wahlaus(helden));
  }, 2600);
  // Everything that a child pokes answers. The boxes of the figures overlap, so the nearest figure counts.
  $('.reihe', B).onclick = async (t) => {
    const mitten = helden.map((e) => {
      const r = e.getBoundingClientRect();
      const h = Math.min(r.height, (r.width * e.naturalHeight) / (e.naturalWidth || 1));
      return { e, x: r.left + r.width / 2, y: r.bottom - h * 0.6, h };
    });
    const weit = (m) => Math.hypot(t.clientX - m.x, t.clientY - m.y);
    const { e, x, y, h } = mitten.sort((a, b) => weit(a) - weit(b))[0];
    if (Math.abs(t.clientY - y) > h * 0.7) return;
    const w = e.dataset.w;
    wecke();
    fx('boing');
    huepf(e);
    sprueh(x, y, 'stern', 8, 90);
    await lade('x');
    if (e.isConnected) sag(`x.spruch.${w}`, FIG[w].spruch);
  };
  const los = async (v) => {
    wecke();
    if (v !== undefined) stell('stimme', v);
    lade('x');
    fx('tada');
    if (!begonnen()) spielTag(0);
    else karte();
  };
  if (da) $('#los').onclick = () => los();
  else {
    $('#stimme').onclick = () => los(true);
    $('#selbst').onclick = () => los(false);
  }
}
/* ---------- Map ---------- */
const PLAETZE = [
  [
    [24, 97.5],
    [76, 97.5],
    [76, 63.5],
    [24, 63.5],
    [76, 29.5],
  ],
  [
    [24, 96],
    [72, 96],
    [79, 53],
    [48.5, 53],
    [20, 53],
  ],
  [
    [24, 93],
    [76, 93],
    [79, 43],
    [50, 43],
    [21, 43],
  ],
  [
    [22, 88.5],
    [75, 88.5],
    [80, 60],
    [50, 60],
    [20, 60],
  ],
  [
    [21, 94.5],
    [78, 94.5],
    [72, 59.5],
    [46, 59.5],
    [19, 59.5],
  ],
  [
    [24, 93.5],
    [76, 93.5],
    [80, 58.5],
    [50, 58.5],
    [20, 58.5],
  ],
];
const STOCK = [
  tr('app.courtyard'),
  tr('app.kitchen_and_cellar'),
  tr('app.magic_garden'),
  tr('app.dragon_mountain'),
  tr('app.ghost_library'),
  tr('app.shadow_tower'),
];
function karte(neu = 0) {
  const X = kontext(0);
  const n = naechste();
  const nacht = ruht();
  setzeOrt('hof');
  musik('karte');
  let h = `<div class="burg"><div class="turm"><div class="himmel">${Array.from({ length: 26 }, (_, i) => `<i style="position:absolute;left:${(i * 37) % 100}%;top:${(i * 23) % 88}%;width:4px;height:4px;border-radius:4px;background:#fff"></i>`).join('')}<div style="position:absolute;left:50%;bottom:16px;translate:-50% 0;width:min(46%,230px)">${n ? `<img src="${img('grummel')}" alt="${tr('app.count_grumble')}" style="height:200px;margin:0 auto">` : `<img src="${img('d_krone')}" alt="${tr('app.the_star_crown')}" style="width:100%">`}</div></div>`;
  for (let s = 6; s >= 1; s--) {
    h += `<section class="stock ${n && n <= (s - 1) * 5 && S.set.modus !== 'frei' ? 'zu' : ''}"><img src="${img(`b_m${s}`)}" alt="" style="aspect-ratio:${[1200 / 1120, 1200 / 1206, 1200 / 1220, 1, 1, 1][s - 1]}"><h2>${STOCK[s - 1]}</h2>`;
    for (let k = 0; k < 5; k++) {
      const t = (s - 1) * 5 + k + 1;
      const T = TAGE[t - 1];
      const f = fertig(t);
      const dran = t === n && !nacht;
      const z = nacht && (f || t === n);
      const frei = !f && !dran && offen(t); // All doors are open: a choice of the grown-ups
      const [x, y] = PLAETZE[s - 1][k];
      const g = T.gast === 'spiegelheld' ? figbild('spiegelheld') : figbild(T.gast, T.gastpose || FIG[T.gast].pose);
      h += `<button type="button" class="tplatz ${T.boss ? 'boss' : ''} ${f ? 'fertig' : dran ? 'dran' : frei ? 'frei' : 'zu'} ${z ? 'ruht' : ''}" data-t="${t}" style="left:${x}%;top:${y}%" aria-label="${tr('app.door', t, (f ? `: ${T.titel}` : '') + (z ? tr('app.asleep_until_tomorrow') : f ? '' : dran ? tr('app.waiting_for_you') : frei ? tr('app.open') : tr('app.still_closed')))}">${tuer(t, { offen: f && !z, gast: f ? g : '' })}<span class="nr">${t}</span>${f ? `<img class="sternchen" src="${img('d_stern')}" alt="">` : ''}${z ? `<span class="zzz">${tr('app.zzz')}</span>` : ''}</button>`;
    }
    for (const g of GEHEIM)
      if (g.stock === s) {
        const a = geheimOffen(g);
        h += `<button type="button" class="geheim ${a ? 'auf' : ''} ${a && nacht ? 'ruht' : ''}" data-g="${g.n}" style="left:${g.x}%;top:${g.y}%" aria-label="${tr('app.secret_door', g.name)}${a && nacht ? tr('app.asleep_until_tomorrow') : ''}"><img src="${a ? bild(g.bild) : img('goldmaus')}" alt=""><span>${a ? g.name : tr('app.count_of', maeuse(), g.n)}</span>${a && nacht ? `<span class="zzz">${tr('app.zzz')}</span>` : ''}</button>`;
      }
    h += '</section>';
  }
  h += `<div class="boden">${['busch', 'kuerbis', 'pilz', 'laterne', 'busch'].map((d) => `<img src="${img(`d_${d}`)}" alt="" data-spass="${d}">`).join('')}</div></div></div>`;
  B.replaceChildren(mach(h));
  const burg = B.firstElementChild;
  const o = mach(
    `<div class="oben schleier"><button type="button" class="heldklein" id="heldk" aria-label="${tr('app.change_the_superhero')}"><img src="${figbild(zustand.held)}" alt=""></button><div class="zaehler" aria-label="${tr('app.stars')}"><img src="${img('d_stern')}" alt=""><span>${sterne()}</span></div><div class="zaehler" aria-label="${tr('app.golden_mice')}"><img src="${img('goldmaus')}" alt=""><span>${maeuse()}</span></div><span class="frei"></span><button type="button" class="rund" id="album" aria-label="${tr('app.friends_album')}">${ICON.buch}</button><button type="button" class="rund" id="gross" aria-label="${tr('app.for_grown_ups')}">${ICON.gross}</button></div>`,
  );
  B.append(o);
  $('#album', o).onclick = () => {
    fx('tipp');
    album();
  };
  $('#gross', o).onclick = () => {
    fx('tipp');
    tor(eltern);
  };
  $('#heldk', o).onclick = () => {
    fx('tipp');
    heldwechsel();
  };
  burg.addEventListener('click', (e) => {
    const d = e.target.closest('.tplatz');
    const g = e.target.closest('.geheim');
    const s = e.target.closest('[data-spass]');
    if (d) klopfAn(+d.dataset.t, d);
    if (s) {
      fx(s.dataset.spass === 'laterne' ? 'pling' : 'boing');
      anim(
        s,
        [
          { transform: 'none' },
          { transform: 'scale(1.3,.6)', offset: 0.2 },
          { transform: 'translateY(-90%) rotate(14deg) scale(.9,1.15)', offset: 0.5 },
          { transform: 'scale(1.2,.75)', offset: 0.8 },
          { transform: 'none' },
        ],
        { duration: 700 },
      );
      const [x, y] = mitte(s);
      sprueh(x, y, 'stern', 6, 90);
    }
    if (g) {
      const q = GEHEIM.find((q) => q.n === +g.dataset.g);
      if (geheimOffen(q) && ruht()) {
        fx('klopf');
        wackel(g);
        sagKarte('schlaf');
      } else if (geheimOffen(q)) {
        fx('knarz');
        q.f();
      } else {
        fx('quiek');
        wackel(g);
        sagKarte('maeuse');
      }
    }
  });
  // A secret door is new: the castle moves there once and comes back
  const zeigGeheim = async (ms) => {
    if (nacht) return; // It would invite the child to a door that sleeps. The castle shows it tomorrow.
    const g = GEHEIM.find((g) => maeuse() >= g.n && !S.geheim[g.n]);
    const e = g && $(`[data-g="${g.n}"]`, burg);
    if (!e) return;
    const hin = (x) => {
      const r = x.getBoundingClientRect();
      burg.scrollBy({ top: r.top - burg.clientHeight / 2 + r.height / 2, behavior: ruhig ? 'auto' : 'smooth' });
    };
    await X.h(warte(ms));
    S.geheim[g.n] = 1;
    save();
    hin(e);
    await X.h(warte(800));
    sagKarte('geheim');
    sprueh(...mitte(e), 'stern', 18, 160);
    wackel(e);
    const h = hand(e);
    await X.h(warte(3000));
    h.remove();
    const z = $('.dran', burg);
    if (z) hin(z);
  };
  const ziel = $(`[data-t="${neu || n || 30}"]`, burg);
  const hoch = () => {
    const r = ziel.getBoundingClientRect();
    return burg.scrollTop + r.top - burg.clientHeight / 2 + r.height / 2;
  };
  requestAnimationFrame(() => {
    burg.scrollTop = hoch();
    if (neu) {
      pop($('.sternchen', ziel));
      const [x, y] = mitte(ziel);
      sprueh(x, y, 'stern', 16, 150);
      const nz = $(`[data-t="${n}"]`, burg);
      if (nz)
        setTimeout(() => {
          if (X.lebt()) {
            const r = nz.getBoundingClientRect();
            burg.scrollBy({ top: r.top - burg.clientHeight / 2 + r.height / 2, behavior: ruhig ? 'auto' : 'smooth' });
          }
        }, 1300);
    }
    zeigGeheim(neu ? 3000 : 1200);
    const d = $('.dran', burg);
    if (d) {
      hand(d);
      if (!neu) fx(TAGE[n - 1].laut);
    }
  });
  lade('x');
}
// The map has no bubble of its own. This one shows what the voice says, for families without sound.
let kartenuhr;
function sagKarte(k) {
  const [id, text] = allg(k);
  $('.kartenblase', B)?.remove();
  const b = mach(`<div class="blase ohne kartenblase" role="status"><span>${esc(text)}</span></div>`);
  B.append(b);
  pop(b);
  clearTimeout(kartenuhr);
  kartenuhr = setTimeout(() => b.remove(), 3600);
  return sag(id, text);
}
// Opens a door. If the child left it in the middle, it can go on there.
function oeffne(t) {
  fx('klopf');
  still();
  if (S.stand.t === t && S.stand.k > 0 && S.stand.k < TAGE[t - 1].seiten.length) {
    const u = mach(
      `<div class="tor"><div class="kasten"><p>${tr('app.shall_we_go_on_from_where')}</p>${taste('spiel', tr('app.go_on'), { id: 'ja' })}${taste('zurueck', tr('app.start_over'), { id: 'nein', klasse: 'weiss klein' })}</div></div>`,
    );
    B.append(u);
    ruf('weiter');
    $('#ja', u).onclick = () => {
      fx('tipp');
      spielTag(t, S.stand.k);
    };
    $('#nein', u).onclick = () => {
      fx('tipp');
      spielTag(t);
    };
    u.onclick = (e) => {
      if (e.target === u) u.remove();
    };
    return;
  }
  return spielTag(t);
}
async function klopfAn(t, d) {
  if (offen(t)) return oeffne(t);
  fx('klopf');
  wackel(d);
  if (ruht()) return sagKarte('schlaf');
  // Show which door is next: the castle moves there, and the hand points to it
  fx('falsch');
  sagKarte('zu');
  const z = $('.tplatz.dran', B);
  const burg = $('.burg', B);
  if (!z || !burg) return;
  await warte(500);
  const r = z.getBoundingClientRect();
  burg.scrollBy({ top: r.top - burg.clientHeight / 2 + r.height / 2, behavior: ruhig ? 'auto' : 'smooth' });
  await warte(ruhig ? 50 : 650);
  if (z.isConnected) wackel(z);
}
/* ---------- Album, choice of the hero ---------- */
function album() {
  kontext(0);
  musik(null);
  lade('x');
  const L = TAGE.map((T, i) => ({ t: i + 1, w: T.gast, pose: T.gastpose, T }));
  B.replaceChildren(
    mach(
      `<div class="blatt2 album"><div class="in"><h1>${tr('app.my_friends')}</h1><p>${tr(sterne() ? 'app.tap_a_friend_to_hear_them' : 'app.no_friends_yet')}</p><div class="sticker">${L.map((o) => (fertig(o.t) ? `<button type="button" data-w="${o.w}"><img src="${figbild(o.w, o.pose || FIG[o.w].pose)}" alt=""><span>${esc(FIG[o.w].name)}</span></button>` : `<button type="button" disabled><span class="leer">${o.t}</span></button>`)).join('')}</div></div></div>`,
    ),
    zurueckKnopf('#2a1f63'),
  );
  $$('.sticker button[data-w]', B).forEach(
    (b) =>
      (b.onclick = () => {
        const f = FIG[b.dataset.w];
        pop($('img', b));
        fx('hopp');
        sag(`x.spruch.${b.dataset.w}`, f.spruch);
        const [x, y] = mitte(b);
        sprueh(x, y - 20, 'stern', 8, 70);
      }),
  );
}
const zurueckKnopf = (fest = '', ziel = karte) => {
  const o = mach(
    `<div class="oben ${fest ? 'fest' : ''}" style="--grund:${fest}"><button type="button" class="rund" aria-label="${tr('app.back_to_the_castle')}">${ICON.haus}</button></div>`,
  );
  o.firstElementChild.onclick = () => {
    fx('tipp');
    musik(null);
    ziel();
  };
  return o;
};
async function heldwechsel() {
  const X = kontext(0);
  B.replaceChildren(mach('<div style="position:absolute;inset:0"></div>'));
  X.el = B.firstElementChild;
  setzeOrt('dach');
  X.id = '0.3';
  lade(0);
  B.append(zurueckKnopf());
  await SEITEN.held(INTRO[3], X);
  karte();
}
/* ---------- Page for grown-ups ---------- */
function tor(f) {
  const a = 4 + Math.floor(Math.random() * 5);
  const b = 4 + Math.floor(Math.random() * 5);
  // Two digits to type. With three answers to choose from, a child can guess.
  const r = String(a * b);
  let zahl = '';
  const u = mach(
    `<div class="tor"><div class="kasten"><p>${tr('app.for_grown_ups_what_is', a, b)}</p><output class="zahl" aria-live="polite">_ _</output><span class="nochmal" role="status"></span><div class="ziffern">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((x) => `<button type="button" data-x="${x}">${x}</button>`).join('')}</div>${taste('zurueck', tr('app.back'), { id: 'weg', klasse: 'weiss klein' })}</div></div>`,
  );
  B.append(u);
  const weg = () => u.remove();
  $('#weg', u).onclick = weg;
  u.onclick = (e) => {
    if (e.target === u) weg();
  };
  $$('[data-x]', u).forEach((k) => {
    k.onclick = () => {
      if (zahl.length > 1) return;
      fx('tipp');
      zahl += k.dataset.x;
      $('.zahl', u).textContent = zahl.padEnd(2, '_').split('').join(' ');
      if (zahl.length < 2) return;
      if (zahl === r) return f();
      // The window stays open: a slip of the finger is no reason to start again.
      fx('falsch');
      wackel($('.kasten', u));
      $('.nochmal', u).textContent = tr('app.not_quite_try_again');
      setTimeout(() => {
        zahl = '';
        $('.zahl', u).textContent = '_ _';
      }, 600);
    };
  });
  // The keyboard works too
  const onKey = (e) => {
    if (!u.isConnected) return removeEventListener('keydown', onKey);
    if (e.key === 'Escape') return weg();
    $(`[data-x="${/^\d$/.test(e.key) ? e.key : 'none'}"]`, u)?.click();
  };
  addEventListener('keydown', onKey);
}
function eltern() {
  kontext(0);
  musik(null);
  const n = naechste();
  const s = S.set;
  const sch = (k, L) =>
    `<div class="schalter" role="group">${L.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(s[k]) === String(v)}">${t}</button>`).join('')}</div>`;
  B.replaceChildren(
    mach(`<div class="blatt2"><div class="in"><h1>${tr('app.for_grown_ups')}</h1>
  <p>${tr('app.behind_every_door_there_is_a')}</p>
  <p>${tr('app.when_your_child_has_had_enough')}</p>
  <h2>${tr('app.who_reads_aloud')}</h2>${sch('stimme', [
    ['true', tr('app.the_characters_speak')],
    ['false', tr('app.i_read_aloud')],
  ])}
  <h2>${tr('app.which_doors_are_open')}</h2>${sch('modus', [
    ['tag', tr('app.one_after_the_other')],
    ['frei', tr('app.all_doors_are_open')],
  ])}
  ${
    s.modus === 'frei'
      ? `<p>${tr('app.no_limit_with_all_doors_open')}</p>`
      : `<h2>${tr('app.how_many_new_doors_each_day')}</h2>${sch(
          'limit',
          LIMITS.map((l) => [l, l || tr('app.no_limit')]),
        )}<p>${tr(s.limit ? 'app.pip_says_when_only_one_door' : 'app.the_next_door_opens_right_away')}</p>`
  }
  ${n && schlaeft(n) ? `<p><button type="button" class="knopf klein" id="wecken">${tr('app.wake_up_door_now', n)}</button></p>` : ''}
  <h2>${tr('app.what_do_the_pieces_on_the')}</h2>${sch('figuren', [
    ['helden', tr('app.like_the_superheroes')],
    ['klassisch', tr('app.like_real_chess_pieces')],
  ])}<p>${tr('app.tip_from_door_20_on_it')}</p>
  <h2>${tr('app.sound')}</h2>${sch('ton', [
    ['true', tr('app.on')],
    ['false', tr('app.off')],
  ])}<h2>${tr('app.music')}</h2>${sch('musik', [
    ['true', tr('app.on')],
    ['false', tr('app.off')],
  ])}<p>${tr('app.no_sound_on_your_iphone_or')}</p>
  <h2>${tr('app.name_for_the_certificate')}</h2><p><label for="name">${tr('app.optional_it_only_appears_on_the')}</label></p><input id="name" maxlength="24" autocomplete="off" value="${esc(s.name)}">
  <h2>${tr('app.what_do_you_learn_behind_which')}</h2><p>${tr('app.you_can_ask_these_questions_while')}</p>
  <ul class="tagliste">${TAGE.map((T, i) => `<li><b>${i + 1}</b><span>${esc(T.thema)}<small>${esc(T.frage)}</small></span><button type="button" class="knopf klein ${fertig(i + 1) ? '' : 'weiss'}" data-t="${i + 1}" aria-label="${tr('app.open_door', i + 1)}">${tr('app.open_button')}</button></li>`).join('')}</ul>
  <h2>${tr('app.golden_mice')}</h2><p>${tr('app.a_golden_mouse_peeks_out_once', maeuse())}</p>
  <h2>${tr('app.start_from_the_beginning')}</h2><p id="loesch"><button type="button" class="knopf weiss klein">${tr('app.reset_everything')}</button></p>
  <p class="links"><a href="${getHost().home}">${tr('app.all_games')}</a> <a href="${getHost().about}">${tr('app.about')}</a> ${getHost()
    .translations.map((l) => `<a href="${l.href}" hreflang="${l.lang}" lang="${l.lang}">${l.name}</a>`)
    .join(' ')}</p>
  <p style="font-size:15px">${tr('app.pictures_and_voices_were_made_with')}</p></div></div>`),
    // Grown-ups often look here first. Then the story still has to begin on the title screen.
    zurueckKnopf('#fff7e6', () => (begonnen() ? karte() : titel())),
  );
  $$('[data-k]', B).forEach(
    (b) =>
      (b.onclick = () => {
        let v = b.dataset.v;
        v = v === 'true' ? true : v === 'false' ? false : b.dataset.k === 'limit' ? Number(v) : v;
        wecke();
        stell(b.dataset.k, v);
        const y = $('.blatt2').scrollTop;
        eltern();
        $('.blatt2').scrollTop = y;
        fx('tipp');
      }),
  );
  $('#wecken')?.addEventListener('click', () => {
    stell('wach', n);
    fx('tada');
    karte();
  });
  $('#name').oninput = (e) => stell('name', e.target.value.trim());
  $$('[data-t]', B).forEach(
    (b) =>
      (b.onclick = () => {
        wecke();
        oeffne(+b.dataset.t);
      }),
  );
  $('#loesch button').onclick = () => {
    $('#loesch').innerHTML =
      `${tr('app.really_delete_all_stars_and_mice')} <button type="button" class="knopf klein" id="jaweg">${tr('app.yes_delete_them')}</button> <button type="button" class="knopf weiss klein" id="neinweg">${tr('app.no_keep_them')}</button>`;
    $('#neinweg').onclick = () => {
      const y = $('.blatt2').scrollTop;
      eltern();
      $('.blatt2').scrollTop = y;
    };
    $('#jaweg').onclick = () => {
      const set = { ...S.set, t: Date.now(), wach: 0 };
      S = leer();
      S.set = set;
      S.neu = Date.now();
      wende();
      save();
      titel();
    };
  };
}
/* ---------- Secret doors ---------- */
async function arcade() {
  const X = kontext(0);
  musik(null);
  setzeOrt('keller');
  lade('x');
  for (;;) {
    const alle = [
      ['R', 'rumms'],
      ['B', 'zack'],
      ['N', 'hoppla'],
      ['Q', 'donna'],
      ['K', 'gaehn'],
    ];
    // Only characters whose move the child knows. With all doors open, grown-ups decide.
    const bekannt = alle.filter(([, w]) => kennt(w));
    const L = S.set.modus === 'frei' || !bekannt.length ? alle : bekannt;
    B.replaceChildren(mach('<div style="position:absolute;inset:0"></div>'));
    X.el = B.firstElementChild;
    B.append(zurueckKnopf());
    const ui = setz(
      X,
      `<section class="spielseite breit" style="grid-template-rows:auto 1fr;align-items:center"><div class="kopf" style="justify-content:center"><div class="blase"><b>${tr('app.splat_alert')}</b><span>${tr('app.who_will_chase_the_splats_today', S.rekord)}</span></div></div><div class="karten">${L.map(([c, w]) => `<button type="button" class="karte" data-c="${c}"><img src="${img(w)}" alt=""><span>${FIG[w].name}</span></button>`).join('')}</div></section>`,
    );
    $$('.karte', ui).forEach((k, i) => pop(k, i * 80));
    const c = await X.h(new Promise((r) => $$('.karte', ui).forEach((k) => (k.onclick = () => r(k.dataset.c)))));
    fx('tada');
    X.id = `x.spruch.${L.find((l) => l[0] === c)[1]}`;
    const p = {
      wer: L.find((l) => l[0] === c)[1],
      figur: c,
      gross: 5,
      text: tr('app.one_minute_catch_as_many_splats'),
    };
    const z = await alarm(p, X, { endlos: 60000, sprechen: false });
    const neu = z > S.rekord;
    if (neu) {
      S.rekord = z;
      save();
    }
    const e = setz(
      X,
      `<section class="sag"><div class="blase"><b>${neu ? tr('app.new_record') : z ? tr('app.you_did_it') : tr('app.splat_alert')}</b><span>${z ? tr('app.splats_caught', z) : tr('app.the_splats_were_faster')}</span></div><div class="platz"><div class="fig haupt"><div class="atmet"><img src="${z ? figbild(zustand.held, 'jubel') : img('klecks')}" alt=""></div></div></div><div class="unten">${taste('zurueck', tr('app.again'))}</div></section>`,
    );
    pop($('.haupt', e));
    // No praise for nothing: then a Splat laughs, and the child can try again
    if (z) {
      konfetti(neu ? 70 : 30);
      fx('tada');
      ruf('lob');
    } else fx('blubb');
    await X.h(new Promise((r) => ($('.knopf', e).onclick = r)));
  }
}
function disko() {
  const X = kontext(0);
  musik(null);
  setzeOrt('fest');
  wecke();
  const L = ['stampfer_lieb', 'moppel_froh', 'rudi', 'klecksi', 'blech', 'hoppla', 'fluester', 'grummel_lieb'];
  const M = [
    // Patterns of 16 steps
    (k) => k % 4 === 0 && trommel('bum'),
    (k) => k % 8 === 4 && trommel('klatsch'),
    (k) => k % 2 && trommel('zisch'),
    (k) =>
      [72, 0, 0, 76, 0, 0, 79, 0, 84, 0, 0, 79, 0, 76, 0, 0][k] &&
      spiele([72, 0, 0, 76, 0, 0, 79, 0, 84, 0, 0, 79, 0, 76, 0, 0][k], 0.25),
    (k) =>
      [48, 0, 48, 0, 55, 0, 0, 0, 53, 0, 53, 0, 55, 0, 43, 0][k] &&
      spiele([48, 0, 48, 0, 55, 0, 0, 0, 53, 0, 53, 0, 55, 0, 43, 0][k], 0.3, 'square', 0.06),
    (k) => k % 4 === 2 && fx('hopp'),
    (k) =>
      [88, 0, 0, 0, 0, 0, 86, 0, 0, 0, 84, 0, 0, 0, 0, 0][k] &&
      spiele([88, 0, 0, 0, 0, 0, 86, 0, 0, 0, 84, 0, 0, 0, 0, 0][k], 0.7, 'sine', 0.09),
    (k) =>
      [60, 0, 64, 0, 67, 0, 64, 0, 65, 0, 69, 0, 67, 0, 62, 0][k] &&
      spiele([60, 0, 64, 0, 67, 0, 64, 0, 65, 0, 69, 0, 67, 0, 62, 0][k], 0.2, 'sawtooth', 0.035),
  ];
  const AN = new Set([0]);
  B.replaceChildren(
    mach(
      `<div style="position:absolute;inset:0"><div class="licht"></div><section class="spielseite breit" style="grid-template-rows:auto 1fr"><div class="kopf" style="justify-content:center"><div class="blase ohne"><b>${tr('app.monster_disco')}</b><span>${tr('app.tap_the_dancers_each_one_plays')}</span></div></div><div class="disko">${L.map((n, i) => `<button type="button" data-i="${i}" aria-pressed="${AN.has(i)}" aria-label="${FIG[n.split('_')[0]].name}"><img src="${img(n)}" alt=""></button>`).join('')}</div></section></div>`,
    ),
    zurueckKnopf(),
  );
  const K = $$('.disko button', B);
  K.forEach(
    (b, i) =>
      (b.onclick = () => {
        AN.has(i) ? AN.delete(i) : AN.add(i);
        b.setAttribute('aria-pressed', AN.has(i));
        fx('plopp');
      }),
  );
  let k = 0;
  const li = $('.licht', B);
  const iv = setInterval(() => {
    if (!X.lebt()) return clearInterval(iv);
    AN.forEach((i) => {
      M[i](k % 16);
      if (k % 4 === 0)
        anim(
          K[i].firstElementChild,
          [
            { transform: 'none' },
            { transform: `translateY(-14%) rotate(${k % 8 ? 7 : -7}deg)` },
            { transform: 'none' },
          ],
          { duration: 430 },
        );
    });
    if (k % 4 === 0) li.style.background = ['#ff4fa3', '#ffd23f', '#4fd0ff', '#7dff8a'][(k / 4) % 4];
    k++;
  }, 125);
}
// Random capture puzzle: exactly one white piece hits exactly one villain
function zufallsaufgabe() {
  const wer = wahlaus(['R', 'B', 'N', 'Q', 'P']);
  const b = 'rbnqp';
  for (;;) {
    const z = Array(25).fill('.');
    const i = Math.floor(Math.random() * 25);
    if (wer === 'P' && i < 10) continue;
    z[i] = wer;
    for (let k = 0; k < 4; k++) {
      const j = Math.floor(Math.random() * 25);
      if (z[j] === '.') z[j] = k ? 'p' : wahlaus(b.split(''));
    }
    const brett = z.join('').match(/.{5}/g).join('|');
    const S = C.lies(brett.split('|'));
    if (C.zuege(S, i).filter((j) => C.dunkel(S.b[j])).length === 1)
      return {
        t: 'schach',
        art: 'schlag1',
        wer: { R: 'rumms', B: C.farbe(S, i) === 'hell' ? 'zick' : 'zack', N: 'hoppla', Q: 'donna', P: 'pieps' }[wer],
        text: tr('app.who_can_i_catch'),
        brett,
      };
  }
}
const ARENA = ['stampfer', 'huschi', 'wieher', 'fies', 'grummel', 'riesenklecks'];
async function arena() {
  const X = kontext(0);
  setzeOrt('turnier');
  lade('x');
  lade(29);
  const matts = TAGE.flatMap((T, i) =>
    T.seiten
      .flatMap((p) => (p.t === 'kampf' ? p.runden : [p]))
      .filter((p) => ['matt', 'gabel', 'gibschach'].includes(p.art) && fertig(i + 1)),
  );
  for (;;) {
    B.replaceChildren(mach('<div style="position:absolute;inset:0"></div>'));
    X.el = B.firstElementChild;
    B.append(zurueckKnopf());
    const ui = setz(
      X,
      `<section class="spielseite breit" style="grid-template-rows:auto 1fr;align-items:center"><div class="kopf" style="justify-content:center"><div class="blase"><b>${tr('app.hero_arena')}</b><span>${tr('app.who_will_you_fight_today_just')}</span></div></div><div class="karten">${ARENA.map((w) => `<button type="button" class="karte" data-w="${w}"><img src="${img(w)}" alt=""><span>${{ fies: tr('app.lady_nasty') }[w] || FIG[w].name}</span></button>`).join('')}</div></section>`,
    );
    $$('.karte', ui).forEach((k, i) => pop(k, i * 70));
    const w = await X.h(new Promise((r) => $$('.karte', ui).forEach((k) => (k.onclick = () => r(k.dataset.w)))));
    fx('blitz');
    musik('kampf');
    for (let k = 0; k < 5; k++) {
      const p = matts.length && k > 2 ? wahlaus(matts) : zufallsaufgabe();
      const u = spielseite(X, p.wer, p.pose, p.text, { klasse: 'zweikampf' });
      $('.kopf', u).append(
        mach(
          `<div class="wer gegner"><div class="atmet"><img src="${img(w)}" alt=""></div><div class="herzen">${Array.from({ length: 5 }, (_, i) => (i < 5 - k ? ICON.herz : ICON.herzleer)).join('')}</div></div>`,
        ),
      );
      await raetsel(p, X, u, `x.spruch.${p.wer}`);
      await X.h(duell(k % 2 ? p.wer : zustand.held, w, '', k === 4));
    }
    musik(null);
    konfetti(60);
    fx('tada');
    const e = setz(
      X,
      `<section class="sag"><div class="blase"><b>${tr('app.you_won')}</b><span>${tr('app.and_now_shake_hands_good_game')}</span></div><div class="platz"><div class="fig links" style="width:54%;height:66%;bottom:20%"><div class="atmet"><img src="${figbild(zustand.held, 'jubel')}" alt=""></div></div><div class="fig rechts" style="width:46%;height:70%;right:1%;bottom:20%"><div class="atmet"><img src="${w === 'riesenklecks' ? img('klecksi') : figbild(w, 'lieb')}" alt=""></div></div></div><div class="unten"><button type="button" class="knopf">${tr('app.another_fight')}</button></div></section>`,
    );
    ruf('lob');
    await X.h(new Promise((r) => ($('.knopf', e).onclick = r)));
  }
}
/* ---------- Start ---------- */
// The start of a touch does not count as permission for sound, only its end does. So every kind of input wakes up the sound.
for (const kind of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
  addEventListener(kind, () => wecke(), { capture: true, passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) still();
  else weckeWieder();
});
addEventListener('pageshow', (e) => e.persisted && weckeWieder());
document.addEventListener('contextmenu', (e) => e.preventDefault());
const zeigSeite = () => {
  const m = /^#t(\d+)-(\d+)$/.exec(location.hash);
  if (m && !ruht()) {
    spielTag(Math.min(30, +m[1]), +m[2]);
    return true;
  }
};
if (!zeigSeite()) titel();
addEventListener('hashchange', zeigSeite);
