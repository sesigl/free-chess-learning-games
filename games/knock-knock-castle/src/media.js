/** Addresses of pictures and voices. The build adds a content hash to every file name. */
import { language } from '../../../src/kit/i18n.js';

const images = import.meta.glob('../assets/images/*.webp', { eager: true, query: '?url', import: 'default' });
const recordings = import.meta.glob('../assets/voices/*/*.mp3', { eager: true, query: '?url', import: 'default' });
const timings = import.meta.glob('../assets/voices/*/timing.json', { import: 'default' });

export function img(name) {
  const url = images[`../assets/images/${name}.webp`];
  if (!url) console.error(`No picture "${name}"`);
  return url;
}
/** Recording with all lines of one door. `x` holds the lines that every door uses. */
export const voices = (door) => recordings[`../assets/voices/${language()}/${door}.mp3`];
/** Start and length of every line: door → line id → [start, seconds]. */
export const timing = () => timings[`../assets/voices/${language()}/timing.json`]();
