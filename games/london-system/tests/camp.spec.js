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

test('a player who already sees the move may play it before the question is answered', async ({ page }) => {
  await openGame(page, `${ADDRESSES.en}#a-a01`);
  await page.locator('[data-s=c1]').click();
  await page.locator('[data-s=f4]').click();
  await expect(page.locator('.won')).toBeVisible();
  await expect(page.locator('#log')).not.toContainText('Not the bishop');
});

test('the next quiz question is on the screen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openGame(page, `${ADDRESSES.en}#u-1-3`);
  await page.locator('.opts button').first().click();
  await page.locator('#n').click();
  await expect(page.locator('.opts button').first()).toBeEnabled();
  await expect(page.locator('.stick h2')).toBeInViewport();
  await expect(page.locator('.opts button').last()).toBeInViewport();
});

test('sparring explains a draw by repetition', async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem(
      'london-spar',
      JSON.stringify({ id: 'frei', h: 'd4 Nf6 Nf3 Ng8 Ng1 Nf6 Nf3 Ng8', level: 0 }),
    ),
  );
  await openGame(page, `${ADDRESSES.en}#sparring`);
  await page.locator('[data-s=f3]').click();
  await page.locator('[data-s=g1]').click();
  await expect(page.locator('#end')).toContainText('third time', { timeout: 20_000 });
});
