import { expect, openGame, test } from '../../../tests/browser/watch.js';
import story from '../src/data/story.json' with { type: 'json' };
import { playDoor, playPage } from './robot-child.js';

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
    for (const digit of String(a * b)) await page.locator(`[data-x="${digit}"]`).click();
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

test('with all doors open, no door looks closed', async ({ page }) => {
  await page.addInitScript(() => {
    const set = { t: 1, stimme: true, ton: false, musik: false, figuren: 'helden', modus: 'frei', name: '', wach: 0 };
    const stand = { t: 0, k: 0, ts: 0 };
    localStorage.setItem(
      'burg-klopfklopf',
      JSON.stringify({ v: 1, held: 'blitz', set, tage: {}, maus: {}, stand, rekord: 0, intro: 1, neu: 0 }),
    );
  });
  await openGame(page, ADDRESSES.en);
  await page.locator('#los').click();
  await expect(page.locator('.tplatz')).toHaveCount(30);
  await expect(page.locator('.tplatz.zu')).toHaveCount(0);
  await expect(page.locator('.tplatz[data-t="30"]')).toHaveAttribute('aria-label', /open/);
});

test('after a mistake, the bubble tells the reason', async ({ page }) => {
  await openGame(page, `${ADDRESSES.en}#t3-3`);
  const board = page.locator('.brett');
  await expect(board).toBeVisible();
  await page.waitForTimeout(900);
  const { x, y, width } = await board.boundingBox();
  await page.mouse.click(x + width / 10, y + width / 10);
  await expect(page.locator('.blase.grund')).toContainText(/slanty/);
});

/** The first page of every kind of story page and puzzle. */
const kinds = new Map();
for (const [door, { seiten }] of story.doors.entries())
  for (const [index, { t, art, was }] of seiten.entries()) {
    const kind = [t, art, was].filter(Boolean).join(' ');
    if (!kinds.has(kind)) kinds.set(kind, { door: door + 1, index });
  }

for (const [kind, { door, index }] of kinds) {
  test(`a child finishes a page of the kind "${kind}" (door ${door})`, async ({ page }, { project }) => {
    test.skip(project.name !== 'phone', 'One screen size is enough for the rules of a page');
    test.setTimeout(90_000);
    await playPage(page, ADDRESSES.en, door, index);
  });
}
