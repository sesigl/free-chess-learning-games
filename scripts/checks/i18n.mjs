/**
 * Checks that every language file of a game has the same keys, placeholders, inline tags and chess moves
 * as the reference language. Usage:
 *
 *   node scripts/checks/i18n.mjs                              all games, all languages
 *   node scripts/checks/i18n.mjs path/to/ref.json other.json  one pair (the folder name is the language)
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { LANGUAGES } from '../../src/kit/languages.js';
import { filesBelow, gameIds, languages, root } from '../lib/project.mjs';

const read = (file) => JSON.parse(readFileSync(path.resolve(root, file), 'utf8'));

/** Words that only exist in one language. They show text that somebody forgot to translate. */
const LEFTOVERS = {
  en: /[äöüßÄÖÜ]|(?<!\p{L})(und|oder|nicht|der|dein|deine|ist|ein|eine|auf|mit|zug|bauer|läufer|springer|turm|dame)(?!\p{L})/iu,
  de: /(?<!\p{L})(the|and|your|with|knight|bishop|rook|queen|pawn|move)(?!\p{L})/iu,
};
/** Names and quotes that may contain such words. */
const ALLOWED = [/Grünfeld/g, /\{\w+\}/g];

const canonicalLetters = Object.fromEntries(
  languages.map((code) => [
    code,
    Object.fromEntries(Object.entries(LANGUAGES[code].pieces).map(([canonical, local]) => [local, canonical])),
  ]),
);

/** Chess moves and squares in a text, written with the English letters. */
export function movesIn(text, lang) {
  const letters = Object.keys(canonicalLetters[lang]).join('');
  const pattern = new RegExp(
    `(?<![\\p{L}\\d])(?:[0O]-[0O]-[0O]|[0O]-[0O]|(?:[${letters}][a-h1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8]|[a-h][1-8])(?:=[${letters}])?)(?![\\p{L}\\d])`,
    'gu',
  );
  return [...text.matchAll(pattern)].map(([move]) =>
    move.replace(/0/g, 'O').replace(/[A-NP-Z]/g, (letter) => canonicalLetters[lang][letter] ?? letter),
  );
}

const sorted = (list) => [...new Set(list)].sort().join(' ');
const tags = (text) => (text.match(/<\/?[a-z]+/g) ?? []).sort().join(' ');
const placeholders = (text) => sorted(text.match(/\{\w+\}/g) ?? []);

/** Compares two values recursively and collects problems. */
export function compare(reference, value, { from, to, moves = true }, where = '', problems = []) {
  const report = (message) => problems.push(`${where || '(root)'}: ${message}`);
  if (typeof reference === 'string') {
    if (typeof value !== 'string') {
      report('text is missing');
      return problems;
    }
    if (!value.trim() && reference.trim()) report('text is empty');
    if (placeholders(reference) !== placeholders(value))
      report(`placeholders differ: "${placeholders(reference)}" and "${placeholders(value)}"`);
    if (tags(reference) !== tags(value)) report(`tags differ: "${tags(reference)}" and "${tags(value)}"`);
    if (moves) {
      const a = movesIn(reference, from);
      const b = movesIn(value, to);
      if (sorted(a) !== sorted(b)) report(`moves differ: [${sorted(a)}] and [${sorted(b)}] in "${value}"`);
      const startsWithMove = (text, list, lang) => list[0] && movesIn(text.split(/[\s.,:!]/)[0], lang).length > 0;
      if (startsWithMove(reference, a, from) && where.endsWith('.why') && !startsWithMove(value, b, to))
        report('the text must start with the move, because the coach checks this');
    }
    const cleaned = ALLOWED.reduce((text, pattern) => text.replace(pattern, ''), value);
    const leftover = LEFTOVERS[to]?.exec(cleaned);
    if (leftover) report(`"${leftover[0]}" looks untranslated in "${value}"`);
    return problems;
  }
  if (Array.isArray(reference)) {
    if (!Array.isArray(value) || value.length !== reference.length) {
      report('list length differs');
      return problems;
    }
  } else if (typeof value !== 'object' || value === null) {
    report('object is missing');
    return problems;
  }
  for (const key of Object.keys(reference)) {
    if (!(key in value)) problems.push(`${where ? `${where}.` : ''}${key}: missing`);
    else compare(reference[key], value[key], { from, to, moves }, where ? `${where}.${key}` : key, problems);
  }
  for (const key of Object.keys(value))
    if (!(key in reference)) problems.push(`${where ? `${where}.` : ''}${key}: unknown key`);
  return problems;
}

/** The language is the name of the file (`site/de.json`) or of its folder (`locales/de/ui.json`). */
const languageOf = (file) => {
  const name = path.basename(file, '.json');
  return languages.includes(name) ? name : path.basename(path.dirname(file));
};

function comparePair(referenceFile, file) {
  const [from, to] = [referenceFile, file].map(languageOf);
  return compare(read(referenceFile), read(file), { from, to });
}

/** All pairs of files: texts of the website, texts of the game pages and texts inside the games. */
function pairs() {
  const [reference, ...others] = languages;
  const list = [];
  for (const lang of others) {
    list.push([`src/locales/${reference}.json`, `src/locales/${lang}.json`]);
    for (const id of gameIds) {
      list.push([`games/${id}/site/${reference}.json`, `games/${id}/site/${lang}.json`]);
      const names = new Set(
        languages.flatMap((code) => filesBelow(`games/${id}/locales/${code}`).map((file) => path.basename(file))),
      );
      for (const name of names)
        list.push([`games/${id}/locales/${reference}/${name}`, `games/${id}/locales/${lang}/${name}`]);
    }
  }
  return list;
}

function checkAll() {
  const problems = [];
  const list = pairs();
  for (const [reference, file] of list) {
    const missing = [reference, file].find((name) => !existsSync(path.join(root, name)));
    if (missing) problems.push(`${missing}: file is missing`);
    else for (const problem of comparePair(reference, file)) problems.push(`${file} ${problem}`);
  }
  return { problems, files: list.length };
}

if (import.meta.filename === process.argv[1]) {
  const [reference, file] = process.argv.slice(2);
  const { problems, files } = reference ? { problems: comparePair(reference, file), files: 1 } : checkAll();
  for (const problem of problems) console.error(`✗ ${problem}`);
  console.log(problems.length ? `i18n: ${problems.length} problem(s)` : `i18n: ${files} file pair(s) match`);
  process.exitCode = problems.length ? 1 : 0;
}
