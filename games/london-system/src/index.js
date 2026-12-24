import { shell } from './shell.js';

/** Entry point of the game. See `docs/game-contract.md`. */
export async function mount(root) {
  root.innerHTML = shell();
  await import('./main.js');
}
