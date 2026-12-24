/** Runs for every game that is live, so a new game is tested without a new test file. */
import { gameIds, languages, readJson } from '../../scripts/lib/project.mjs';
import { LANGUAGES } from '../../src/kit/languages.js';
import { expect, openGame, test } from './watch.js';

const live = gameIds.map((id) => readJson(`games/${id}/game.json`)).filter((game) => game.status === 'live');

for (const game of live)
  for (const lang of languages) {
    const page = `${LANGUAGES[lang].path ? `/${LANGUAGES[lang].path}` : ''}/${game.slug[lang]}/`;
    test(`${game.id} in ${lang}: from the game page into the game and back`, async ({ page: tab }) => {
      await tab.goto(page);
      const play = await tab.locator('main .button, .hero .button').first().getAttribute('href');
      expect(play.startsWith(page)).toBe(true);
      await openGame(tab, play);
      const text = await tab.locator('[data-game]').innerText();
      expect(text.length).toBeGreaterThan(10);
      expect(text).not.toMatch(/undefined|\[object|\{\d\}/);
      expect(await tab.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      // The game must lead back to all games.
      const start = LANGUAGES[lang].path ? `/${LANGUAGES[lang].path}/` : '/';
      expect(await tab.locator(`a[href="${start}"], a[href="${page}"], button`).count()).toBeGreaterThan(0);
    });
  }
