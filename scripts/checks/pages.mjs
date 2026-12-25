/** Checks every page in `dist/`: head, links, headings, that nothing comes from another server and that bots stay out. */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'node-html-parser';
import settings from '../../site.config.js';
import { filesBelow, languages, root } from '../lib/project.mjs';

const problems = [];
const pages = new Map();
for (const file of filesBelow('dist', (name) => name.endsWith('.html'))) {
  const address = `/${path.relative('dist', file).replace(/index\.html$/, '')}`;
  pages.set(address, parse(readFileSync(path.join(root, file), 'utf8'), { comment: false }));
}
const attribute = (page, selector, name = 'content') => page.querySelector(selector)?.getAttribute(name);
const local = (url) => (url.startsWith(settings.url) ? url.slice(settings.url.length) || '/' : url);
const fileExists = (address) => existsSync(path.join(root, 'dist', decodeURIComponent(address)));
const titles = new Map();
const descriptions = new Map();

function checkHead(address, page, report) {
  const title = page.querySelector('title')?.text.trim() ?? '';
  const description = attribute(page, 'meta[name=description]') ?? '';
  const isContent = Boolean(page.querySelector('link[rel=alternate][hreflang]'));
  if (!languages.includes(page.querySelector('html')?.getAttribute('lang'))) report('<html lang> is missing');
  if (attribute(page, 'link[rel=canonical]', 'href') !== settings.url + address) report('canonical address is wrong');
  if (!attribute(page, 'meta[name=viewport]')) report('viewport is missing');
  if (isContent) {
    if (title.length < 25 || title.length > 70) report(`title has ${title.length} characters (25 to 70)`);
    if (description.length < 90 || description.length > 165)
      report(`description has ${description.length} characters (90 to 165)`);
    for (const [map, text, name] of [
      [titles, title, 'title'],
      [descriptions, description, 'description'],
    ]) {
      if (map.has(text)) report(`same ${name} as ${map.get(text)}`);
      map.set(text, address);
    }
    const alternates = page.querySelectorAll('link[rel=alternate][hreflang]');
    const byLanguage = Object.fromEntries(
      alternates.map((link) => [link.getAttribute('hreflang'), local(link.getAttribute('href'))]),
    );
    for (const lang of [...languages, 'x-default']) {
      const target = byLanguage[lang];
      if (!target) report(`hreflang="${lang}" is missing`);
      else if (!pages.has(target)) report(`hreflang="${lang}" points to ${target}, which does not exist`);
      else if (
        !pages
          .get(target)
          .querySelectorAll('link[rel=alternate][hreflang]')
          .some((link) => local(link.getAttribute('href')) === address)
      )
        report(`${target} does not point back with hreflang`);
    }
    for (const property of ['og:title', 'og:description', 'og:url', 'og:locale', 'og:image']) {
      const value = attribute(page, `meta[property="${property}"]`);
      if (!value) report(`${property} is missing`);
      else if (property === 'og:image' && !fileExists(local(value))) report('preview picture does not exist');
    }
    if (page.querySelectorAll('script[type="application/ld+json"]').length === 0) report('structured data is missing');
  }
  for (const script of page.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(script.text);
      if (data['@context'] !== 'https://schema.org' || !data['@graph']?.length) report('structured data has no graph');
    } catch {
      report('structured data is not valid JSON');
    }
  }
}

function checkBody(address, page, report) {
  const isPlay = Boolean(page.querySelector('[data-game][data-context]'));
  const headings = page.querySelectorAll('h1').length;
  if (!isPlay && headings !== 1 && address !== '/404.html') report(`${headings} <h1> elements (needs exactly 1)`);
  let level = 1;
  for (const heading of page.querySelectorAll('h1, h2, h3, h4')) {
    const next = Number(heading.tagName[1]);
    if (next > level + 1) report(`heading "${heading.text.trim()}" skips a level (h${level} to h${next})`);
    level = next;
  }
  for (const image of page.querySelectorAll('img'))
    if (image.getAttribute('alt') === undefined) report(`picture without alt: ${image.getAttribute('src')}`);
  const ids = page.querySelectorAll('[id]').map((element) => element.getAttribute('id'));
  for (const id of new Set(ids))
    if (ids.filter((other) => other === id).length > 1) report(`id "${id}" is used more than once`);

  for (const link of page.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href');
    if (!href || href.startsWith('mailto:')) continue;
    if (/^https?:/.test(href) && !href.startsWith(settings.url)) continue;
    const { pathname, hash } = new URL(href, settings.url + address);
    const target = pages.get(pathname);
    if (!target) report(`link to ${pathname}, which does not exist`);
    else if (
      hash &&
      !target.querySelector('[data-game][data-context]') &&
      !target.getElementById(decodeURIComponent(hash.slice(1)))
    )
      report(`link to ${pathname}${hash}: the page has no element with this id`);
  }
  for (const element of page.querySelectorAll(
    'script[src], link[rel=stylesheet], link[rel=preload], link[rel=icon], link[rel=manifest], img[src], source[src], use[href]',
  )) {
    const source = element.getAttribute('src') ?? element.getAttribute('href');
    if (!source) continue;
    if (/^(https?:)?\/\//.test(source)) report(`loads ${source} from another server`);
    else if (source.startsWith('/') && !fileExists(source.split('#')[0])) report(`${source} does not exist`);
  }
  for (const script of page.querySelectorAll('script:not([src])'))
    if (script.getAttribute('type') !== 'application/ld+json')
      report('has an inline script. The security policy blocks it');
  for (const element of page.querySelectorAll('*'))
    for (const name of Object.keys(element.attributes))
      if (/^on[a-z]+$/.test(name)) report(`uses ${name}="…". The security policy blocks it`);
}

for (const [address, page] of pages) {
  const report = (message) => problems.push(`${address}: ${message}`);
  if (attribute(page, 'meta[name=robots]') !== 'noindex,nofollow')
    report('search engines could list it (noindex,nofollow)');
  if (address !== '/404.html') checkHead(address, page, report);
  checkBody(address, page, report);
}

// The website is a private hobby project. The owner does not want it in search results.
const file = (name) => (fileExists(name) ? readFileSync(path.join(root, 'dist', name), 'utf8') : '');
if (!/^\/\*\n(?: {2}.*\n)*? {2}X-Robots-Tag: noindex, nofollow$/m.test(file('_headers')))
  problems.push('_headers: "X-Robots-Tag: noindex, nofollow" is missing for /*');
if (!file('robots.txt').includes('User-agent: *\nDisallow: /\n')) problems.push('robots.txt does not keep bots away');
if (fileExists('sitemap.xml')) problems.push('sitemap.xml invites search engines. Remove it');

for (const problem of problems) console.error(`✗ ${problem}`);
console.log(
  problems.length
    ? `pages: ${problems.length} problem(s)`
    : `pages: ${pages.size} page(s) are clean, none is open for search engines`,
);
process.exitCode = problems.length ? 1 : 0;
