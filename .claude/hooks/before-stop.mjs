/** Stop: Claude may finish only when the quick checks pass. It gets one chance to repair, then the user sees the problem. */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { input, report, root } from './lib.mjs';

const { stop_hook_active: again } = await input();
const changed = spawnSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).stdout.trim();
if (again || !changed || !existsSync(path.join(root, 'node_modules'))) process.exit(0);

const result = spawnSync('node', ['scripts/check.mjs', 'quick'], { cwd: root, encoding: 'utf8' });
if (result.status !== 0)
  report(`The quick checks failed. Repair this before you finish:\n${result.stdout.slice(-6000)}`);
