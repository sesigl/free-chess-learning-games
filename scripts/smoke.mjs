/**
 * Tests the live website from outside: pages, headers, sitemap and that it serves the present build.
 *
 *   npm run smoke [-- https://other-address.example]
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import settings from '../site.config.js';
import { root } from './lib/project.mjs';

// Behind a proxy, Node.js reads this variable only at the start.
if (process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY) {
  const again = spawnSync(process.execPath, process.argv.slice(1), {
    stdio: 'inherit',
    env: { ...process.env, NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' },
  });
  process.exit(again.status ?? 1);
}

const site = (process.argv[2] ?? settings.url).replace(/\/$/, '');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const get = (address) => fetch(site + address, { redirect: 'manual', signal: AbortSignal.timeout(20_000) });
const local = path.join(root, 'dist/index.html');
const wanted = existsSync(local) ? readFileSync(local, 'utf8') : null;
/** Files of the present build that the website has not delivered yet. */
let missing = wanted ? readdirSync(path.join(root, 'dist/_astro')).map((name) => `/_astro/${name}`) : [];

/** Asks for all missing files, 24 at the same time. Keeps the ones that do not arrive. */
async function askForFiles() {
  const waiting = [...missing];
  const absent = [];
  const ask = async () => {
    for (let file = waiting.pop(); file; file = waiting.pop()) {
      const answer = await fetch(site + file, { method: 'HEAD', signal: AbortSignal.timeout(20_000) }).catch(
        () => null,
      );
      if (!answer?.ok || answer.headers.get('content-type')?.startsWith('text/html')) absent.push(file);
    }
  };
  await Promise.all(Array.from({ length: 24 }, ask));
  missing = absent;
}

async function test() {
  const problems = [];
  const expect = (condition, message) => condition || problems.push(message);

  const start = await get('/');
  const html = await start.text();
  expect(start.ok && (!wanted || html === wanted), 'The start page does not show the present build');
  expect(
    start.headers.get('content-security-policy')?.includes("default-src 'self'"),
    'The Content-Security-Policy header is missing',
  );
  expect(start.headers.get('x-content-type-options') === 'nosniff', 'The nosniff header is missing');
  expect(
    !start.headers.get('x-robots-tag')?.includes('noindex'),
    'Search engines are not allowed to index the website',
  );
  const asset = html.match(/\/_astro\/[^"' ]+\.css/)?.[0];
  expect(
    asset && (await get(asset)).headers.get('cache-control')?.includes('immutable'),
    'Files in /_astro/ are not cached',
  );
  const picture = html.match(/og:image" content="([^"]+)"/)?.[1];
  expect(picture && (await get(new URL(picture).pathname)).ok, 'The preview picture for social networks is missing');
  expect((await get('/this-page-does-not-exist/')).status === 404, 'Unknown addresses do not answer 404');
  expect((await (await get('/robots.txt')).text()).includes('/sitemap.xml'), 'robots.txt has no link to the sitemap');

  const sitemap = await (await get('/sitemap.xml')).text();
  const addresses = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
  expect(addresses.length > 0, 'sitemap.xml is empty');
  const pages = await Promise.all(addresses.map(async (address) => [address, (await get(address)).status]));
  for (const [address, status] of pages) expect(status === 200, `${address} answers ${status}`);
  await askForFiles();
  expect(missing.length === 0, `${missing.length} files of the present build are missing, for example ${missing[0]}`);
  return { problems, pages: pages.length };
}

/** A new deployment needs a moment until all Cloudflare locations serve it. Repeats the test for two minutes at most. */
let result;
const end = Date.now() + 120_000;
do {
  if (result) await wait(5000);
  result = await test().catch((error) => ({ problems: [`No connection: ${error.message}`] }));
} while (result.problems.length && Date.now() < end);

for (const problem of result.problems) console.error(`✗ ${problem}`);
console.log(
  result.problems.length ? `${site}: ${result.problems.length} problem(s)` : `✓ ${site} works (${result.pages} pages)`,
);
process.exitCode = result.problems.length ? 1 : 0;
