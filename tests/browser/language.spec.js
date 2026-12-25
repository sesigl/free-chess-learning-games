import { expect, test } from './watch.js';

/** `locale` is the language of the browser. */
const cases = [
  { name: 'German browser', locale: 'de-AT', address: '/', lang: 'de' },
  { name: 'English browser', locale: 'en-GB', address: '/', lang: 'en' },
  { name: 'browser with a language that the website does not have', locale: 'fr-FR', address: '/', lang: 'en' },
  { name: 'German browser, shared English link', locale: 'de-DE', address: '/knock-knock-castle/', lang: 'en' },
  { name: 'English browser, shared German link', locale: 'en-US', address: '/de/', lang: 'de' },
];

for (const { name, locale, address, lang } of cases)
  test.describe(name, () => {
    test.use({ locale });
    test(`${name}: ${address} opens in "${lang}"`, async ({ page }) => {
      await page.goto(address);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
    });
  });

test.describe('own choice', () => {
  test.use({ locale: 'de-DE' });

  test('the language switch wins over the browser, also on the next visit', async ({ page, context }) => {
    await page.goto('/?from=test#next');
    await expect(page).toHaveURL(/\/de\/\?from=test#next$/);
    await page.locator('.languages a').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    const later = await context.newPage();
    await later.goto('/');
    await expect(later.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('the way back leaves the website', async ({ page }) => {
    await page.goto('/privacy/');
    await page.evaluate(() => {
      const link = document.createElement('a');
      link.href = '/';
      link.referrerPolicy = 'no-referrer';
      document.body.append(link);
      link.click();
    });
    await expect(page).toHaveURL(/\/de\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/privacy\/$/);
  });
});

test('a switch inside a game is remembered', async ({ page }) => {
  await page.goto('/london-system-training-camp/play/');
  await page.locator('a[hreflang=de]').first().click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await page.goto('/');
  await expect(page).toHaveURL(/\/de\/$/);
});
