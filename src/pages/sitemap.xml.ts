import type { APIRoute } from 'astro';
import { DEFAULT_LANGUAGE, isIndexable, type Route, routes, translationsOf, urlOf } from '../site/routes.ts';

const lastmod = (route: Route) => ('game' in route ? `<lastmod>${route.game.updated}</lastmod>` : '');
const alternates = (route: Route) =>
  [
    ...translationsOf(route).map((other) => [other.lang, urlOf(other)]),
    ['x-default', urlOf({ ...route, lang: DEFAULT_LANGUAGE } as Route)],
  ]
    .map(([lang, href]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`)
    .join('');

export const GET: APIRoute = () => {
  const entries = routes
    .filter(isIndexable)
    .map((route) => `<url><loc>${urlOf(route)}</loc>${lastmod(route)}${alternates(route)}</url>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
