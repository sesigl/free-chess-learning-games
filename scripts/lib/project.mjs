/** Paths and lists that several scripts need. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { LANGUAGE_CODES } from '../../src/kit/languages.js';

export const root = path.resolve(import.meta.dirname, '../..');
export const languages = LANGUAGE_CODES;
export const readJson = (file) => JSON.parse(readFileSync(path.resolve(root, file), 'utf8'));

/** Folder names of all games. Folders that start with `_` are templates. */
export const gameIds = readdirSync(path.join(root, 'games'), { withFileTypes: true })
  .filter(
    (entry) =>
      entry.isDirectory() &&
      !entry.name.startsWith('_') &&
      existsSync(path.join(root, 'games', entry.name, 'game.json')),
  )
  .map((entry) => entry.name);

/** All files below a folder as paths relative to the project folder. */
export function filesBelow(folder, filter = () => true) {
  const start = path.join(root, folder);
  if (!existsSync(start)) return [];
  return readdirSync(start, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)))
    .filter(filter);
}
