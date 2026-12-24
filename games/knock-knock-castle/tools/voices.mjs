/**
 * Records the voices of the game with the xAI text-to-speech service.
 *
 *   node games/knock-knock-castle/tools/voices.mjs <language> <door …|x|all> [--mark-current]
 *
 * Needs `ffmpeg` with the rubberband filter and a key in XAI_API_KEY. Raw recordings stay in `.cache/voices/`,
 * so only new or changed lines cost money. Behind a proxy, set NODE_USE_ENV_PROXY=1. `--mark-current` only stores the hashes of the present texts.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { setMessages } from '../../../src/kit/i18n.js';
import { commonLines, doorLines } from '../src/lines.js';

const run = promisify(execFile);
const game = path.resolve(import.meta.dirname, '..');
const cache = path.resolve(game, '../../.cache/voices');
const RATE = 24000;
/** Pause between two lines in samples. */
const GAP = 2880;
const json = async (file) => JSON.parse(await readFile(path.join(game, file), 'utf8'));
const hash = (value) => createHash('md5').update(JSON.stringify(value)).digest('hex').slice(0, 12);

/** All lines of a language: door → [{id, speaker, text, spoken, hash}]. */
export async function spokenLines(lang) {
  setMessages(lang, { ui: {}, story: await json(`locales/${lang}/story.json`) });
  const { readStory } = await import('../src/story.js');
  const story = readStory();
  const [special, cast] = [await json(`speech/${lang}.json`), await json('speech/cast.json')];
  const doors = { x: commonLines(story) };
  for (let door = 0; door <= 30; door++) doors[door] = doorLines(door, story);
  for (const lines of Object.values(doors))
    for (const line of lines) {
      line.spoken = special[line.id] ?? line.text;
      line.hash = hash([line.spoken, cast.speakers[line.speaker]]);
    }
  return doors;
}

async function speak(line, { voice }, lang, file) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch('https://api.x.ai/v1/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.XAI_API_KEY}` },
      body: JSON.stringify({
        text: line.spoken,
        voice_id: voice,
        language: lang,
        output_format: { codec: 'mp3', sample_rate: RATE, bit_rate: 96000 },
      }),
      signal: AbortSignal.timeout(90_000),
    }).catch((error) => ({ ok: false, status: 599, text: async () => error.message }));
    if (response.ok) {
      const data = Buffer.from(await response.arrayBuffer());
      if (data.length > 800) return writeFile(file, data);
    }
    if (attempt === 5) throw new Error(`${line.id}: ${response.status} ${await response.text()}`);
    await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
  }
}

/** Cuts silence, changes pitch and tempo for the character and makes all lines equally loud. */
async function shape(raw, { semitones, tempo, effect }, effects, file) {
  const filters = [
    'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03',
    'areverse',
    'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12',
    'areverse',
  ];
  if (semitones || tempo !== 1)
    filters.push(`rubberband=pitch=${(2 ** (semitones / 12)).toFixed(4)}:tempo=${tempo}:formant=shifted`);
  if (effect) filters.push(effects[effect]);
  filters.push('loudnorm=I=-17:TP=-2:LRA=9', `aresample=${RATE}`);
  await run('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', filters.join(','), '-ac', '1', '-f', 's16le', file]);
}

async function pool(items, size, work) {
  const queue = items.entries();
  await Promise.all(
    Array.from({ length: size }, async () => {
      for (const [index, item] of queue) await work(item, index);
    }),
  );
}

async function record(lang, door, lines, cast) {
  const target = path.join(game, 'assets/voices', lang);
  await mkdir(cache, { recursive: true });
  await mkdir(target, { recursive: true });
  const parts = [];
  await pool(lines, 6, async (line, index) => {
    const speaker = cast.speakers[line.speaker];
    const raw = path.join(cache, `${hash([line.spoken, speaker.voice, lang])}.mp3`);
    const shaped = path.join(cache, `${hash([line.spoken, speaker, lang])}.pcm`);
    if (!existsSync(raw)) await speak(line, speaker, lang, raw);
    if (!existsSync(shaped)) await shape(raw, speaker, cast.effects, shaped);
    parts[index] = await readFile(shaped);
  });
  const timing = {};
  const chunks = [];
  let position = 0;
  lines.forEach((line, index) => {
    const samples = parts[index].length / 2;
    timing[line.id] = [Number((position / RATE).toFixed(3)), Number((samples / RATE).toFixed(3))];
    chunks.push(parts[index], Buffer.alloc(GAP * 2));
    position += samples + GAP;
  });
  const pcm = path.join(cache, `${lang}-${door}.pcm`);
  await writeFile(pcm, Buffer.concat(chunks));
  const mp3 = path.join(target, `${door}.mp3`);
  await run('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-f',
    's16le',
    '-ar',
    String(RATE),
    '-ac',
    '1',
    '-i',
    pcm,
    '-b:a',
    '56k',
    `${mp3}.tmp.mp3`,
  ]);
  await rename(`${mp3}.tmp.mp3`, mp3);
  await rm(pcm);
  console.log(`${lang} ${door}: ${lines.length} lines, ${Math.round(position / RATE)} s`);
  return timing;
}

/** Updates one entry per door in a JSON file, one line for each door. */
async function merge(file, entries) {
  const old = existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) : {};
  const all = Object.entries({ ...old, ...entries });
  await writeFile(
    file,
    `{\n${all.map(([door, value]) => `${JSON.stringify(door)}: ${JSON.stringify(value)}`).join(',\n')}\n}\n`,
  );
}

if (import.meta.filename === process.argv[1]) {
  const [lang, ...rest] = process.argv.slice(2);
  const markOnly = rest.includes('--mark-current');
  const wanted = rest.filter((entry) => !entry.startsWith('--'));
  const doors = await spokenLines(lang);
  const cast = await json('speech/cast.json');
  const list = wanted.includes('all') ? Object.keys(doors) : wanted;
  const target = path.join(game, 'assets/voices', lang);
  const timings = {};
  const sources = {};
  await pool(list, 3, async (door) => {
    if (!markOnly) timings[door] = await record(lang, door, doors[door], cast);
    sources[door] = Object.fromEntries(doors[door].map((line) => [line.id, line.hash]));
  });
  if (!markOnly) await merge(path.join(target, 'timing.json'), timings);
  await merge(path.join(target, 'sources.json'), sources);
}
