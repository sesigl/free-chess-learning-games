/**
 * Announces pages to search engines. `npm run deploy` does this for changed pages by itself.
 *
 *   npm run announce            all pages of the sitemap, for example after a move to another address
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { useProxy } from './lib/proxy.mjs';

useProxy();
const { announce } = await import('./lib/index-now.mjs');
const { root } = await import('./lib/project.mjs');
const sitemap = readFileSync(path.join(root, 'dist/sitemap.xml'), 'utf8');
console.log(await announce([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url)));
