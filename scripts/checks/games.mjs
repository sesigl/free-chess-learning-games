/** Checks that every folder in `games/` follows `docs/game-contract.md`. */
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { filesBelow, gameIds, languages, readJson, root } from '../lib/project.mjs';

const problems = [];
const read = (file) => readFileSync(path.join(root, file), 'utf8');

/** Every `tr('key')` must exist, and every key must be in use. */
function checkKeys(base, sources) {
  const code = sources.map(read).join('\n');
  const keys = Object.keys(readJson(`${base}/locales/${languages[0]}/ui.json`));
  for (const [, key] of code.matchAll(/\btr\(\s*'([^']+)'/g)) {
    if (!keys.includes(key)) problems.push(`${base}: tr('${key}') has no text in ui.json`);
  }
  // Keys that the code builds, for example tr(`piece.${form}.${letter}`)
  const built = [...code.matchAll(/`([a-z][\w.]*\.)\$\{/g)].map(([, start]) => start);
  for (const key of keys) {
    if (built.some((start) => key.startsWith(start))) continue;
    if (!code.includes(`'${key}'`) && !code.includes(`\`${key}\``))
      problems.push(`${base}/locales: "${key}" in ui.json is never used`);
  }
}

/** The recordings must belong to the present texts. `sources.json` stores a hash for every recorded line. */
async function checkVoices(base) {
  const tool = `${base}/tools/voices.mjs`;
  if (!existsSync(path.join(root, tool))) return;
  const { spokenLines } = await import(path.join(root, tool));
  for (const lang of languages) {
    const folder = `${base}/assets/voices/${lang}`;
    if (!existsSync(path.join(root, folder, 'timing.json'))) {
      problems.push(`${folder}: no recordings`);
      continue;
    }
    const timing = readJson(`${folder}/timing.json`);
    const sources = readJson(`${folder}/sources.json`);
    for (const [door, lines] of Object.entries(await spokenLines(lang))) {
      const old = lines.filter((line) => sources[door]?.[line.id] !== line.hash || !timing[door]?.[line.id]);
      if (old.length)
        problems.push(
          `${folder}: door ${door} has ${old.length} new or changed line(s), first "${old[0].id}". Run: node ${tool} ${lang} ${door}`,
        );
      if (!existsSync(path.join(root, folder, `${door}.mp3`))) problems.push(`${folder}/${door}.mp3 is missing`);
    }
  }
}

for (const id of gameIds) {
  const base = `games/${id}`;
  const needed = [
    'GAME.md',
    'src/index.js',
    'src/style.css',
    'site/Scene.astro',
    'site/Hero.astro',
    'site/Teaser.astro',
  ];
  for (const lang of languages) needed.push(`site/${lang}.json`, `site/og-${lang}.jpg`, `locales/${lang}/ui.json`);
  for (const file of needed) if (!existsSync(path.join(root, base, file))) problems.push(`${base}/${file} is missing`);
  if (!filesBelow(`${base}/tests`).some((file) => /\.test\.(js|ts)$/.test(file)))
    problems.push(`${base}/tests has no unit test`);
  if (readJson(`${base}/game.json`).id !== id) problems.push(`${base}/game.json: "id" must be "${id}"`);
  if (problems.some((problem) => problem.includes('ui.json is missing'))) continue;
  for (const lang of languages) {
    for (const { film, title } of readJson(`${base}/site/${lang}.json`).highlights) {
      if (!film) {
        if (readJson(`${base}/game.json`).status === 'live')
          problems.push(`${base}/site/${lang}.json: the highlight "${title}" needs a film (docs/design.md)`);
        continue;
      }
      for (const file of [`${film}-${lang}.mp4`, `${film}-${lang}.webp`])
        if (!existsSync(path.join(root, base, 'site/clips', file)))
          problems.push(`${base}/site/clips/${file} is missing. Run: npm run build && npm run clips -- ${id} ${film}`);
    }
  }

  const sources = filesBelow(`${base}/src`, (file) => file.endsWith('.js'));
  if (!/export (async )?function mount\(/.test(read(`${base}/src/index.js`)))
    problems.push(`${base}/src/index.js must export mount(root)`);
  checkKeys(base, sources);
  for (const file of filesBelow(`${base}/src`, (name) => /\.(js|css)$/.test(name))) {
    const code = read(file);
    // Normal links may lead to other websites.
    const address = code.match(/(?<!href=")https?:\/\/(?!www\.w3\.org)[^\s"'`)]+/);
    if (address)
      problems.push(`${file}: address of another server (${address[0]}). Games may only load files from this website`);
    if (/document\.cookie/.test(code)) problems.push(`${file}: cookies are not allowed. Use localStorage`);
  }
  for (const file of filesBelow(`${base}/assets`, (name) => /\.(webp|png|jpg|avif)$/.test(name))) {
    const size = statSync(path.join(root, file)).size;
    if (size > 400_000) problems.push(`${file}: ${Math.round(size / 1000)} kB. Pictures may have at most 400 kB`);
    if (/\.png$/.test(file)) problems.push(`${file}: use WebP or AVIF`);
  }
  await checkVoices(base);
}

for (const problem of problems) console.error(`✗ ${problem}`);
console.log(
  problems.length ? `games: ${problems.length} problem(s)` : `games: ${gameIds.length} game(s) follow the contract`,
);
process.exitCode = problems.length ? 1 : 0;
