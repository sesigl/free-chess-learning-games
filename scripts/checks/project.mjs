/** Checks files around the code: licenses, instructions for agents, scripts that the documentation mentions. */
import { existsSync, globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { filesBelow, gameIds, readJson, root } from '../lib/project.mjs';

const problems = [];
const read = (file) => readFileSync(path.join(root, file), 'utf8');

const { dependencies, scripts } = readJson('package.json');
const notices = read('THIRD_PARTY_NOTICES.md');
for (const name of [...Object.keys(dependencies), 'stockfish'])
  if (!notices.includes(name)) problems.push(`THIRD_PARTY_NOTICES.md does not mention "${name}"`);

const documents = [
  'README.md',
  'CLAUDE.md',
  ...filesBelow('docs', (file) => file.endsWith('.md')),
  ...filesBelow('.claude', (file) => file.endsWith('.md')),
  ...gameIds.map((id) => `games/${id}/GAME.md`).filter((file) => existsSync(path.join(root, file))),
];
for (const file of documents) {
  const text = read(file);
  for (const [, name] of text.matchAll(/npm run ([a-z][a-z:]*)/g))
    if (!scripts[name]) problems.push(`${file}: "npm run ${name}" does not exist`);
  // Paths in backticks must exist: in the project, or in a game (GAME.md: in this game). Paths with a placeholder are examples.
  const bases = file.endsWith('/GAME.md') ? [path.dirname(file), '.'] : ['.', ...gameIds.map((id) => `games/${id}`)];
  for (const [, name] of text.matchAll(
    /`((?:src|scripts|docs|games|tests|tools|locales|speech|site|public|\.claude|\.github|\.githooks)\/[^`\s]*)`/g,
  )) {
    if (/[<>*[\]{}…]/.test(name)) continue;
    if (!bases.some((base) => existsSync(path.join(root, base, name))))
      problems.push(`${file}: \`${name}\` does not exist`);
  }
  for (const [, link] of text.matchAll(/\]\((?!https?:|#|mailto:)([^)\s]+)\)/g))
    if (!existsSync(path.join(root, path.dirname(file), link.split('#')[0])))
      problems.push(`${file}: link to ${link} is broken`);
}
// Instructions for agents: a rule with a wrong pattern never loads, and nobody notices.
for (const file of documents.filter((name) => name.startsWith('.claude/'))) {
  const head = read(file).match(/^---\n(\w[\s\S]*?)\n---\n/)?.[1];
  if (!head) {
    problems.push(`${file}: the file must start with "---", then the settings without an empty line before them`);
    continue;
  }
  if (!file.startsWith('.claude/rules/')) {
    for (const field of ['name', 'description'])
      if (!new RegExp(`^${field}: \\S`, 'm').test(head)) problems.push(`${file}: "${field}" is missing`);
    continue;
  }
  const patterns = [...head.matchAll(/^\s*- "(.+)"$/gm)].map(([, pattern]) => pattern);
  if (!patterns.length) problems.push(`${file}: "paths" has no pattern`);
  for (const pattern of patterns)
    if (!globSync(pattern, { cwd: root, exclude: (name) => /node_modules|dist|\.cache/.test(String(name)) }).length)
      problems.push(`${file}: the pattern "${pattern}" fits no file`);
}
if (read('CLAUDE.md').split('\n').length > 120)
  problems.push('CLAUDE.md is longer than 120 lines. Move details to .claude/rules/ or docs/');

for (const problem of problems) console.error(`✗ ${problem}`);
console.log(
  problems.length ? `project: ${problems.length} problem(s)` : `project: ${documents.length} document(s) checked`,
);
process.exitCode = problems.length ? 1 : 0;
