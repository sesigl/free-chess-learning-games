import type { AstroComponentFactory } from 'astro/runtime/server/index.js';

/**
 * Optional components of a game in `games/<id>/site/`. They are not part of `games.ts`, because they import
 * the routes and the routes import the games.
 */
export interface GameComponents {
  /** Pop-up scene for the start page and the game page. */
  Scene?: AstroComponentFactory;
  /** Background of the first screen on the game page. Loads the display font of the game. */
  Hero?: AstroComponentFactory;
  /** Playable sample on the start page. */
  Teaser?: AstroComponentFactory;
  /** Extra content on the game page. */
  Extra?: AstroComponentFactory;
  /** The introduction of a guide (`text`), for example spoken by a character. */
  GuideIntro?: AstroComponentFactory;
  /** Page body for guides. */
  GuidePage?: AstroComponentFactory;
}

const files = import.meta.glob<AstroComponentFactory>('/games/*/site/*.astro', { eager: true, import: 'default' });

export const componentsOf = (id: string): GameComponents =>
  Object.fromEntries(
    ['Scene', 'Hero', 'Teaser', 'Extra', 'GuideIntro', 'GuidePage'].map((name) => [
      name,
      files[`/games/${id}/site/${name}.astro`],
    ]),
  );
