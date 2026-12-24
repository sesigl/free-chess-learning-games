import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './watch.js';

const PAGES = {
  'start page': '/',
  'start page in German': '/de/',
  'castle page': '/knock-knock-castle/',
  'camp page in German': '/de/london-system-trainingscamp/',
  guide: '/london-system-training-camp/against-c5-and-qb6/',
  privacy: '/privacy/',
};

for (const [name, address] of Object.entries(PAGES)) {
  test(`${name}: accessible and not wider than the screen`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(address);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(' | ')}`)).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('the knight hops to a game and the card opens', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(2600);
  await page.locator('.chess-table [data-square=c6]').dispatchEvent('click');
  const card = page.locator('[data-card="knock-knock-castle"]');
  await expect(card).toBeVisible();
  await expect(page.locator('.hint')).toContainText('c5');
  await card.getByRole('link', { name: 'Play' }).click();
  await expect(page).toHaveURL(/\/knock-knock-castle\/play\/$/);
});

test('the board works with the keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('.chess-table [data-square=e3]').focus();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('.chess-table [data-square=e4]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.hint')).toContainText('e4');
});

test('somebody opens the castle door after three knocks', async ({ page }) => {
  await page.goto('/');
  const knocker = page.locator('knock-door .knocker');
  await knocker.scrollIntoViewIfNeeded();
  for (let i = 0; i < 3; i++) await knocker.click();
  await expect(page.locator('knock-door .speech')).toContainText('Pip');
});

test('the sample position knows good and bad moves', async ({ page }) => {
  await page.goto('/');
  const square = (name) => page.locator(`try-move [data-square=${name}]`);
  await square('d1').click();
  await square('d3').click();
  await expect(page.locator('try-move .bubble')).toContainText('Qd3');
  await page.locator('try-move [data-again]').click();
  await square('d1').click();
  await square('b3').click();
  await expect(page.locator('try-move')).toHaveClass(/good/);
});

test('every page has a way to the same page in the other language', async ({ page }) => {
  await page.goto('/knock-knock-castle/');
  await page.getByRole('link', { name: 'Deutsch' }).click();
  await expect(page).toHaveURL(/\/de\/burg-klopfklopf\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
});

test('unknown addresses show the 404 page', async ({ browser, baseURL }) => {
  const page = await browser.newPage();
  const answer = await page.goto(`${baseURL}/does-not-exist/`);
  expect(answer.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Back to the games' })).toBeVisible();
  await page.close();
});
