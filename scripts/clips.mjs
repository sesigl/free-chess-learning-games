/**
 * Records the short films for the game pages from the real games.
 *
 *   npm run clips -- knock-knock-castle            all films of a game, all languages
 *   npm run clips -- knock-knock-castle cakes en   one film in one language
 *
 * `games/<id>/site/clips.mjs` describes what happens in each film (see docs/design.md).
 * Output: `games/<id>/site/clips/<film>-<lang>.mp4` and a still picture with the same name (`.webp`).
 * `poster` in the description says at which second the picture is taken.
 * The films show the build in `dist/`, so run `npm run build` first. You need ffmpeg.
 */
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { LANGUAGES } from '../src/kit/languages.js';
import { gameIds, languages, readJson, root } from './lib/project.mjs';
import { serve } from './serve.mjs';

const PORT = 4328;
const RATE = 30;
/** Films are small: they load on phones, and nobody waits for them. */
const MOST_BYTES = 700_000;
const run = promisify(execFile);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Things that a film can do. A soft dot shows where the player taps. */
function stageOf(page, address) {
  const tapAt = async (x, y, wait = 350) => {
    await page.evaluate(
      ([left, top]) => {
        const dot = document.querySelector('#film-tap') ?? document.body.appendChild(document.createElement('div'));
        dot.id = 'film-tap';
        dot.style.cssText = `position:fixed;z-index:99999;left:${left - 23}px;top:${top - 23}px;width:46px;height:46px;border-radius:50%;background:#fffc;border:3px solid #16110a;pointer-events:none;opacity:0`;
        dot.animate(
          [
            { opacity: 0, transform: 'scale(1.9)' },
            { opacity: 1, transform: 'scale(1)', offset: 0.4 },
            { opacity: 1, transform: 'scale(.72)', offset: 0.55 },
            { opacity: 0, transform: 'scale(1.35)' },
          ],
          { duration: 720, easing: 'ease-out' },
        );
      },
      [x, y],
    );
    await sleep(330);
    await page.touchscreen.tap(x, y);
    await sleep(wait);
  };
  return {
    page,
    wait: sleep,
    tapAt,
    open: async (path = '') => {
      await page.goto(`${address}${path}`);
      await page.evaluate(() => document.fonts.ready);
    },
    /** Tap an element, or a point in it: `at` goes from 0 to 1. */
    tap: async (target, { at = [0.5, 0.5], wait } = {}) => {
      const box = await page.locator(target).first().boundingBox();
      if (!box) throw new Error(`The film cannot find ${target}`);
      await tapAt(box.x + box.width * at[0], box.y + box.height * at[1], wait);
    },
  };
}

async function record(browser, size, address, storage, scene) {
  const context = await browser.newContext({
    viewport: size,
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'no-preference',
  });
  try {
    const page = await context.newPage();
    const broken = [];
    page.on('pageerror', (error) => broken.push(error.message));
    // Storage can be written only on a page of the same site.
    await page.goto(new URL('/robots.txt', address).href);
    await page.evaluate((entries) => {
      for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, JSON.stringify(value));
    }, storage);
    const stage = stageOf(page, address);
    await scene.before?.(stage);
    const frames = [];
    const session = await context.newCDPSession(page);
    session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      frames.push({ data: Buffer.from(data, 'base64'), at: metadata.timestamp });
      session.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });
    await session.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 95,
      maxWidth: size.width * 2,
      maxHeight: size.height * 2,
    });
    await scene.play(stage);
    const end = Date.now() / 1000;
    await session.send('Page.stopScreencast');
    if (broken.length) throw new Error(`The game broke in the film: ${broken.join(' · ')}`);
    return { frames, end };
  } finally {
    await context.close();
  }
}

async function film({ frames, end }, size, target, poster = 0) {
  const folder = await mkdtemp(join(tmpdir(), 'clip-'));
  try {
    const list = [];
    for (const [index, frame] of frames.entries()) {
      const file = join(folder, `${String(index).padStart(5, '0')}.jpg`);
      await writeFile(file, frame.data);
      const length = (frames[index + 1]?.at ?? Math.max(end, frame.at + 0.04)) - frame.at;
      list.push(`file '${file}'`, `duration ${Math.max(length, 0.001).toFixed(4)}`);
    }
    list.push(list.at(-2));
    await writeFile(join(folder, 'list.txt'), list.join('\n'));
    const encode = (quality) =>
      run('ffmpeg', [
        ...['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(folder, 'list.txt')],
        ...['-vf', `fps=${RATE},scale=${size.width * 2}:${size.height * 2}:flags=lanczos,format=yuv420p`],
        ...['-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'animation', '-crf', String(quality)],
        ...['-movflags', '+faststart', '-an', '-map_metadata', '-1', `${target}.mp4`],
      ]);
    let bytes = 0;
    for (let quality = 27; quality <= 36; quality += 3) {
      await encode(quality);
      bytes = (await stat(`${target}.mp4`)).size;
      if (bytes <= MOST_BYTES) break;
    }
    await run('ffmpeg', [
      '-y',
      '-loglevel',
      'error',
      '-ss',
      String(poster),
      '-i',
      `${target}.mp4`,
      '-frames:v',
      '1',
      join(folder, 'poster.png'),
    ]);
    await sharp(await readFile(join(folder, 'poster.png')))
      .webp({ quality: 78 })
      .toFile(`${target}.webp`);
    const seconds = end - frames[0].at;
    console.log(
      `${target.replace(`${root}/`, '')}.mp4  ${seconds.toFixed(1)} s, ${Math.round(bytes / 1000)} kB, ${Math.round(frames.length / seconds)} pictures per second`,
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

const [id, onlyFilm, onlyLang] = process.argv.slice(2);
if (!gameIds.includes(id)) {
  console.error(`Name a game: npm run clips -- <${gameIds.join(' | ')}> [film] [language]`);
  process.exit(1);
}
const { size, storage, films } = await import(`${root}/games/${id}/site/clips.mjs`);
const { slug } = readJson(`games/${id}/game.json`);
/** Address of the game. The start button on the game page knows it. */
async function addressOf(lang) {
  const page = await browser.newPage();
  await page.goto(`http://localhost:${PORT}/${[LANGUAGES[lang].path, slug[lang]].filter(Boolean).join('/')}/`);
  const address = await page
    .locator('a[data-game-start]')
    .first()
    .evaluate((link) => link.href);
  await page.close();
  return address;
}
await mkdir(`${root}/games/${id}/site/clips`, { recursive: true });
const server = await serve(PORT);
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  for (const lang of languages) {
    if (onlyLang && onlyLang !== lang) continue;
    const address = await addressOf(lang);
    for (const [name, scene] of Object.entries(films)) {
      if (onlyFilm && onlyFilm !== name) continue;
      const taken = await record(browser, size, address, { ...storage, ...scene.storage }, scene);
      await film(taken, size, `${root}/games/${id}/site/clips/${name}-${lang}`, scene.poster);
    }
  }
} finally {
  await browser.close();
  server.close();
}
