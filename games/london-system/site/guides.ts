import type { Guide } from '../../../src/site/games.ts';

/**
 * One page for each group of replies. `group` is the `g` value in `src/data/responses.json`.
 * `first` are the positions that the title promises. They come before the others.
 */
export const guides: (Guide & { group: number; first?: string[] })[] = [
  { group: 1, key: 'first-moves', slug: { en: 'black-first-moves', de: 'erster-zug-von-schwarz' } },
  { group: 2, key: 'second-moves', slug: { en: 'replies-to-bf4', de: 'antworten-auf-lf4' } },
  { group: 3, key: 'nc6', slug: { en: 'against-nc6', de: 'gegen-sc6' } },
  { group: 4, key: 'bf5-bg4', slug: { en: 'against-bf5-and-bg4', de: 'gegen-lf5-und-lg4' } },
  { group: 5, key: 'e6-bd6', slug: { en: 'against-e6-and-bd6', de: 'gegen-e6-und-ld6' } },
  {
    group: 6,
    key: 'c5-qb6',
    slug: { en: 'against-c5-and-qb6', de: 'gegen-c5-und-db6' },
    first: ['f10', 'f08', 'f09'],
  },
  {
    group: 7,
    key: 'kings-indian',
    slug: { en: 'against-kings-indian-and-dutch', de: 'gegen-koenigsindisch-und-hollaendisch' },
  },
  { group: 8, key: 'englund-gambit', slug: { en: 'against-the-englund-gambit', de: 'gegen-das-englund-gambit' } },
  { group: 9, key: 'bishop-hunt', slug: { en: 'when-black-hunts-your-bishop', de: 'wenn-schwarz-den-laeufer-jagt' } },
  { group: 10, key: 'middlegame', slug: { en: 'middlegame-plans', de: 'plaene-im-mittelspiel' } },
];
