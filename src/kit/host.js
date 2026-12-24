/** What a game knows about the website around it. The play page sets this before the game starts. */
let host = { lang: 'en', home: '/', about: '/', translations: [] };

export const setHost = (value) => {
  host = value;
};

/** @returns {{lang: string, home: string, about: string, translations: {lang: string, name: string, href: string}[]}} */
export const getHost = () => host;
