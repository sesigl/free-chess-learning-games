/**
 * Draws a picture with the xAI image service and saves it as WebP. Costs money: about 0.02 to 0.07 USD for each picture.
 *
 *   node scripts/art.mjs games/my-game/site/art/hero.webp "A cheerful rook with a red scarf …" --cutout
 *
 * Options
 *   --cutout          asks for a green background, removes it and trims the picture (for `Standee.astro`)
 *   --sticker         like --cutout, with a white sticker border (figures inside a game)
 *   --ratio 16:9      aspect ratio, default 1:1
 *   --height 900      largest height in pixels
 *   --like a.webp     reference picture for the same character or style. Can be used more than once
 *   --fine            better and more expensive model settings
 *
 * Needs XAI_API_KEY. In a Claude Code session with a connected api.x.ai the proxy adds the key, so any text is sufficient.
 */
import { spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { root } from './lib/project.mjs';

// Behind a proxy, Node.js reads this variable only at the start.
if (process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY) {
  const again = spawnSync(process.execPath, process.argv.slice(1), {
    stdio: 'inherit',
    env: { ...process.env, NODE_USE_ENV_PROXY: '1' },
  });
  process.exit(again.status ?? 1);
}

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    cutout: { type: 'boolean' },
    sticker: { type: 'boolean' },
    fine: { type: 'boolean' },
    ratio: { type: 'string', default: '1:1' },
    height: { type: 'string', default: '900' },
    like: { type: 'string', multiple: true, default: [] },
  },
});
const [target, prompt] = positionals;
if (!target?.endsWith('.webp') || !prompt) {
  console.error(
    'Usage: node scripts/art.mjs <file.webp> "<description>" [--cutout] [--ratio 16:9] [--like other.webp]',
  );
  process.exit(1);
}
const cut = options.cutout || options.sticker;
const GREEN =
  'Plain, flat, pure green screen background (#00ff00), no shadow on the ground, nothing green on the figure.';

async function draw() {
  const references = await Promise.all(
    options.like.map(async (file) => {
      const data = await sharp(path.resolve(root, file))
        .resize(1024, 1024, { fit: 'inside' })
        .flatten({ background: '#fff' })
        .jpeg()
        .toBuffer();
      return { url: `data:image/jpeg;base64,${data.toString('base64')}`, type: 'image_url' };
    }),
  );
  const body = {
    model: options.fine ? 'grok-imagine-image-pro' : 'grok-imagine-image',
    prompt: cut ? `${prompt}\n${GREEN}` : prompt,
    aspect_ratio: options.ratio,
    response_format: 'b64_json',
    n: 1,
    ...(references.length === 1 && { image: references[0] }),
    ...(references.length > 1 && { images: references }),
  };
  const response = await fetch(`https://api.x.ai/v1/images/${references.length ? 'edits' : 'generations'}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.XAI_API_KEY ?? 'set-by-proxy'}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(170_000),
  });
  if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
  return Buffer.from((await response.json()).data[0].b64_json, 'base64');
}

/** Replaces the green background with transparency and removes the green light on the edges. */
async function cutOut(picture) {
  const { data, info } = await sharp(picture).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const corner = [data[0], data[1], data[2]];
  const strength = corner[1] - Math.max(corner[0], corner[2]);
  if (strength < 60)
    throw new Error('The picture has no green background. Run the command again or change the description.');
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const green = (g - Math.max(r, b)) / strength;
    const alpha = Math.min(1, Math.max(0, 1 - (green - 0.1) / 0.62));
    if (alpha < 1) {
      const clean = (value, ground) =>
        Math.min(255, Math.max(0, (value - (1 - alpha) * ground) / Math.max(alpha, 0.02)));
      data[i] = clean(r, corner[0]);
      data[i + 2] = clean(b, corner[2]);
      data[i + 1] = Math.min(clean(g, corner[1]), Math.max(data[i], data[i + 2]));
      data[i + 3] = alpha < 0.06 ? 0 : alpha * 255;
    }
  }
  const png = await sharp(data, { raw: info }).png().toBuffer();
  return sharp(png).trim({ background: '#0000', threshold: 12 }).png().toBuffer();
}

async function sticker(picture) {
  const { width, height } = await sharp(picture).metadata();
  const edge = Math.round(height * 0.012);
  const wide = await sharp(picture)
    .extend({ top: edge * 2, bottom: edge * 2, left: edge * 2, right: edge * 2, background: '#0000' })
    .png()
    .toBuffer();
  // A sharp pipeline has only one blur step, so each step here is its own pipeline.
  const soft = await sharp(wide)
    .extractChannel('alpha')
    .blur(edge * 0.8)
    .png()
    .toBuffer();
  const hard = await sharp(soft).threshold(24).png().toBuffer();
  const mask = await sharp(hard).blur(0.8).extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  const white = await sharp({
    create: { width: width + edge * 4, height: height + edge * 4, channels: 3, background: '#fff' },
  })
    .joinChannel(mask.data, { raw: mask.info })
    .png()
    .toBuffer();
  return sharp(white)
    .composite([{ input: wide }])
    .png()
    .toBuffer();
}

let picture = await draw();
if (cut) picture = await cutOut(picture);
picture = await sharp(picture)
  .resize({ height: Number(options.height), withoutEnlargement: true })
  .png()
  .toBuffer();
if (options.sticker) picture = await sticker(picture);
const file = path.resolve(root, target);
await mkdir(path.dirname(file), { recursive: true });
const result = await sharp(picture).webp({ quality: 86, effort: 6 }).toBuffer();
await writeFile(file, result);
const { width, height } = await sharp(result).metadata();
console.log(`${target}: ${width} × ${height}, ${Math.round(result.length / 1000)} kB. Look at it before you use it.`);
