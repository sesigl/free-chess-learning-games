import { LANGUAGE_CODES } from '../kit/languages.js';
import { type GameFacts, type GamePage, gamePageSchema, gameSchema } from './schema.ts';

export interface Guide {
  key: string;
  slug: Record<string, string>;
}

/** One long text page that belongs to a game, for example "London System against the King's Indian". */
export interface GuideModule {
  guides: Guide[];
}

export interface Game extends GameFacts {
  text: Record<string, GamePage>;
  guides: Guide[];
}

const facts = import.meta.glob<unknown>('/games/*/game.json', { eager: true, import: 'default' });
const texts = import.meta.glob<unknown>('/games/*/site/*.json', { eager: true, import: 'default' });
const guideModules = import.meta.glob<GuideModule>('/games/*/site/guides.ts', { eager: true });

function load(path: string): Game {
  const folder = path.replace(/\/game\.json$/, '');
  const game = gameSchema.parse(facts[path]);
  if (!folder.endsWith(`/${game.id}`)) throw new Error(`${path}: the id "${game.id}" must be the name of the folder`);
  const text = Object.fromEntries(
    LANGUAGE_CODES.map((lang: string) => {
      const file = `${folder}/site/${lang}.json`;
      const page = gamePageSchema.safeParse(texts[file]);
      if (!page.success) throw new Error(`${file}: ${page.error.message}`);
      return [lang, page.data];
    }),
  );
  return {
    ...game,
    text,
    guides: guideModules[`${folder}/site/guides.ts`]?.guides ?? [],
  };
}

export const games: Game[] = Object.keys(facts)
  .map(load)
  .filter((game) => game.status === 'live' || import.meta.env.DEV)
  .sort((a, b) => a.order - b.order);
