// Stage: characters, effects, small helpers

import { tr } from '../../../src/kit/i18n.js';
import { img } from './media.js';
import { fx } from './sound.js';
import { FIG } from './story.js';
export const $ = (s, e = document) => e.querySelector(s);
export const mach = (h) => {
  const t = document.createElement('template');
  t.innerHTML = h.trim();
  return t.content.firstElementChild;
};
export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const warte = (ms) => new Promise((r) => setTimeout(r, ms));
export const zuf = (a, b) => a + Math.random() * (b - a),
  wahlaus = (a) => a[Math.floor(Math.random() * a.length)];
export const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const misch = (a) => {
  a = a.slice();
  for (let i = a.length; i > 1; ) {
    const j = Math.floor(Math.random() * i--);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const bild = (n) => img(n.startsWith('../') ? n.slice(3) : FIG[n] ? n : `d_${n}`);
export const zustand = { held: 'falke', figuren: 'helden' };
export const figbild = (wer, pose) =>
  wer === 'spiegelheld' ? img(`${zustand.held}${pose ? `_${pose}` : ''}`) : img(`${wer}${pose ? `_${pose}` : ''}`);
const vorrat = new Map();
export const hol = (u) => {
  if (!vorrat.has(u)) {
    const i = new Image();
    i.src = u;
    vorrat.set(u, i.decode?.().catch(() => {}) || Promise.resolve());
  }
  return vorrat.get(u);
};
export const anim = (e, k, o) => {
  if (!e?.animate) return Promise.resolve();
  const a = e.animate(k, { fill: 'none', easing: 'cubic-bezier(.3,.9,.4,1)', ...o, duration: ruhig ? 1 : o.duration });
  return a.finished.catch(() => {});
};
export const pop = (e, d = 0) =>
  anim(
    e,
    [
      { transform: 'translateY(45%) scale(.5,.3)', opacity: 0 },
      { transform: 'translateY(-7%) scale(.94,1.12)', opacity: 1, offset: 0.55 },
      { transform: 'translateY(1%) scale(1.06,.93)', offset: 0.78 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 520, delay: d, fill: 'backwards' },
  );
export const wackel = (e) =>
  anim(
    e,
    [0, -9, 9, -6, 6, 0].map((x) => ({ transform: `translateX(${x}px)` })),
    { duration: 380 },
  );
export const ICON = {
  haus: '<svg viewBox="0 0 24 24"><path d="M3 12 12 4l9 8M6 10v10h12V10" fill="none" stroke="#1c1433" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ohr: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l6 5V4L8 9z" fill="#1c1433"/><path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="#1c1433" stroke-width="2.4" stroke-linecap="round"/></svg>',
  stumm:
    '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l6 5V4L8 9z" fill="#1c1433"/><path d="m17 9 5 6m0-6-5 6" stroke="#f0403f" stroke-width="2.8" stroke-linecap="round"/></svg>',
  pfeil:
    '<svg viewBox="0 0 24 24"><path d="M5 12h13M12 5l7 7-7 7" fill="none" stroke="#1c1433" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  buch: '<svg viewBox="0 0 24 24"><path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zm0 0v14" fill="#fff" stroke="#1c1433" stroke-width="2.4" stroke-linejoin="round"/></svg>',
  gross:
    '<svg viewBox="0 0 24 24"><circle cx="8" cy="7" r="3.5" fill="#1c1433"/><path d="M2 21c0-6 2.5-8.500 6-8.500s6 2.500 6 8.500z" fill="#1c1433"/><circle cx="18" cy="12" r="2.500" fill="#1c1433"/><path d="M14.500 21c0-4 1.500-5.500 3.500-5.500s3.500 1.500 3.500 5.500z" fill="#1c1433"/></svg>',
  zurueck:
    '<svg viewBox="0 0 24 24"><path d="M4 5v6h6M4.500 11a8 8 0 1 1 1.500 6" fill="none" stroke="#1c1433" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  spiel:
    '<svg viewBox="0 0 24 24"><path d="M7 4.500v15l13-7.500z" fill="#1c1433" stroke="#1c1433" stroke-width="2.500" stroke-linejoin="round"/></svg>',
  hand: '<svg viewBox="0 0 64 64"><path d="M25 6c4 0 6 3 6 6v15l14 3c6 1 9 5 8 11l-3 12c-1 5-4 7-9 7H29c-4 0-7-2-9-5L9 38c-2-3-1-6 1-7 3-2 6-1 8 2l2 3V12c0-3 2-6 5-6z" fill="#fff" stroke="#1c1433" stroke-width="4" stroke-linejoin="round"/></svg>',
  herz: '<svg viewBox="0 0 24 24"><path d="M12 21C4 15 2 11 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 3-2 7-10 13z" fill="#f0403f" stroke="#1c1433" stroke-width="2.200" stroke-linejoin="round"/></svg>',
  herzleer:
    '<svg viewBox="0 0 24 24"><path d="M12 21C4 15 2 11 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 3-2 7-10 13z" fill="#5b4d78" stroke="#1c1433" stroke-width="2.200" stroke-linejoin="round"/></svg>',
};
export const effekt = () => $('#effekt');
/* ---- Particles ---- */
const FARBEN = ['#ffd23f', '#f0403f', '#3f8cff', '#35b36b', '#ff7ac8', '#fff'];
export function konfetti(n = 46) {
  if (ruhig) return;
  const E = $('#hinten');
  const w = E.clientWidth;
  const h = E.clientHeight;
  for (let i = 0; i < n; i++) {
    const t = mach(
      `<i class="teil" style="left:${zuf(0, w)}px;top:-24px;width:${zuf(9, 16)}px;height:${zuf(12, 22)}px;background:${wahlaus(FARBEN)};border-radius:${i % 3 ? 3 : 20}px"></i>`,
    );
    E.append(t);
    anim(
      t,
      [{ transform: 'none' }, { transform: `translate(${zuf(-90, 90)}px,${h + 60}px) rotate(${zuf(-900, 900)}deg)` }],
      { duration: zuf(1500, 3000), delay: zuf(0, 500), easing: 'cubic-bezier(.2,.4,.6,1)' },
    ).then(() => t.remove());
  }
}
const HERZ =
  '<svg viewBox="0 0 24 24" width="100%"><path d="M12 21C4 15 2 11 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 3-2 7-10 13z" fill="#ff5a8f"/></svg>';
const STERN =
  '<svg viewBox="0 0 24 24" width="100%"><path d="m12 1 3 7.500 8 .5-6 5 2 8-7-4.500L5 22l2-8-6-5 8-.5z" fill="#ffd23f" stroke="#1c1433" stroke-width="1.200"/></svg>';
export function sprueh(x, y, art = 'stern', n = 12, weit = 130) {
  if (ruhig) return;
  const E = effekt();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + zuf(-0.2, 0.2);
    const r = zuf(0.5, 1) * weit;
    const g = zuf(14, 30);
    const t = mach(
      `<i class="teil" style="left:${x - g / 2}px;top:${y - g / 2}px;width:${g}px;height:${g}px">${art === 'herz' ? HERZ : art === 'stern' ? STERN : `<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="${zuf(3, 5)}" fill="${art}"/></svg>`}</i>`,
    );
    E.append(t);
    anim(
      t,
      [
        { transform: 'scale(.2)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) scale(1)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${Math.cos(a) * r * 1.15}px,${Math.sin(a) * r * 1.15 + 40}px) scale(.3)`, opacity: 0 },
      ],
      { duration: zuf(500, 900) },
    ).then(() => t.remove());
  }
}
export const mitte = (e) => {
  const r = e.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};
export const beben = (st = 10) =>
  anim(
    $('#welt'),
    [0, -1, 1, -0.8, 0.8, -0.4, 0.4, 0].map((k, i) => ({
      transform: `translate(${k * st}px,${(i % 2 ? 1 : -1) * k * st * 0.5}px)`,
    })),
    { duration: 460 },
  );
export function blitz() {
  const t = mach('<i class="teil" style="inset:0;background:#fff"></i>');
  effekt().append(t);
  anim(t, [{ opacity: 0.85 }, { opacity: 0, offset: 0.35 }, { opacity: 0.5, offset: 0.45 }, { opacity: 0 }], {
    duration: 520,
  }).then(() => t.remove());
}
const ZACKEN =
  '<svg viewBox="0 0 400 260"><path d="M200 6l28 48 58-38-8 58 78-14-46 52 84 20-78 28 54 44-80-6 14 54-64-34-34 38-26-44-56 34 6-56-86 12 52-46L8 134l80-24L42 58l78 12-6-54 58 38z" fill="FARBE" stroke="#1c1433" stroke-width="7" stroke-linejoin="round"/></svg>';
export async function krach(wort, farbe = '#f0403f', ms = 850) {
  const k = mach(
    `<div class="krach ${wort.length > 7 ? 'lang' : ''}" aria-hidden="true">${ZACKEN.replace('FARBE', farbe)}<span>${esc(wort)}</span></div>`,
  );
  effekt().append(k);
  await anim(
    k,
    [
      { transform: 'scale(.1) rotate(-25deg)' },
      { transform: 'scale(1.16) rotate(4deg)', offset: 0.22 },
      { transform: 'scale(1)', offset: 0.34 },
      { transform: 'scale(1.03)', offset: 0.82 },
      { transform: 'scale(1.35)', opacity: 0 },
    ],
    { duration: ms },
  );
  if (ruhig) await warte(500);
  k.remove();
}
export const EFFEKTE = {
  konfetti: () => {
    konfetti();
    fx('tada');
  },
  wackeln: () => {
    beben();
    fx('schlag');
  },
  blitz: () => {
    blitz();
    fx('blitz');
    setTimeout(() => fx('donner'), 200);
  },
  knall: () => {
    blitz();
    beben(16);
    fx('knall');
    const E = effekt();
    for (let i = 0; i < 4; i++)
      setTimeout(
        () =>
          sprueh(
            zuf(0.2, 0.8) * E.clientWidth,
            zuf(0.3, 0.7) * E.clientHeight,
            wahlaus(['#2b2540', 'stern', '#ff7ac8']),
            12,
            190,
          ),
        i * 130,
      );
  },
  platsch: () => {
    fx('platsch');
    const E = effekt();
    sprueh(E.clientWidth / 2, E.clientHeight * 0.65, '#2b2540', 14, 200);
  },
  herzen: () => {
    fx('stern');
    const E = effekt();
    for (let i = 0; i < 3; i++)
      setTimeout(() => sprueh(zuf(0.3, 0.7) * E.clientWidth, zuf(0.4, 0.7) * E.clientHeight, 'herz', 8, 140), i * 260);
  },
  magie: () => {
    fx('magie');
    const E = effekt();
    for (let i = 0; i < 4; i++)
      setTimeout(
        () =>
          sprueh(
            zuf(0.2, 0.8) * E.clientWidth,
            zuf(0.3, 0.8) * E.clientHeight,
            wahlaus(['stern', '#ff7ac8', '#6fe0ff']),
            9,
            120,
          ),
        i * 180,
      );
  },
  wusch: () => fx('wusch'),
  huepfen: () => fx('boing'),
  disko: () => {
    fx('tada');
    konfetti(30);
  },
  schnee() {
    fx('wind');
    const E = $('#hinten');
    const w = E.clientWidth;
    const h = E.clientHeight;
    if (!ruhig)
      for (let i = 0; i < 40; i++) {
        const g = zuf(8, 20);
        const t = mach(
          `<i class="teil" style="left:${zuf(0, w)}px;top:-24px;width:${g}px;height:${g}px;background:#fff;border-radius:50%"></i>`,
        );
        E.append(t);
        anim(t, [{ transform: 'none' }, { transform: `translate(${zuf(-60, 60)}px,${h + 50}px)` }], {
          duration: zuf(2200, 4200),
          delay: zuf(0, 900),
          easing: 'linear',
        }).then(() => t.remove());
      }
  },
};
// Comic panel: the hero jumps in from the left, the opponent flies away to the right
const TON = {
  falke: ['#2f5fd0', '#5b8cf0'],
  blitz: ['#f0403f', '#ffb52f'],
  drache: ['#2c9a55', '#7ed06a'],
  stern: ['#6a3bd0', '#a77cf5'],
  pieps: ['#f0403f', '#ff8a5c'],
  rumms: ['#f07a1f', '#ffb95c'],
  zick: ['#e0a800', '#ffdf5c'],
  zack: ['#2f6fe0', '#7db0ff'],
  hoppla: ['#0fa3b8', '#6fe0ea'],
  donna: ['#d02f7a', '#ff8fc0'],
  gaehn: ['#7a3bc0', '#b98af0'],
};
const WORT = {
  pieps: tr('effect.bam'),
  rumms: tr('effect.boom'),
  zick: tr('effect.swish'),
  zack: tr('effect.swish'),
  hoppla: tr('effect.boing'),
  donna: tr('effect.zap'),
  gaehn: tr('effect.yawn'),
};
export async function duell(held, gegner, wort, ende = false) {
  const da = ['pieps', 'rumms', 'zick', 'zack', 'hoppla', 'donna'].includes(held);
  const hb = figbild(held === 'gaehn' ? 'gaehn' : held, held === 'gaehn' ? 'wach' : 'kampf');
  const gb = img(gegner);
  await Promise.race([Promise.all([hol(hb), hol(gb)]), warte(900)]);
  const [a, b] = TON[held] || TON.falke;
  const d = mach(
    `<div class="duell" style="--a:${a};--b:${b}" aria-hidden="true"><div class="g"><img src="${gb}" alt=""></div><div class="h"><img src="${hb}" alt=""></div></div>`,
  );
  const E = effekt();
  E.classList.add('fang');
  E.append(d);
  fx('wusch');
  anim(d, [{ clipPath: 'polygon(0 0,0 0,0 100%,0 100%)' }, { clipPath: 'polygon(0 0,130% 0,100% 100%,0 100%)' }], {
    duration: 220,
  });
  const h = $('.h', d);
  const g = $('.g', d);
  anim(g, [{ transform: 'translateX(30%)' }, { transform: 'none' }], { duration: 300 });
  await anim(
    h,
    [
      { transform: 'translateX(-120%) rotate(-10deg)' },
      { transform: 'translateX(0) scale(.94,1.04)', offset: 0.5 },
      { transform: 'translateX(-6%)', offset: 0.72 },
      { transform: 'translateX(38%) scale(1.1)' },
    ],
    { duration: 640, easing: 'ease-in' },
  );
  fx('schlag');
  beben(14);
  krach(
    wort || (da || held === 'gaehn' ? WORT[held] : wahlaus([tr('effect.kaboom'), tr('effect.bonk'), tr('effect.pow')])),
    a,
    ende ? 1200 : 900,
  );
  await anim(
    g,
    ende
      ? [
          { transform: 'none' },
          { transform: 'translate(20%,-20%) rotate(50deg) scale(.9)', offset: 0.2 },
          { transform: 'translate(60%,-190%) rotate(760deg) scale(.15)' },
        ]
      : [
          { transform: 'none' },
          { transform: 'translateX(22%) rotate(16deg) scale(.94,1.05)', offset: 0.25 },
          { transform: 'translateX(10%) rotate(-8deg)', offset: 0.6 },
          { transform: 'translateX(14%) rotate(3deg)' },
        ],
    { duration: ende ? 1200 : 760, fill: 'forwards' },
  );
  if (ruhig) await warte(500);
  await anim(d, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 });
  d.remove();
  E.classList.remove('fang');
}
// A button for children who cannot read: always a picture and the words
export const taste = (icon, text, { id = '', klasse = '' } = {}) =>
  `<button type="button" class="knopf ${klasse}"${id && ` id="${id}"`}>${ICON[icon]}<span>${text}</span></button>`;
export const hand = (e) => {
  const h = mach(`<div class="haendchen">${ICON.hand}</div>`);
  e.append(h);
  return h;
};
/* ---- Doors: each one looks different ---- */
const TF = [
  '#c8553d',
  '#e08a2e',
  '#3f6fb5',
  '#3f9c5f',
  '#5b3f8f',
  '#d0a32f',
  '#8f3f6f',
  '#6b4a9c',
  '#2f8f9c',
  '#4a4a5e',
  '#6fa83f',
  '#7a2f4f',
  '#9c3fb0',
  '#7f6fc0',
  '#2f2f5a',
  '#b03f2f',
  '#7a5230',
  '#7f8fa5',
  '#2f4fa0',
  '#3a2f55',
  '#5f9fb0',
  '#c0603f',
  '#8fc7e8',
  '#c79f3f',
  '#a04fc0',
  '#3a3f6a',
  '#5a6f4f',
  '#c03f3f',
  '#3f2060',
  '#d84f8f',
];
const FO = [
  '48% 48% 10px 10px/34% 34% 6px 6px',
  '14px 14px 8px 8px',
  '50%/50%',
  '60px 14px 10px 10px',
  '30% 30% 8px 8px/22% 22% 5px 5px',
];
export function tuer(t, { offen = false, gast = '' } = {}) {
  const f = TF[(t - 1) % 30];
  const o = FO[(t * 3 + 1) % 5];
  const k = t % 6;
  const d = '#1c1433';
  const deko = [
    `<path d="M50 34l5 13h14l-11 9 4 13-12-8-12 8 4-13-11-9h14z" fill="#ffd23f" stroke="${d}" stroke-width="2"/>`,
    `<circle cx="50" cy="42" r="15" fill="#bfe9ff" stroke="${d}" stroke-width="3"/><path d="M50 27v30M35 42h30" stroke="${d}" stroke-width="2.500"/>`,
    `<path d="M50 62C33 50 32 42 34 37c4-7 13-5 16 1 3-6 12-8 16-1 2 5 1 13-16 25z" fill="#ff7a8f" stroke="${d}" stroke-width="2.500"/>`,
    `<path d="M36 58V40a14 14 0 0 1 28 0v18z" fill="#ffe79a" stroke="${d}" stroke-width="3"/><path d="M50 27v31M36 45h28" stroke="${d}" stroke-width="2.500"/>`,
    `<circle cx="50" cy="46" r="10" fill="none" stroke="#ffd23f" stroke-width="5"/><circle cx="50" cy="35" r="5" fill="#ffd23f" stroke="${d}" stroke-width="2"/>`,
    `<ellipse cx="40" cy="42" rx="7" ry="9" fill="#fff" stroke="${d}" stroke-width="2.500"/><ellipse cx="60" cy="42" rx="7" ry="9" fill="#fff" stroke="${d}" stroke-width="2.500"/><circle cx="41" cy="44" r="3" fill="${d}"/><circle cx="61" cy="44" r="3" fill="${d}"/><path d="M38 60q12 10 24 0" fill="none" stroke="${d}" stroke-width="3" stroke-linecap="round"/>`,
  ][k];
  const holz =
    t % 4 === 3
      ? `<path d="M0 100h100M0 33h100" stroke="${d}" stroke-width="7"/><g fill="#ffd23f" stroke="${d}">${[10, 30, 50, 70, 90].map((x) => `<circle cx="${x}" cy="100" r="2.500"/><circle cx="${x}" cy="33" r="2.500" opacity="0"/>`).join('')}</g>`
      : `<path d="M20 0v134M40 0v134M60 0v134M80 0v134" stroke="#00000033" stroke-width="2"/><path d="M-2 104h${t % 2 ? 46 : 72}l6 5-6 5H-2z" fill="#4a3d66" stroke="${d}" stroke-width="2.500"/>`;
  return `<div class="tuer ${offen ? 'offen' : ''}" style="--farbe:${f};--form:${o};--stein:${t > 25 ? '#6a5a96' : t > 20 ? '#5fa0a8' : t > 15 ? '#c98a5a' : t > 10 ? '#7fae7a' : t > 5 ? '#c99a83' : '#a9a3c4'}"><div class="rahmen"></div><div class="innen">${gast ? `<img src="${gast}" alt="">` : ''}</div><div class="blatt"><svg viewBox="0 0 100 133" preserveAspectRatio="none" aria-hidden="true">${holz}${deko}<circle cx="84" cy="80" r="6" fill="#ffd23f" stroke="${d}" stroke-width="2.500"/></svg></div></div>`;
}
