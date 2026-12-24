import pieces from '../../../src/kit/assets/pieces.svg?raw';
import { getHost } from '../../../src/kit/host.js';
import { tr } from '../../../src/kit/i18n.js';

const areas = [
  ['start', 'app.camp'],
  ['coach', 'app.coach'],
  ['antworten', 'app.replies'],
  ['varianten', 'app.lines'],
  ['taktik', 'app.tactics'],
  ['sparring', 'app.sparring'],
  ['wissen', 'app.knowledge'],
];

/** Frame around all views: piece symbols, header, main area and footer. */
export function shell() {
  const { home, about, translations } = getHost();
  return `${pieces}
<header>
  <a class="brand" href="#start"><svg viewBox="0 0 45 45" aria-hidden="true"><use href="#pwB"/></svg>${tr('app.brand')}</a>
  <nav aria-label="${tr('app.areas')}">${areas.map(([id, key]) => `<a href="#${id}">${tr(key)}</a>`).join('')}</nav>
</header>
<main id="main"></main>
<footer>
  <p class="links"><a href="${home}">${tr('app.all_games')}</a> <a href="${about}">${tr('app.about_this_camp')}</a> ${translations
    .map(({ lang, name, href }) => `<a href="${href}" hreflang="${lang}" lang="${lang}">${name}</a>`)
    .join(' ')}</p>
  <p>${tr('app.credits')}</p>
</footer>`;
}
