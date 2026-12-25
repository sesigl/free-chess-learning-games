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

/** A real tap or click in the middle of a picture. The figures sway, so do not wait until they stand still. */
async function tapFigure(page, figure) {
  const box = await figure.locator('img').first().boundingBox();
  const middle = [box.x + box.width / 2, box.y + box.height / 2];
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.touchscreen.tap(...middle);
  else await page.mouse.click(...middle);
}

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

test('a tap on the castle: the knight hops there and the card opens', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(2600);
  // A real tap, not `dispatchEvent`: once an invisible plane lay above the far half of the board and caught all taps.
  await tapFigure(page, page.locator('.chess-table .world[data-game="knock-knock-castle"] .standee').first());
  const card = page.locator('[data-card="knock-knock-castle"]');
  await expect(card).toBeVisible();
  await expect(page.locator('.hint')).toContainText('c5');
  await card.getByRole('link', { name: 'Play' }).click();
  await expect(page).toHaveURL(/\/knock-knock-castle\/play\/$/);
});

test('every figure on the board reacts to a tap in its middle', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(2600);
  const covered = await page.evaluate(() =>
    [...document.querySelectorAll('.chess-table .world .standee')]
      .filter((figure) => {
        const { left, top, width, height } = figure.querySelector('img').getBoundingClientRect();
        if (top + height / 2 > innerHeight) return false; // Below the edge of the screen
        const hit = document.elementFromPoint(left + width / 2, top + height / 2);
        return !hit?.closest('.world');
      })
      .map((figure) => figure.querySelector('img').src),
  );
  expect(covered).toEqual([]);
});

test('a tap on the scene of a game page starts the game', async ({ page }) => {
  await page.goto('/knock-knock-castle/');
  await page.waitForTimeout(2600);
  await tapFigure(page, page.locator('pop-up .standee').first());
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

test('the sample positions answer good and bad moves', async ({ page }) => {
  await page.goto('/');
  const square = (name) => page.locator(`try-move [data-square=${name}]`);
  const bubble = page.locator('try-move .bubble');
  await square('d1').click();
  await square('d3').click();
  await expect(bubble).toContainText('Qd3');
  // After a wrong move, a tap on the board starts the next try.
  await square('d1').click();
  await square('b3').click();
  await expect(page.locator('try-move')).toHaveClass(/good/);
  await expect(page.locator('try-move .lights .lit')).toHaveCount(1);
  await page.locator('try-move [data-next]').click();
  await expect(page.locator('try-move')).not.toHaveClass(/good/);
  await expect(square('e1')).toBeFocused();
});

test('pieces of the sample position can be dragged', async ({ page }, { project }) => {
  test.skip(project.name === 'phone', 'On a touch screen, a swipe over the board scrolls the page');
  await page.goto('/');
  await page.locator('try-move').scrollIntoViewIfNeeded();
  const middle = async (name) => {
    const box = await page.locator(`try-move [data-square=${name}]`).boundingBox();
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  await page.mouse.move(...(await middle('d1')));
  await page.mouse.down();
  await page.mouse.move(...(await middle('b3')), { steps: 6 });
  await page.mouse.up();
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
  expect(await page.locator('section').first().getAttribute('lang')).toBe('en');
  await page.goto(`${baseURL}/de/gibt-es-nicht/`);
  await expect(page.locator('section').first()).toHaveAttribute('lang', 'de');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await page.close();
});

test('films on the game page play one after another and can be stopped', async ({ page }) => {
  await page.goto('/knock-knock-castle/');
  const strip = page.locator('film-strip');
  await strip.scrollIntoViewIfNeeded();
  const first = strip.locator('.film').first();
  await first.locator('button').scrollIntoViewIfNeeded();
  await expect.poll(() => first.locator('video').evaluate((video) => video.currentTime)).toBeGreaterThan(0.2);
  // The film must cover the still picture. A video without style lies below it, and nobody sees it move.
  const layers = await first.evaluate((film) => {
    const box = film.getBoundingClientRect();
    const video = film.querySelector('video').getBoundingClientRect();
    const middle = [box.left + box.width / 2, box.top + box.height / 2];
    const names = document.elementsFromPoint(...middle).map((element) => element.localName);
    return { wider: Math.round(video.width - box.width), order: names.filter((name) => /^(img|video)$/.test(name)) };
  });
  expect(layers.order).toEqual(['video', 'img']);
  expect(layers.wider).toBeLessThanOrEqual(0);
  await expect(first.locator('button')).toHaveAttribute('aria-pressed', 'true');
  await first.locator('button').click();
  await expect(first.locator('button')).toHaveAttribute('aria-pressed', 'false');
  expect(await strip.locator('[aria-pressed="true"]').count()).toBe(0);
});

test('doors on the game page open and tell what is behind them', async ({ page }) => {
  await page.goto('/de/burg-klopfklopf/');
  const door = page.locator('[data-door="4"]');
  await door.click();
  await expect(door).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#door-4')).toBeVisible();
  await expect(page.locator('.note:visible')).toHaveCount(1);
});

test('guide pages hide the answer until the reader asks for it', async ({ page }) => {
  await page.goto('/london-system-training-camp/against-nc6/');
  const answer = page.locator('.answer').first();
  await expect(answer.locator('p').first()).toBeHidden();
  await answer.locator('summary').click();
  await expect(answer.locator('p').first()).toBeVisible();
  await page.locator('.contents button').click();
  await expect(page.locator('.answer:not([open])')).toHaveCount(0);
});
