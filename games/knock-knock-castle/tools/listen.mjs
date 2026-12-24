/**
 * Listens to the finished recordings with speech recognition (xAI) and compares them with the texts.
 *
 *   node games/knock-knock-castle/tools/listen.mjs <language> <door …|x|all> [--below=0.8]
 *
 * Prints every line whose words differ much from the text. Listen to these lines, or record them again with another
 * spelling in `speech/<language>.json`. Names and sounds ("Hihihi") are often reported although they are right.
 * Needs `ffmpeg` and a key in XAI_API_KEY. Behind a proxy, set NODE_USE_ENV_PROXY=1.
 */
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { spokenLines } from './voices.mjs';

const game = path.resolve(import.meta.dirname, '..');
const RATE = 24000;
const [lang, ...rest] = process.argv.slice(2);
const below = Number(rest.find((entry) => entry.startsWith('--below='))?.slice(8) ?? 0.8);

/** Sound without header → WAV file. */
function wav(samples) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples.length, 40);
  return Buffer.concat([header, samples]);
}

async function hear(samples) {
  const form = new FormData();
  form.append('language', lang);
  form.append('file', new Blob([wav(samples)], { type: 'audio/wav' }), 'line.wav');
  for (let attempt = 1; ; attempt++) {
    const response = await fetch('https://api.x.ai/v1/stt', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.XAI_API_KEY}` },
      body: form,
      signal: AbortSignal.timeout(60_000),
    }).catch((error) => ({ ok: false, status: error.message }));
    if (response.ok) return (await response.json()).text ?? '';
    if (attempt === 4) throw new Error(`Speech recognition: ${response.status}`);
    await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
  }
}

const letters = (text) =>
  text
    .replace(/<[^>]*>|\[[^\]]*\]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}]/gu, '');

/** 1 = equal, 0 = nothing in common (edit distance). */
function similarity(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return 1 - row[b.length] / Math.max(a.length, b.length, 1);
}

const doors = await spokenLines(lang);
const wanted = rest.filter((entry) => !entry.startsWith('--'));
const folder = path.join(game, 'assets/voices', lang);
const timing = JSON.parse(await readFile(path.join(folder, 'timing.json'), 'utf8'));
const jobs = [];
for (const door of wanted.includes('all') ? Object.keys(doors) : wanted) {
  const file = path.join(folder, `${door}.mp3`);
  const sound = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 's16le', '-ar', RATE, '-ac', 1, '-'], {
    maxBuffer: 1e9,
  }).stdout;
  for (const line of doors[door]) {
    const [start, length] = timing[door][line.id];
    const from = Math.round(start * RATE) * 2;
    jobs.push({ door, line, samples: sound.subarray(from, from + Math.round(length * RATE) * 2) });
  }
}
const found = [];
const total = jobs.length;
await Promise.all(
  Array.from({ length: 12 }, async () => {
    for (let job = jobs.pop(); job; job = jobs.pop()) {
      const heard = await hear(job.samples);
      const equal = similarity(letters(job.line.text), letters(heard));
      if (equal < below) found.push({ ...job, heard, equal });
    }
  }),
);
for (const { door, line, heard, equal } of found.sort((a, b) => a.equal - b.equal))
  console.log(`${equal.toFixed(2)} | door ${door} | ${line.id} (${line.speaker}) | ${line.text} | ${heard}`);
console.log(`${lang}: listened to ${total} lines, ${found.length} differ`);
