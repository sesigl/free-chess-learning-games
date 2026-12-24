import AxeBuilder from '@axe-core/playwright';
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

  test(`${lang}: the views are accessible`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openGame(page, address);
    for (const view of [...VIEWS, 'u-1-1', 'u-1-3', 'p-A']) {
      await page.evaluate((hash) => {
        location.hash = hash;
      }, view);
      await page.waitForTimeout(150);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.map((v) => `${view}: ${v.id} ${v.nodes.map((n) => n.target).join(', ')}`),
        view,
      ).toEqual([]);
    }
  });

  test(`${lang}: a solved reply switches a window on`, async ({ page }) => {
    await openGame(page, `${address}#a-a04`);
    await expect(page.locator('.lights b')).toHaveText('0');
    await page.locator('#sk').click();
    await page.locator('[data-s=d4]').click();
    await page.locator('[data-s=e5]').click();
    await expect(page.locator('.won')).toBeVisible();
    await expect(page.locator('.lights b')).toHaveText('1');
    await page.reload();
    await page.evaluate(() => {
      location.hash = 'start';
    });
    await expect(page.locator('.win.on')).toHaveCount(1);
    await expect(page.locator('.win[data-id=a04]')).toHaveClass(/on/);
  });
}
