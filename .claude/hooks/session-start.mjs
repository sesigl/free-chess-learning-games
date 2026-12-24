/** SessionStart: installs the packages in a fresh copy of the repository. The output becomes context for Claude. */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { root } from './lib.mjs';

if (!existsSync(path.join(root, 'node_modules/astro'))) {
  const result = spawnSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: root, encoding: 'utf8' });
  console.log(
    result.status === 0
      ? 'The hook installed the npm packages.'
      : `npm ci failed. Fix this first:\n${result.stderr.slice(-1500)}`,
  );
}
spawnSync('git', ['config', 'core.hooksPath', '.githooks'], { cwd: root });
