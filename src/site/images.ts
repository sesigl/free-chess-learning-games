const files = import.meta.glob<string>(['/games/*/site/og-*.jpg', '/src/assets/og-*.jpg'], {
  eager: true,
  import: 'default',
  query: '?url',
});

/** Preview picture for social networks. `npm run og` creates the files. */
export const ogImage = (game: string | null, lang: string): string | undefined =>
  files[game ? `/games/${game}/site/og-${lang}.jpg` : `/src/assets/og-${lang}.jpg`];
