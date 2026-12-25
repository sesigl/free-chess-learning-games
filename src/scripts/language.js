// Chooses the language of the start page and remembers the choice of the visitor.
//
// Only `/` chooses, because this address does not name a language. All other addresses show what they promise:
// search engines and shared links depend on that. The page loads this file before it draws anything, so nobody sees
// the wrong language first. It is a classic script without imports: the browser gets it exactly as it is here.
(() => {
  const KEY = 'chess-hub-language';

  // Language switches exist on the pages and inside the games. All of them are links with `hreflang`.
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[hreflang]');
    if (!link) return;
    try {
      localStorage.setItem(KEY, link.hreflang);
    } catch {
      // Storage can be blocked. Then the browser decides again next time.
    }
  });

  // Somebody who comes from another page of this website already reads in a language.
  if (location.pathname !== '/' || document.referrer.startsWith(`${location.origin}/`)) return;

  const pages = {};
  for (const { hreflang, href } of document.querySelectorAll('link[rel="alternate"][hreflang]'))
    if (hreflang !== 'x-default') pages[hreflang] = new URL(href).pathname;

  let chosen;
  try {
    chosen = localStorage.getItem(KEY);
  } catch {
    // See above.
  }
  const wishes = [chosen, ...(navigator.languages ?? [])].map((tag) => tag?.toLowerCase().split('-')[0]);
  const lang = wishes.find((code) => Object.hasOwn(pages, code));
  if (lang && lang !== document.documentElement.lang) location.replace(pages[lang] + location.search + location.hash);
})();
