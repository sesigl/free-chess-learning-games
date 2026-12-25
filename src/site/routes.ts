import settings from '../../site.config.js';
import { DEFAULT_LANGUAGE, LANGUAGE_CODES, LANGUAGES } from '../kit/languages.js';
import { type Game, type Guide, games } from './games.ts';

export type Lang = keyof typeof LANGUAGES;
export const languages = LANGUAGE_CODES as Lang[];

/** Path segments that depend on the language. */
const SEGMENTS: Record<string, Record<Lang, string>> = {
  play: { en: 'play', de: 'spielen' },
  privacy: { en: 'privacy', de: 'datenschutz' },
  imprint: { en: 'imprint', de: 'impressum' },
};

export type Route =
  | { kind: 'home'; lang: Lang }
  | { kind: 'game'; lang: Lang; game: Game }
  | { kind: 'play'; lang: Lang; game: Game }
  | { kind: 'guide'; lang: Lang; game: Game; guide: Guide }
  | { kind: 'privacy'; lang: Lang }
  | { kind: 'imprint'; lang: Lang };

/** Path without slashes at both ends. The start page in the default language is `''`. */
export function pathOf(route: Route): string {
  const parts: string[] = [LANGUAGES[route.lang].path];
  if ('game' in route) parts.push(route.game.slug[route.lang]);
  if (route.kind === 'play') parts.push(SEGMENTS.play[route.lang]);
  if (route.kind === 'guide') parts.push(route.guide.slug[route.lang]);
  if (route.kind === 'privacy' || route.kind === 'imprint') parts.push(SEGMENTS[route.kind][route.lang]);
  return parts.filter(Boolean).join('/');
}

export const hrefOf = (route: Route) => `/${pathOf(route)}/`.replace('//', '/');
export const urlOf = (route: Route) => new URL(hrefOf(route), settings.url).href;

/** The same page in all languages, for `hreflang` and the language switch. */
export const translationsOf = (route: Route): Route[] => languages.map((lang) => ({ ...route, lang }));

/** Pages with content of their own: all except the bare game screens and the legal pages. They get `hreflang` links. */
export const isContent = (route: Route) => !['play', 'privacy', 'imprint'].includes(route.kind);

export const routes: Route[] = languages.flatMap((lang): Route[] => [
  { kind: 'home', lang },
  ...games.flatMap((game): Route[] => [
    { kind: 'game', lang, game },
    { kind: 'play', lang, game },
    ...game.guides.map((guide): Route => ({ kind: 'guide', lang, game, guide })),
  ]),
  { kind: 'privacy', lang },
  ...(settings.operator ? [{ kind: 'imprint', lang } satisfies Route] : []),
]);

export type RouteOf<Kind extends Route['kind']> = Extract<Route, { kind: Kind }>;

/** Result for `getStaticPaths` with all pages of the given kinds. */
export const pathsOf = (...kinds: Route['kind'][]) =>
  routes
    .filter((route) => kinds.includes(route.kind))
    .map((route) => {
      const path = pathOf(route) || undefined;
      return { params: { home: path, game: path, guide: path, play: path, legal: path }, props: { route } };
    });

export { DEFAULT_LANGUAGE };
