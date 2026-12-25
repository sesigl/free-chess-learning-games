/**
 * Runs all deterministic checks. Prints one line for each check and details only for problems.
 *
 *   npm run check:quick    code style, texts, games (a few seconds, no build)
 *   npm run check          quick checks, types, unit tests, build, checks of the finished pages
 */
import { spawn } from 'node:child_process';
import { root } from './lib/project.mjs';

const QUICK = [
  { name: 'Code style', command: ['npx', 'biome', 'check', '--reporter=github', '.'] },
  { name: 'Texts in all languages', command: ['node', 'scripts/checks/i18n.mjs'] },
  { name: 'Games follow the contract', command: ['node', 'scripts/checks/games.mjs'] },
  { name: 'Project files', command: ['node', 'scripts/checks/project.mjs'] },
];
const FULL = [
  { name: 'Types', command: ['npx', 'astro', 'check', '--minimumFailingSeverity', 'warning'] },
  { name: 'Unit tests', command: ['npx', 'vitest', 'run', '--reporter=dot'] },
];
const BUILD = [{ name: 'Build', command: ['npx', 'astro', 'build'] }];
const PAGES = [
  { name: 'Finished pages: head, links, privacy', command: ['node', 'scripts/checks/pages.mjs'] },
  { name: 'Finished pages: size', command: ['node', 'scripts/checks/size.mjs'] },
];

const run = ({ name, command: [program, ...args] }) =>
  new Promise((resolve) => {
    const start = Date.now();
    let output = '';
    const child = spawn(program, args, { cwd: root, env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' } });
    child.stdout.on('data', (data) => {
      output += data;
    });
    child.stderr.on('data', (data) => {
      output += data;
    });
    child.on('close', (code) => {
      const seconds = ((Date.now() - start) / 1000).toFixed(1);
      console.log(`${code === 0 ? '✓' : '✗'} ${name} (${seconds} s)`);
      if (code !== 0) console.log(output.trim().split('\n').slice(-60).join('\n'));
      resolve(code === 0);
    });
  });

/** Checks of one stage run at the same time. A stage starts only when the stage before it is clean. */
async function stages(...list) {
  for (const checks of list) {
    const results = await Promise.all(checks.map(run));
    if (results.includes(false)) return false;
  }
  return true;
}

const quick = process.argv[2] === 'quick';
const clean = quick ? await stages(QUICK) : await stages(QUICK, FULL, BUILD, PAGES);
console.log(
  clean ? 'All checks passed.' : 'Some checks failed. Fix the problems above. Do not weaken a check to make it pass.',
);
process.exitCode = clean ? 0 : 1;
