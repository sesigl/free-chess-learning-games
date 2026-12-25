/**
 * IndexNow tells Bing, Yandex, Seznam, Naver and others which pages are new or changed (https://www.indexnow.org).
 * Google does not take part: it reads the sitemap that robots.txt names.
 *
 * The key is public. The file `public/<key>.txt` proves that the message comes from the owner of the website.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import settings from '../../site.config.js';
import { root } from './project.mjs';

const read = (file) => readFileSync(path.join(root, 'dist', file), 'utf8');
/** The parts that search engines care about. Names of scripts and styles change without a new content. */
const essence = (html) => html.replace(/\/_astro\/[^"' )]+/g, '').replace(/\s+/g, ' ');

/** Addresses of the sitemap in `dist/` whose page is not online yet or looks different there. Call it before the upload. */
export async function changedPages() {
  const addresses = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  const changed = await Promise.all(
    addresses.map(async (url) => {
      const answer = await fetch(url, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
      const online = answer?.ok ? await answer.text() : '';
      return essence(online) !== essence(read(`${new URL(url).pathname}index.html`));
    }),
  );
  return addresses.filter((_, index) => changed[index]);
}

/** Never throws: a search engine that does not answer must not fail a deployment. */
export async function announce(urls) {
  if (!urls.length) return 'IndexNow: no page changed';
  const key = readdirSync(path.join(root, 'public'))
    .find((name) => /^[0-9a-f]{32}\.txt$/.test(name))
    ?.replace('.txt', '');
  if (!key) return 'IndexNow: public/<key>.txt is missing, nothing announced';
  const { host, origin } = new URL(settings.url);
  try {
    const answer = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host, key, keyLocation: `${origin}/${key}.txt`, urlList: urls }),
      signal: AbortSignal.timeout(20_000),
    });
    return `IndexNow: ${urls.length} page(s) announced, answer ${answer.status}`;
  } catch (error) {
    return `IndexNow: not reachable (${error.message})`;
  }
}
