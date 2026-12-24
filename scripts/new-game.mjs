/**
 * Creates a new game that already works: the knight collects pawns. Then replace it step by step.
 *
 *   npm run new:game -- rook-race "en=Rook Race" "de=Turmrennen"
 *
 * The first word is the id (folder name). Give one name for each language in `src/kit/languages.js`.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { filesBelow, gameIds, languages, readJson, root } from './lib/project.mjs';

const TEMPLATE = 'scripts/templates/game';
const [id = '', ...rest] = process.argv.slice(2);
const names = Object.fromEntries(rest.map((entry) => entry.split(/=(.*)/s).slice(0, 2)));
const slugOf = (name) =>
  name
    .toLowerCase()
    .replace(/[äöüß]/g, (letter) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' })[letter])
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function stop(message) {
  console.error(
    `${message}\nExample: npm run new:game -- rook-race ${languages.map((lang) => `"${lang}=Rook Race"`).join(' ')}`,
  );
  process.exit(1);
}
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) stop('The id needs lower case letters, digits and single hyphens.');
if (existsSync(path.join(root, 'games', id))) stop(`games/${id} exists already.`);
for (const lang of languages) if (!slugOf(names[lang] ?? '')) stop(`The name for "${lang}" is missing.`);
for (const lang of languages)
  if (names[lang].length > 20) stop(`The name for "${lang}" is longer than 20 characters. Change "shortName" later.`);

const today = new Date().toISOString().slice(0, 10);
const order = Math.max(0, ...gameIds.map((game) => readJson(`games/${game}/game.json`).order)) + 10;
const fill = (text, lang) =>
  text
    .replaceAll('__ID__', id)
    .replaceAll('__NAME__', names[lang ?? languages[0]])
    .replaceAll('__TODAY__', today);
const save = async (file, text) => {
  const target = path.join(root, 'games', id, file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, text);
  console.log(`games/${id}/${file}`);
};

for (const file of filesBelow(TEMPLATE)) {
  const name = path.relative(TEMPLATE, file);
  if (/^(site|locales)\/.*\.json$/.test(name)) continue;
  await save(name, fill(await readFile(path.join(root, file), 'utf8')));
}
for (const lang of languages) {
  for (const [from, to] of [
    ['site', `site/${lang}.json`],
    ['locales', `locales/${lang}/ui.json`],
  ]) {
    // A language without a template starts with the texts of the default language. Translate them.
    const source = [`${TEMPLATE}/${from}/${lang}.json`, `${TEMPLATE}/${from}/${languages[0]}.json`].find((file) =>
      existsSync(path.join(root, file)),
    );
    await save(to, fill(await readFile(path.join(root, source), 'utf8'), lang));
  }
}
const facts = {
  id,
  status: 'draft',
  order,
  slug: Object.fromEntries(languages.map((lang) => [lang, slugOf(names[lang])])),
  ages: { from: 6 },
  level: 'beginner',
  minutes: 5,
  published: today,
  updated: today,
  teaches: ['how the knight moves'],
  theme: { ground: '#1d4d3c', ink: '#fdf6e0', accent: '#ffb02e', onAccent: '#1b1405' },
  displayFont: 'Bowlby One',
};
await save('game.json', `${JSON.stringify(facts, null, 2)}\n`);

execFileSync('npx', ['biome', 'check', '--write', `games/${id}`], { cwd: root, stdio: 'ignore' });

console.log(`
The game is a draft: it is visible in "npm run dev" and not on the website.
Next steps:
  1. npm run pictures -- og     draws the preview pictures for social networks
  2. npm run dev                shows the website with the new game
  3. Build the game. Read docs/game-contract.md and docs/design.md.
  4. Set "status": "live" in games/${id}/game.json and run: npm run verify`);
