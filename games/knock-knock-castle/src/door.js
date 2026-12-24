/** The 30 doors of the castle. The game and the wall of doors on the game page draw them from here. */
import './door.css';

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
