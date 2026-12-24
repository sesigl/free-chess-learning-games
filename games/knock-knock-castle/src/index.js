import pieces from '../../../src/kit/assets/pieces.svg?raw';

/** Entry point of the game. See `docs/game-contract.md`. */
export async function mount(root) {
  root.innerHTML = `${pieces}<main id="welt"><div id="ort"></div><div id="hinten" aria-hidden="true"></div><div id="buehne"></div><div id="effekt" aria-hidden="true"></div></main>`;
  await import('./main.js');
}
