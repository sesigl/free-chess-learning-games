import { expect, openGame, test } from '../../../tests/browser/watch.js';
import { playDoor } from './robot-child.js';

const ADDRESSES = { en: '/knock-knock-castle/play/', de: '/de/burg-klopfklopf/spielen/' };
/** DOORS="1 2 3" or DOORS=all plays more doors. One door takes about 30 seconds. */
const chosen = process.env.DOORS ?? '1';
const doors =
  chosen === 'all' ? Array.from({ length: 30 }, (_, index) => index + 1) : chosen.split(/[\s,]+/).map(Number);

for (const [lang, address] of Object.entries(ADDRESSES)) {
  test(`${lang}: title, map and page for grown-ups`, async ({ page }) => {
    await openGame(page, address);
    await page.locator('#stimme').click();
    await page.locator('#heim').click();
    await expect(page.locator('.burg')).toBeVisible();
    await page.locator('#gross').click();
    const [a, b] = (await page.locator('.kasten p').innerText()).match(/\d+/g).map(Number);
    await page.locator(`[data-x="${a * b}"]`).click();
    await expect(page.locator('.links a').first()).toBeVisible();
    expect(await page.locator('#buehne').innerText()).not.toMatch(/undefined|\[object|\{\d\}/);
  });

  for (const door of doors) {
    test(`${lang}: a child plays door ${door}`, async ({ page }) => {
      test.setTimeout(150_000);
      await playDoor(page, address, door);
      const stars = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('burg-klopfklopf')).tage));
      expect(stars).toEqual([String(door)]);
    });
  }
}
