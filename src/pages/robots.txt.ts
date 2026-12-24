import type { APIRoute } from 'astro';
import settings from '../../site.config.js';

export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', settings.url)}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
