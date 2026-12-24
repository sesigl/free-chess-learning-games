/** Behavior of the pop-up chessboard. See `src/components/ChessTable.astro`. */

import { knightPath, squareAt, toPoint } from '../kit/knight.js';
import { readProgress } from '../kit/progress.js';
import { leanToPointer } from './lean.js';

const HOP = 390;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class ChessTable extends HTMLElement {
  connectedCallback() {
    this.text = JSON.parse(this.dataset.messages);
    this.at = this.dataset.start;
    this.knight = this.querySelector('.knight');
    this.table = this.querySelector('.table');
    this.hint = this.querySelector('.hint');
    this.worlds = [...this.querySelectorAll('.world')];
    this.squares = new Map(
      [...this.querySelectorAll('.squares [data-square]')].map((button) => [button.dataset.square, button]),
    );
    this.squares.get(this.at).tabIndex = 0;
    this.addEventListener('click', (event) => this.onClick(event));
    this.addEventListener('keydown', (event) => this.onKey(event));
    this.showProgress();
    leanToPointer(this);
    new IntersectionObserver(([entry]) => entry.isIntersecting || this.closeCard(), { threshold: 0.12 }).observe(this);
  }

  onClick(event) {
    if (event.target.closest('.close')) return this.closeCard(true);
    const world = event.target.closest('.world');
    if (world) this.greet(world, event.target.closest('.standee'));
    const square = event.target.closest('[data-square]')?.dataset.square;
    if (square) this.go(square, event.detail === 0);
  }

  onKey(event) {
    if (event.key === 'Escape') return this.closeCard(true);
    const button = event.target.closest('.squares button');
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!button || !step) return;
    event.preventDefault();
    const [x, y] = toPoint(button.dataset.square);
    const next = this.squares.get(squareAt(x + step[0], y + step[1]));
    if (!next) return;
    button.tabIndex = -1;
    next.tabIndex = 0;
    next.focus({ preventScroll: true });
  }

  /** Whoever a visitor pokes hops at once. The others in this world follow. The knight needs a moment to arrive. */
  greet(world, poked) {
    if (still.matches) return;
    const all = [...world.querySelectorAll('.standee')];
    const first = Math.max(0, all.indexOf(poked));
    all.forEach((figure, index) => {
      const height = figure === poked ? 14 : 6;
      figure
        .querySelector('img')
        .animate(
          [
            { transform: 'none' },
            { transform: 'scale(1.07, .9)', offset: 0.18, easing: 'cubic-bezier(.1,.7,.4,1)' },
            { transform: `translateY(-${height}%) scale(.96, 1.05)`, offset: 0.5, easing: 'cubic-bezier(.6,0,.9,.5)' },
            { transform: 'scale(1.05, .93)', offset: 0.82 },
            { transform: 'none' },
          ],
          { duration: 520, delay: Math.abs(index - first) * 45 },
        );
    });
  }

  /** The world that stands on a square. The knight stops in front of it. */
  worldOn(square) {
    const [x, y] = toPoint(square);
    return this.worlds.find((world) => {
      const [left, front] = toPoint(world.dataset.square);
      const depth = Number(world.dataset.ranks);
      return Math.abs(x - left) <= (depth > 1 ? 1 : 0) && y <= front && y > front - depth;
    });
  }

  async go(target, focusCard = false) {
    const world = this.worldOn(target);
    const goal = world?.dataset.square ?? target;
    const run = (this.run = Symbol('run'));
    this.closeCard();
    const path = knightPath(
      this.at,
      goal,
      (square) => square !== goal && square !== this.at && Boolean(this.worldOn(square)),
    );
    this.say(path.length - 1, this.at, goal);
    for (let i = 1; i < path.length; i++) {
      await this.hop(path[i - 1], path[i], i === path.length - 1);
      if (this.run !== run) return;
    }
    if (world) this.openCard(world.dataset.game, focusCard);
  }

  say(count, from, to) {
    const text = count === 0 ? this.text.already : count === 1 ? this.text.one : this.text.other;
    this.hint.textContent = text.replace('{from}', from).replace('{to}', to).replace('{count}', count);
    const bubble = this.querySelector('.say');
    bubble.textContent = this.hint.textContent;
    if (!still.matches)
      bubble.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.06)' }, { transform: 'none' }], 320);
  }

  async hop(from, to, last) {
    this.at = to;
    const [x0] = toPoint(from);
    const [x, y] = toPoint(to);
    const { knight } = this;
    if (x !== x0) knight.classList.toggle('right', x > x0);
    knight.classList.toggle('far-right', x > 4);
    const start = getComputedStyle(knight).transform;
    knight.style.setProperty('--x', x + 0.5);
    knight.style.setProperty('--y', y + 0.5);
    if (still.matches) return;
    const time = { duration: HOP, easing: 'linear' };
    const jump = knight.querySelector('.turn').animate(
      [
        { transform: 'scale(1.16, .8)', easing: 'cubic-bezier(.1,.6,.4,1)' },
        {
          transform: 'translateY(-62%) scale(.95, 1.07) rotate(3deg)',
          offset: 0.46,
          easing: 'cubic-bezier(.6,0,.9,.5)',
        },
        { transform: 'scale(1.18, .78)', offset: 0.88, easing: 'ease-out' },
        { transform: 'none' },
      ],
      time,
    );
    knight
      .querySelector('.spot')
      .animate([{ opacity: 1 }, { opacity: 0.3, transform: 'scale(.55)', offset: 0.46 }, { opacity: 1 }], time);
    knight.animate([{ transform: start }, { transform: getComputedStyle(knight).transform }], {
      duration: HOP * 0.88,
      easing: 'cubic-bezier(.35,0,.65,1)',
    });
    await wait(HOP * 0.86);
    this.ripple(x, y, last ? 3.2 : 1.5);
    await jump.finished.catch(() => {});
  }

  /** The squares around the landing flash like water when a stone falls into it. */
  ripple(x, y, radius) {
    for (const [name, button] of this.squares) {
      const [bx, by] = toPoint(name);
      const distance = Math.hypot(bx - x, by - y);
      if (distance > radius) continue;
      const strength = 1 - distance / (radius + 0.4);
      button.animate(
        [
          { filter: 'none' },
          { filter: `brightness(${1 + strength * 0.45}) saturate(${1 + strength * 0.5})`, offset: 0.3 },
          { filter: 'none' },
        ],
        { duration: 520, delay: distance * 75, easing: 'ease-out' },
      );
    }
  }

  openCard(game, focus) {
    const card = this.querySelector(`[data-card="${game}"]`);
    if (!card) return;
    card.hidden = false;
    card.classList.add('open');
    if (focus) card.focus({ preventScroll: true });
  }

  closeCard(returnFocus = false) {
    const card = this.querySelector('.card:not([hidden])');
    if (!card) return;
    card.hidden = true;
    card.classList.remove('open');
    if (returnFocus) this.squares.get(this.at)?.focus({ preventScroll: true });
  }

  showProgress() {
    for (const [game, { done, total }] of Object.entries(readProgress())) {
      const line = this.querySelector(`[data-progress="${CSS.escape(game)}"]`);
      if (!line || !done || !total) continue;
      line.hidden = false;
      line.querySelector('progress').value = done / total;
      line.querySelector('span').textContent = `${done} / ${total}`;
      const play = this.querySelector(`[data-play="${CSS.escape(game)}"]`);
      play.textContent = play.dataset.continue;
    }
  }
}
customElements.define('chess-table', ChessTable);
