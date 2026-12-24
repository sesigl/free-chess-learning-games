/**
 * Tests the live website from outside: pages, headers, sitemap and that it serves the present build.
 *
 *   npm run smoke [-- https://other-address.example]
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import settings from '../site.config.js';
import { root } from './lib/project.mjs';

// Behind a proxy, Node.js reads this variable only at the start.
if (process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY) {
  const again = spawnSync(process.execPath, process.argv.slice(1), {
    stdio: 'inherit',
    env: { ...process.env, NODE_USE_ENV_PROXY: '1' },
  });
  process.exit(again.status ?? 1);
}

const site = (process.argv[2] ?? settings.url).replace(/\/$/, '');
const problems = [];
const expect = (condition, message) => condition || problems.push(message);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const get = (address) => fetch(site + address, { redirect: 'manual', signal: AbortSignal.timeout(20_000) });

/** A new deployment needs a moment until all Cloudflare locations serve it. */
async function waitForBuild() {
  const file = path.join(root, 'dist/index.html');
  const wanted = existsSync(file) ? readFileSync(file, 'utf8') : null;
  for (let attempt = 0; attempt < 24; attempt++) {
    const answer = await get('/').catch(() => null);
    if (answer?.ok && (!wanted || (await answer.text()) === wanted)) return true;
    await wait(5000);
  }
  return false;
}
expect(await waitForBuild(), 'The start page does not show the present build (waited 2 minutes)');

const sitemap = await (await get('/sitemap.xml')).text();
const addresses = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
expect(addresses.length > 0, 'sitemap.xml is empty');
const pages = await Promise.all(addresses.map(async (address) => [address, await get(address)]));
for (const [address, answer] of pages) expect(answer.status === 200, `${address} answers ${answer.status}`);

const start = await get('/');
const html = await start.text();
expect(
  start.headers.get('content-security-policy')?.includes("default-src 'self'"),
  'The Content-Security-Policy header is missing',
);
expect(start.headers.get('x-content-type-options') === 'nosniff', 'The nosniff header is missing');
expect(!start.headers.get('x-robots-tag')?.includes('noindex'), 'Search engines are not allowed to index the website');
const asset = html.match(/\/_astro\/[^"' ]+\.css/)?.[0];
expect(
  asset && (await get(asset)).headers.get('cache-control')?.includes('immutable'),
  'Files in /_astro/ are not cached',
);
expect((await get('/this-page-does-not-exist/')).status === 404, 'Unknown addresses do not answer 404');
expect((await (await get('/robots.txt')).text()).includes('/sitemap.xml'), 'robots.txt has no link to the sitemap');
const picture = html.match(/og:image" content="([^"]+)"/)?.[1];
expect(picture && (await get(new URL(picture).pathname)).ok, 'The preview picture for social networks is missing');

for (const problem of problems) console.error(`✗ ${problem}`);
console.log(problems.length ? `${site}: ${problems.length} problem(s)` : `✓ ${site} works (${addresses.length} pages)`);
process.exitCode = problems.length ? 1 : 0;
