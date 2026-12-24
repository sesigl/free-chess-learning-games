/**
 * Serves `dist/` (or the folder in the second argument) like Cloudflare Pages: same addresses, same 404 page
 * and the rules from `public/_headers`.
 *
 *   node scripts/serve.mjs [port] [folder]
 */
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { root } from './lib/project.mjs';

const TYPES = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
  xml: 'application/xml',
  txt: 'text/plain; charset=utf-8',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  png: 'image/png',
  ico: 'image/x-icon',
  woff2: 'font/woff2',
  woff: 'font/woff',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  wasm: 'application/wasm',
  webmanifest: 'application/manifest+json',
};

/** `_headers` → [{pattern, headers}] */
async function headerRules(dist) {
  const rules = [];
  for (const line of (await readFile(path.join(dist, '_headers'), 'utf8')).split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      if (line.startsWith('http')) rules.push({ pattern: /^$/, headers: {} });
      else
        rules.push({
          pattern: new RegExp(`^${line.trim().replace(/[.]/g, '\\.').replace(/\*/g, '.*')}$`),
          headers: {},
        });
    } else {
      const [, name, value] = line.match(/^\s+([^:]+):\s*(.*)$/);
      rules.at(-1).headers[name] = value;
    }
  }
  return rules;
}

/** @returns {Promise<import('node:http').Server>} */
export async function serve(port, dist = path.join(root, 'dist')) {
  const rules = await headerRules(dist);
  const server = createServer(async (request, response) => {
    const address = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = path.join(dist, address.endsWith('/') ? `${address}index.html` : address);
    const headers = Object.assign(
      {},
      ...rules.filter((rule) => rule.pattern.test(address)).map((rule) => rule.headers),
    );
    const allowed = file.startsWith(dist) && !file.endsWith('_headers');
    const content = allowed ? await readFile(file).catch(() => null) : null;
    if (content) {
      response.writeHead(200, {
        ...headers,
        'Content-Type': TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream',
      });
      response.end(content);
    } else {
      response.writeHead(404, { ...headers, 'Content-Type': TYPES.html });
      response.end(await readFile(path.join(dist, '404.html')));
    }
  });
  await new Promise((resolve) => server.listen(port, resolve));
  return server;
}

if (process.argv[1] === import.meta.filename) {
  const port = Number(process.argv[2] ?? 4321);
  await serve(port, path.resolve(root, process.argv[3] ?? 'dist'));
  console.log(`http://localhost:${port}/`);
}
