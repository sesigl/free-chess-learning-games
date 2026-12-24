import piecesUrl from '../../../src/kit/assets/pieces.svg?url';
import { getHost } from '../../../src/kit/host.js';
import { tr } from '../../../src/kit/i18n.js';
import { knightMoves, squareAt } from '../../../src/kit/knight.js';
import { reportProgress } from '../../../src/kit/progress.js';
import { LEVELS } from './levels.js';

const piece = (name) => `<svg viewBox="0 0 45 45" aria-hidden="true"><use href="${piecesUrl}#${name}"/></svg>`;

/** Entry point of the game. See `docs/game-contract.md`. */
export function mount(root) {
  const host = getHost();
  root.innerHTML = `
    <header><a href="${host.home}">${tr('all_games')}</a><p></p></header>
    <main><h1></h1><div class="board"></div><p class="message" role="status"></p><button type="button" hidden>${tr('next')}</button></main>`;
  const [board, message, next, title, count] = ['.board', '.message', 'button', 'h1', 'header p'].map((selector) =>
    root.querySelector(selector),
  );
  let level = 0;
  let knight;
  let pawns;

  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const square = document.createElement('button');
      square.type = 'button';
      square.dataset.square = squareAt(x, y);
      square.className = (x + y) % 2 ? 'dark' : 'light';
      board.append(square);
    }

  function draw() {
    for (const square of board.children) {
      const name = square.dataset.square;
      const content = name === knight ? 'knight' : pawns.has(name) ? 'pawn' : '';
      square.innerHTML = content === 'knight' ? piece('pwN') : content === 'pawn' ? piece('pbP') : '';
      square.classList.toggle('reachable', knightMoves(knight).includes(name));
      square.setAttribute('aria-label', content ? `${name}, ${tr(`piece.${content}`)}` : name);
    }
    count.textContent = tr('level', level + 1, LEVELS.length);
  }

  function start() {
    knight = LEVELS[level].start;
    pawns = new Set(LEVELS[level].pawns);
    title.textContent = tr('task', pawns.size);
    message.textContent = tr('hint');
    next.hidden = true;
    draw();
  }

  board.addEventListener('click', (event) => {
    const name = event.target.closest('[data-square]')?.dataset.square;
    if (!name || name === knight || !next.hidden) return;
    if (!knightMoves(knight).includes(name)) {
      message.textContent = tr('wrong');
      return;
    }
    knight = name;
    message.textContent = pawns.delete(name) ? tr('caught', pawns.size) : tr('hint');
    draw();
    if (pawns.size) return;
    reportProgress('__ID__', level + 1, LEVELS.length);
    message.textContent = level + 1 < LEVELS.length ? tr('solved') : tr('finished');
    next.hidden = false;
    next.focus();
  });
  next.addEventListener('click', () => {
    level = (level + 1) % LEVELS.length;
    start();
  });
  start();
}
