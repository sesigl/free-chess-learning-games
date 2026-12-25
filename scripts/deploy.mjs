/**
 * Publishes the website to Cloudflare Pages.
 *
 *   npm run deploy                 checks, builds, publishes and tests the live website
 *   npm run deploy -- --tested     skips the checks. Only for CI, after the checks passed in the same run
 *
 * Needs CLOUDFLARE_API_TOKEN (permission "Cloudflare Pages: Edit") and CLOUDFLARE_ACCOUNT_ID.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import settings from '../site.config.js';
import { announce, changedPages } from './lib/index-now.mjs';
import { root } from './lib/project.mjs';
import { useProxy } from './lib/proxy.mjs';

useProxy();

const env = { ...process.env };
// Some environments store the token under the name CLOUDFLARE_API_KEY. Wrangler reads that name as another kind of key.
env.CLOUDFLARE_API_TOKEN ??= env.CLOUDFLARE_API_KEY;
delete env.CLOUDFLARE_API_KEY;
env.WRANGLER_SEND_METRICS = 'false';
env.CI = 'true';
env.WRANGLER_HIDE_BANNER = 'true';

const project = settings.cloudflareProject;
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
function run(program, args, { quiet = false } = {}) {
  const result = spawnSync(program, args, { cwd: root, env, encoding: 'utf8', stdio: quiet ? 'pipe' : 'inherit' });
  return { ok: result.status === 0, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}
function stop(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

if (!env.CLOUDFLARE_API_TOKEN || !env.CLOUDFLARE_ACCOUNT_ID)
  stop('CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID is missing. See docs/deployment.md');
if (git('status', '--porcelain')) stop('There are changes that are not committed. The website must match a commit.');

const tested = process.argv.includes('--tested');
if (!tested && !run('npm', ['run', '--silent', 'check']).ok) stop('Not deployed: the checks failed.');

const list = run('npx', ['wrangler', 'pages', 'project', 'list', '--json'], { quiet: true });
if (!list.ok) stop(`Cloudflare refused the request:\n${list.output}`);
if (!list.output.includes(`"${project}"`)) {
  console.log(`Creating the Cloudflare Pages project "${project}"`);
  // When an agent runs it, Wrangler creates a Worker instead. --force keeps Pages. The reason is in docs/architecture.md.
  const created = run('npx', [
    'wrangler',
    'pages',
    'project',
    'create',
    project,
    '--production-branch',
    'main',
    '--force',
  ]);
  if (!created.ok) stop('The project was not created.');
}
const commit = git('rev-parse', 'HEAD');
const message = git('log', '-1', '--format=%s');
const upload = [
  'wrangler',
  'pages',
  'deploy',
  'dist',
  '--project-name',
  project,
  '--branch',
  'main',
  '--commit-hash',
  commit,
  '--commit-message',
  message,
];
const changed = await changedPages();
if (!run('npx', upload).ok) stop('The upload failed.');
if (!run('node', ['scripts/smoke.mjs']).ok)
  stop('The website is online, but the smoke test failed. Fix it or roll back (docs/deployment.md).');
console.log(await announce(changed));
