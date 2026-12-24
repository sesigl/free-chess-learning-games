/** PostToolUse: formats and checks the file that was just edited. Problems go back to Claude at once. */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { editedFile, input, report, root } from './lib.mjs';

const file = editedFile(await input());
if (!file || !existsSync(path.join(root, file)) || !existsSync(path.join(root, 'node_modules/.bin/biome')))
  process.exit(0);

const run = (program, ...args) =>
  spawnSync(program, args, { cwd: root, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
const problems = [];
const collect = (result) => result.status && problems.push(`${result.stdout}${result.stderr}`.trim().slice(0, 4000));

if (/\.(js|mjs|ts|astro|json|css)$/.test(file))
  collect(run('node_modules/.bin/biome', 'check', '--write', '--no-errors-on-unmatched', '--reporter=github', file));
if (/(locales|site)\/.*\.json$/.test(file)) collect(run('node', 'scripts/checks/i18n.mjs'));
if (/\.md$/.test(file)) collect(run('node', 'scripts/checks/project.mjs'));

if (problems.length)
  report(
    `${file}:\n${problems.join('\n')}\nIf you are about to change the other files that belong to this, continue. Otherwise fix it now.`,
  );
