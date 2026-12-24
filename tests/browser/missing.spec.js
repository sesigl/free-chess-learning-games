import { expect, test } from '@playwright/test';

/** For some seconds after a deployment, a Cloudflare location can miss a new file. The player must not notice much. */
const PAGE = '/london-system-training-camp/play/';
const gone = { status: 404, contentType: 'text/html', body: 'missing' };

for (const [name, files] of Object.entries({ code: '**/_astro/main.*.js', style: '**/_astro/style*.css' })) {
  test(`a missing ${name} file heals with one reload`, async ({ page }) => {
    let count = 0;
    await page.route(files, (route) => (count++ ? route.continue() : route.fulfill(gone)));
    await page.goto(PAGE);
    await expect(page.locator('[data-failed]')).toHaveCount(1);
    await expect(page.locator('[data-ready]')).toHaveCount(1, { timeout: 15_000 });
  });
}

test('a file that stays away shows a button and no endless reload', async ({ page }) => {
  let loads = 0;
  page.on('load', () => loads++);
  await page.route('**/_astro/main.*.js', (route) => route.fulfill(gone));
  await page.goto(PAGE);
  await expect.poll(() => loads, { timeout: 10_000 }).toBe(2);
  await page.waitForTimeout(3500);
  expect(loads).toBe(2);
  await expect(page.locator('[data-when=failed] a')).toBeVisible();
});
