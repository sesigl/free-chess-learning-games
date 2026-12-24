import settings from '../../site.config.js';
import { LANGUAGES } from '../kit/languages.js';
import { type Route, urlOf } from './routes.ts';
import { siteText } from './text.ts';

const website = (lang: Route['lang']) => ({
  '@type': 'WebSite',
  '@id': `${settings.url}/#website`,
  name: settings.name,
  url: urlOf({ kind: 'home', lang }),
  inLanguage: LANGUAGES[lang].locale,
});

const breadcrumbs = (items: { name: string; url: string }[]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url,
  })),
});

type GameRoute = Extract<Route, { kind: 'game' }>;

const gameNode = ({ game, lang }: GameRoute, image?: string) => {
  const text = game.text[lang];
  const url = urlOf({ kind: 'game', lang, game });
  return {
    '@type': ['VideoGame', 'LearningResource'],
    '@id': `${url}#game`,
    name: text.name,
    description: text.metaDescription,
    url,
    ...(image && { image }),
    inLanguage: LANGUAGES[lang].locale,
    isAccessibleForFree: true,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Any (web browser)',
    gamePlatform: 'Web browser',
    genre: 'Chess',
    playMode: 'SinglePlayer',
    learningResourceType: 'Game',
    educationalUse: 'Practice',
    teaches: game.teaches,
    typicalAgeRange: game.ages.to ? `${game.ages.from}-${game.ages.to}` : `${game.ages.from}-`,
    timeRequired: `PT${game.minutes}M`,
    datePublished: game.published,
    dateModified: game.updated,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    isPartOf: { '@id': `${settings.url}/#website` },
  };
};

const graph = (...nodes: object[]) => ({ '@context': 'https://schema.org', '@graph': nodes });

/** Structured data (JSON-LD) for the start page. */
export const homeData = (lang: Route['lang'], gameRoutes: GameRoute[]) =>
  graph(website(lang), {
    '@type': 'ItemList',
    name: siteText(lang).home.metaTitle,
    itemListElement: gameRoutes.map((route, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: urlOf(route),
      name: route.game.text[lang].name,
    })),
  });

/** Structured data for a game page. */
export const gameData = (route: GameRoute, image: string) =>
  graph(
    website(route.lang),
    gameNode(route, image),
    breadcrumbs([
      { name: siteText(route.lang).nav.home, url: urlOf({ kind: 'home', lang: route.lang }) },
      { name: route.game.text[route.lang].name, url: urlOf(route) },
    ]),
    {
      '@type': 'FAQPage',
      mainEntity: route.game.text[route.lang].faq.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    },
  );

/** Structured data for a guide. */
export const guideData = (
  route: Extract<Route, { kind: 'guide' }>,
  title: string,
  description: string,
  image: string,
) => {
  const parent = urlOf({ kind: 'game', lang: route.lang, game: route.game });
  return graph(
    website(route.lang),
    {
      '@type': ['Article', 'LearningResource'],
      headline: title,
      description,
      image,
      url: urlOf(route),
      inLanguage: LANGUAGES[route.lang].locale,
      isAccessibleForFree: true,
      datePublished: route.game.published,
      dateModified: route.game.updated,
      author: { '@type': 'Organization', name: settings.name, url: settings.url },
      isPartOf: { '@id': `${parent}#game` },
    },
    breadcrumbs([
      { name: siteText(route.lang).nav.home, url: urlOf({ kind: 'home', lang: route.lang }) },
      { name: route.game.text[route.lang].name, url: parent },
      { name: title, url: urlOf(route) },
    ]),
  );
};
