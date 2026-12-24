/**
 * Starts a game on its play page. It first loads the texts of the language, then the code of the game,
 * so `tr()` already works while the modules of the game are evaluated.
 */
import { setHost } from './host.js';
import { setMessages } from './i18n.js';

const messageFiles = import.meta.glob('/games/*/locales/*/*.json', { import: 'default' });
const entries = import.meta.glob('/games/*/src/index.js');

export async function startGame(root) {
  const { game, lang, context } = root.dataset;
  const prefix = `/games/${game}/locales/${lang}/`;
  const names = Object.keys(messageFiles).filter((path) => path.startsWith(prefix));
  const code = entries[`/games/${game}/src/index.js`];
  const [contents] = await Promise.all([Promise.all(names.map((path) => messageFiles[path]()))]);
  setMessages(
    lang,
    Object.fromEntries(names.map((path, i) => [path.slice(prefix.length, -'.json'.length), contents[i]])),
  );
  setHost({ lang, ...JSON.parse(context) });
  const { mount } = await code();
  await mount(root);
  root.dataset.ready = 'true';
}

const root = document.querySelector('[data-game]');
if (root) {
  startGame(root).catch((error) => {
    console.error(error);
    root.dataset.failed = 'true';
  });
}
