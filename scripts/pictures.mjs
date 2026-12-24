/**
 * Draws the icons and the preview pictures for social networks (Open Graph, 1200 × 630).
 *
 *   npm run pictures            all pictures
 *   npm run pictures -- og      only the preview pictures
 *
 * The preview pictures are screenshots of `/og/<name>/`, a page that exists only in development mode.
 * Run this after you change the name, the tagline or the scene of a game.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { dev } from 'astro';
import sharp from 'sharp';
import { gameIds, languages, root } from './lib/project.mjs';

const PORT = 4329;

async function icons() {
  const svg = await readFile('public/favicon.svg');
  const draw = (size) => sharp(svg, { density: 1200 }).resize(size, size);
  await draw(192).png().toFile('public/icon-192.png');
  await draw(512).png().toFile('public/icon-512.png');
  await draw(180).flatten({ background: '#16110a' }).png().toFile('public/apple-touch-icon.png');
  await draw(380)
    .extend({ top: 66, bottom: 66, left: 66, right: 66, background: '#16110a' })
    .flatten({ background: '#16110a' })
    .png()
    .toFile('public/icon-maskable.png');
  const small = await draw(32).png().toBuffer();
  // An ICO file is a small header plus the PNG.
  const header = Buffer.from([0, 0, 1, 0, 1, 0, 32, 32, 0, 0, 1, 0, 32, 0, 0, 0, 0, 0, 22, 0, 0, 0]);
  header.writeUInt32LE(small.length, 14);
  await writeFile('public/favicon.ico', Buffer.concat([header, small]));
}

async function previews() {
  const server = await dev({ root, logLevel: 'error', server: { port: PORT } });
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
    for (const lang of languages) {
      for (const name of ['home', ...gameIds]) {
        const answer = await page.goto(`http://localhost:${PORT}/og/${lang}/${name}/`, { waitUntil: 'networkidle' });
        if (!answer?.ok()) throw new Error(`/og/${lang}/${name}/ answered ${answer?.status()}`);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(400);
        const folder = name === 'home' ? 'src/assets' : `games/${name}/site`;
        await mkdir(folder, { recursive: true });
        await page.screenshot({ path: `${folder}/og-${lang}.jpg`, type: 'jpeg', quality: 84 });
        console.log(`${folder}/og-${lang}.jpg`);
      }
    }
  } finally {
    await browser.close();
    await server.stop();
  }
}

const only = process.argv[2];
if (only !== 'og') await icons();
if (only !== 'icons') await previews();
