/**
 * Tests the live website from outside: pages, headers, no search engines and that it serves the present build.
 *
 *   npm run smoke [-- https://other-address.example]
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import settings from '../site.config.js';
import { filesBelow, root } from './lib/project.mjs';
import { useProxy } from './lib/proxy.mjs';

useProxy();

const site = (process.argv[2] ?? settings.url).replace(/\/$/, '');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const get = (address) => fetch(site + address, { redirect: 'manual', signal: AbortSignal.timeout(20_000) });
const local = path.join(root, 'dist/index.html');
const wanted = existsSync(local) ? readFileSync(local, 'utf8') : null;
/** Addresses of all pages of the present build. */
const addresses = wanted
  ? filesBelow('dist', (name) => name.endsWith('index.html')).map(
      (file) => `/${path.relative('dist', file).replace(/index\.html$/, '')}`,
    )
  : ['/'];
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
  expect(start.headers.get('x-robots-tag')?.includes('noindex'), 'Search engines are allowed to list the website');
  const asset = html.match(/\/_astro\/[^"' ]+\.css/)?.[0];
  expect(
    asset && (await get(asset)).headers.get('cache-control')?.includes('immutable'),
    'Files in /_astro/ are not cached',
  );
  const picture = html.match(/og:image" content="([^"]+)"/)?.[1];
  expect(picture && (await get(new URL(picture).pathname)).ok, 'The preview picture for social networks is missing');
  expect((await get('/this-page-does-not-exist/')).status === 404, 'Unknown addresses do not answer 404');
  expect((await (await get('/robots.txt')).text()).includes('Disallow: /'), 'robots.txt does not keep bots away');
  // Cloudflare keeps a copy of a deleted file for some days. The question mark asks for the present state.
  expect((await get('/sitemap.xml?now')).status === 404, 'There is a sitemap for search engines');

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
