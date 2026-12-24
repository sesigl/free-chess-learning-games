/** Budgets for the finished website. They keep the pages fast and the hosting free. Sizes are gzip sizes. */
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { parse } from 'node-html-parser';
import { filesBelow, root } from '../lib/project.mjs';

const KB = 1000;
const BUDGET = {
  html: 60 * KB,
  /** Style sheets of one page. */
  css: 30 * KB,
  /** Scripts that a page loads at the start, without the code of a game. */
  js: 25 * KB,
  /** Cloudflare Pages limits. */
  file: 25_000 * KB,
  files: 20_000,
};
const problems = [];
const sizes = new Map();
const zipped = (file) => {
  if (!sizes.has(file)) sizes.set(file, gzipSync(readFileSync(path.join(root, 'dist', file))).length);
  return sizes.get(file);
};
const kb = (bytes) => `${(bytes / KB).toFixed(1)} kB`;

/** All scripts that a page loads at once: its own files and their static imports. */
function scripts(start) {
  const seen = new Set();
  const queue = [...start];
  for (const file of queue) {
    if (seen.has(file)) continue;
    seen.add(file);
    const code = readFileSync(path.join(root, 'dist', file), 'utf8');
    for (const [, name] of code.matchAll(
      /(?:^|[;\s])(?:import|export)\s*(?:[^'"()]*?from\s*)?["']\.\/([^"']+\.js)["']/g,
    ))
      queue.push(`/_astro/${name}`);
  }
  return [...seen];
}

let largest = { page: '', total: 0 };
for (const file of filesBelow('dist', (name) => name.endsWith('.html'))) {
  const address = `/${path.relative('dist', file)}`;
  const page = parse(readFileSync(path.join(root, file), 'utf8'));
  const sheets = page.querySelectorAll('link[rel=stylesheet]').map((link) => link.getAttribute('href'));
  const used = scripts(page.querySelectorAll('script[src]').map((script) => script.getAttribute('src')));
  const sum = (list) => list.reduce((total, name) => total + zipped(name), 0);
  const actual = { html: zipped(address), css: sum(sheets), js: sum(used) };
  for (const kind of ['html', 'css', 'js'])
    if (actual[kind] > BUDGET[kind])
      problems.push(`${address}: ${kind} is ${kb(actual[kind])}, budget ${kb(BUDGET[kind])}`);
  const total = actual.html + actual.css + actual.js;
  if (total > largest.total) largest = { page: address, total };
}
const files = filesBelow('dist');
for (const file of files)
  if (statSync(path.join(root, file)).size > BUDGET.file) problems.push(`${file} is larger than ${kb(BUDGET.file)}`);
if (files.length > BUDGET.files) problems.push(`${files.length} files, the host allows ${BUDGET.files}`);

for (const problem of problems) console.error(`✗ ${problem}`);
console.log(
  problems.length
    ? `size: ${problems.length} problem(s)`
    : `size: ${files.length} files, largest page ${largest.page} with ${kb(largest.total)} of HTML, CSS and JS`,
);
process.exitCode = problems.length ? 1 : 0;
