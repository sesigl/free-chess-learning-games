/**
 * All languages of the site. This file is the only place that lists them.
 *
 * - `path`: URL prefix. The default language has an empty prefix.
 * - `pieces`: letters for K, Q, R, B, N in written moves. `castle` is how castling is written.
 * - `locale`: used for dates, numbers and the Open Graph data.
 */
export const DEFAULT_LANGUAGE = 'en';

export const LANGUAGES = {
  en: {
    name: 'English',
    path: '',
    locale: 'en-US',
    ogLocale: 'en_US',
    pieces: { K: 'K', Q: 'Q', R: 'R', B: 'B', N: 'N' },
    castle: 'O-O',
  },
  de: {
    name: 'Deutsch',
    path: 'de',
    locale: 'de-DE',
    ogLocale: 'de_DE',
    pieces: { K: 'K', Q: 'D', R: 'T', B: 'L', N: 'S' },
    castle: '0-0',
  },
};

export const LANGUAGE_CODES = Object.keys(LANGUAGES);
