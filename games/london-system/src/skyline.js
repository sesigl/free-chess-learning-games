/**
 * "Light up London": every reply by Black is a window. When the player solves it, the light goes on.
 * Each group of replies is a building. The buildings link to their group.
 */
import { tr } from '../../../src/kit/i18n.js';
import { GR, SIT } from './content.js';

const W = 13; // width and height of a window, and the gaps between them
const H = 17;
const GX = 9;
const GY = 12;
const GROUND = 300;
const WALLS = ['#17405f', '#1f5370', '#143753', '#1b4a68', '#235c78'];

/** Roofs. `x` is the left edge, `w` the width and `y` the top of the wall. */
const ROOFS = {
  gable: (x, w, y) =>
    `<path d="M${x - 5} ${y}L${x + w / 2} ${y - 34}L${x + w + 5} ${y}z"/><path d="M${x + w * 0.72} ${y - 38}h11v26h-11z"/>`,
  flat: (x, w, y) =>
    `<path d="M${x - 5} ${y - 9}h${w + 10}v10h${-w - 10}z"/><path d="M${x + 12} ${y - 27}h10v19h-10zM${x + 26} ${y - 22}h10v14h-10z"/>`,
  dome: (x, w, y) =>
    `<path d="M${x + 6} ${y}a${w / 2 - 6} ${w / 2 - 6} 0 0 1 ${w - 12} 0z"/><path d="M${x + w / 2 - 3} ${y - w / 2 - 22}h6v32h-6z"/><circle cx="${x + w / 2}" cy="${y - w / 2 - 22}" r="6"/>`,
  spire: (x, w, y) =>
    `<path d="M${x - 4} ${y - 8}h${w + 8}v9h${-w - 8}z"/><path d="M${x + w / 2 - 17} ${y - 7}v-26l17-54 17 54v26z"/>`,
  steps: (x, w, y) => `<path d="M${x} ${y + 1}v-13h14v-13h14v-12h${w - 56}v12h14v13h14v13z"/>`,
  clock: (x, w, y) =>
    `<path d="M${x - 5} ${y - 8}h${w + 10}v9h${-w - 10}z"/><path d="M${x + w / 2 - 25} ${y - 7}v-62h50v62z"/><path d="M${x + w / 2 - 30} ${y - 68}l30-46 30 46z"/><circle class="clock" cx="${x + w / 2}" cy="${y - 40}" r="17"/><path class="hands" d="M${x + w / 2} ${y - 51}v11l7 5"/>`,
};
/** Columns and roof of each building, in the order of the groups. */
const PLAN = [
  [3, 'gable'],
  [4, 'flat'],
  [3, 'dome'],
  [4, 'steps'],
  [4, 'gable'],
  [2, 'clock'],
  [5, 'flat'],
  [2, 'spire'],
  [4, 'dome'],
  [3, 'gable'],
];

function building(index, x) {
  const situations = SIT.filter((entry) => entry.g === index + 1);
  const [columns, roof] = PLAN[index % PLAN.length];
  const w = columns * (W + GX) + GX + 8;
  const rows = Math.ceil(situations.length / columns);
  const top = GROUND - rows * (H + GY) - 42;
  const windows = situations
    .map((entry, i) => {
      const cx = x + 4 + GX + (i % columns) * (W + GX);
      const cy = top + GY + Math.floor(i / columns) * (H + GY);
      return `<rect class="win" data-id="${entry.id}" x="${cx}" y="${cy}" width="${W}" height="${H}" rx="1.500"/>`;
    })
    .join('');
  return {
    w,
    html: `<a href="#k-${index + 1}" class="house" style="--wall:${WALLS[index % WALLS.length]};--n:${index}"><title></title><g class="shape">${ROOFS[roof](x, w, top)}<path d="M${x} ${top}h${w}V${GROUND}H${x}z"/></g>${windows}<path class="door" d="M${x + w / 2 - 7} ${GROUND}v-19a7 7 0 0 1 14 0v19z"/></a>`,
  };
}

/** SVG with all buildings. Call `light()` after it is in the page. */
export function skyline() {
  let x = 16;
  const houses = GR.slice(1).map((_, index) => {
    const { w, html } = building(index, x);
    x += w + 12;
    return html;
  });
  return `<svg class="skyline" viewBox="0 0 ${x + 4} ${GROUND}" preserveAspectRatio="xMidYMax meet" role="group" aria-label="${tr('light.skyline')}">${houses.join('')}</svg>`;
}

const progress = (state, group) => {
  const all = SIT.filter((entry) => entry.g === group);
  return [all.filter((entry) => state.sit[entry.id]?.ok).length, all.length];
};

/** Shown after an exercise when the player has solved a reply for the first time: its window lights up. */
export function windowOn(group, state) {
  const [done, all] = progress(state, group);
  return `<div class="won"><svg viewBox="0 0 92 84" aria-hidden="true"><path class="beam" d="M14 74L0 84h92L78 74z"/><path fill="#fdf4e1" stroke="#14202e" stroke-width="3" d="M16 10h60v62H16z"/><path class="glass" d="M23 17h46v48H23z"/><path class="cat" fill="#14202e" d="M37 65c-3-9 0-16 4-19l-1-11 6 5h6l6-5-1 12c4 4 7 10 5 18 5 0 7-3 6-8 5 6 2 12-5 12H37z"/><path fill="none" stroke="#fdf4e1" stroke-width="4" d="M46 17v48M23 39h46"/><path fill="none" stroke="#14202e" stroke-width="3" d="M23 17h46v48H23zM11 72h70v7H11z"/></svg><p>${tr(done === all ? 'light.building' : 'light.new')}<br><small>${GR[group]}: ${tr('light.of', done, all)}</small></p></div>`;
}

/** Number of solved replies. */
export const lit = (state) => SIT.filter((entry) => state.sit[entry.id]?.ok).length;

/** Switches the windows on or off, everywhere in the page. */
export function light(state) {
  for (const win of document.querySelectorAll('.win[data-id]')) {
    const entry = state.sit[win.dataset.id];
    win.classList.toggle('on', Boolean(entry?.ok));
    win.classList.toggle('bright', (entry?.box ?? 0) > 2);
  }
  for (const house of document.querySelectorAll('.house')) {
    const group = Number(house.getAttribute('href').slice(3));
    const [done, all] = progress(state, group);
    house.querySelector('title').textContent = `${GR[group]}: ${tr('light.of', done, all)}`;
    house.classList.toggle('all', done === all);
  }
  const chip = document.querySelector('.lights');
  if (!chip) return;
  const count = lit(state);
  const before = Number(chip.dataset.count ?? count);
  chip.dataset.count = count;
  chip.querySelector('b').textContent = count;
  chip.querySelector('.pane').classList.toggle('f', count > 0);
  chip.setAttribute('aria-label', tr('light.chip', count, SIT.length));
  if (count > before) {
    chip.classList.remove('up');
    void chip.offsetWidth;
    chip.classList.add('up');
  }
}
