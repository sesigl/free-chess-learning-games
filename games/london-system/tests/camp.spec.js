import { expect, openGame, test } from '../../../tests/browser/watch.js';

const ADDRESSES = { en: '/london-system-training-camp/play/', de: '/de/london-system-trainingscamp/spielen/' };
const VIEWS = [
  'start',
  'coach',
  'antworten',
  'varianten',
  'taktik',
  'sparring',
  'wissen',
  'partien',
  'merkblatt',
  'a-f10',
  'v-v1',
  'k-6',
];

for (const [lang, address] of Object.entries(ADDRESSES)) {
  test(`${lang}: all views open`, async ({ page }) => {
    await openGame(page, address);
    for (const view of VIEWS) {
      await page.evaluate((hash) => {
        location.hash = hash;
      }, view);
      await page.waitForTimeout(150);
      const text = await page.locator('main').innerText();
      expect(text.length, view).toBeGreaterThan(80);
      expect(text, view).not.toMatch(/undefined|\[object|\{\d\}|NaN/);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
