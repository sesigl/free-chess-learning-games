/** Settings of the website. Change the address here when you connect your own domain. */
export default {
  url: 'https://chess.sebastiansigl.com',
  name: 'Free Chess Learning Games',
  repository: 'https://github.com/sesigl/free-chess-learning-games',
  /** Cloudflare Pages project that `npm run deploy` publishes to. */
  cloudflareProject: 'free-chess-learning-games',
  /**
   * Person or company that runs the website, for example
   * `{ name: '…', address: ['Street 1', '12345 City'], country: 'DE', email: '…' }`.
   * When it is set, the imprint page exists in every language and the footer links to it.
   * These details are public on purpose: the owner publishes the same imprint on sebastiansigl.com.
   */
  operator: {
    name: 'Sebastian Sigl',
    address: ['Roquettestr. 34', '01157 Dresden'],
    country: 'DE',
    email: 'support@sebastiansigl.com',
  },
};
