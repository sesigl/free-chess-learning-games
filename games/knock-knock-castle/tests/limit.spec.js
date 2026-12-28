/** The daily limit: Pip announces the last door, the next door sleeps, and grown-ups can switch the limit off. */
import { expect, openGame, test } from '../../../tests/browser/watch.js';
import story from '../src/data/story.json' with { type: 'json' };

const ADDRESS = '/knock-knock-castle/play/';
const NOW = new Date(2027, 0, 15, 12).getTime();
const DAY = 24 * 60 * 60 * 1000;
const lastPage = (door) => story.doors[door - 1].seiten.length - 1;

/** Opens the game with finished doors: door → time. `set` changes the settings, `hash` opens a page of a door. */
async function open(page, tage, { set = {}, hash = '', mice = 0 } = {}) {
  await page.clock.setFixedTime(NOW);
  const save = {
    v: 1,
    held: 'blitz',
    set: { t: 1, stimme: true, ton: false, musik: false, figuren: 'helden', modus: 'tag', name: '', wach: 0, ...set },
    tage,
    maus: Object.fromEntries(Array.from({ length: mice }, (_, i) => [i + 1, 1])),
    stand: { t: 0, k: 0, ts: 0 },
    rekord: 0,
    intro: 1,
    neu: 0,
  };
  await page.addInitScript((value) => {
    if (!localStorage.getItem('burg-klopfklopf')) localStorage.setItem('burg-klopfklopf', JSON.stringify(value));
  }, save);
  await openGame(page, ADDRESS + hash);
}
const next = async (page) => {
  await page.locator('.weiter').waitFor();
  await page.waitForTimeout(1100); // The arrow ignores wild tapping at first
  await page.locator('.weiter').click({ force: true }); // It pulses, so it is never "stable"
};
const knock = (page, door) => page.locator(`.tplatz[data-t="${door}"]`).click({ force: true });
async function openGrownUps(page) {
  await page.locator('#gross').click();
  const [a, b] = (await page.locator('.kasten p').innerText()).match(/\d+/g).map(Number);
  for (const digit of String(a * b)) await page.locator(`[data-x="${digit}"]`).click();
}
const bubble = (page) => page.locator('.sag .blase');

test('after two doors, Pip says that one more is left, and says it only once', async ({ page }) => {
  await open(page, { 1: NOW }, { hash: `#t2-${lastPage(2)}` });
  await next(page);
  await expect(bubble(page)).toContainText(/One more door/, { timeout: 20_000 });
  await next(page);
  await expect(page.locator('.tplatz.dran')).toHaveAttribute('data-t', '3');
  await knock(page, 3);
  await expect(page.locator('.tuerseite')).toBeVisible();
});

test('after three doors, Pip falls asleep and the next door waits until tomorrow', async ({ page }) => {
  await open(page, { 1: NOW, 2: NOW }, { hash: `#t3-${lastPage(3)}` });
  await expect(bubble(page)).toContainText(/One more door/);
  await next(page);
  await expect(page.locator('.sag .ding')).toBeVisible();
  await next(page);
  await expect(bubble(page)).toContainText(/^Tomorrow/, { timeout: 20_000 });
  await page.locator('.unten .knopf').click();
  await expect(bubble(page)).toContainText(/Good night/);
  await next(page);
  await expect(page.locator('.tplatz[data-t="4"]')).toHaveAttribute('aria-label', /asleep until tomorrow/);
  await knock(page, 4);
  await expect(page.locator('.burg')).toBeVisible();

  // The next day, the door is awake.
  await page.clock.setFixedTime(NOW + DAY);
  await openGame(page, ADDRESS);
  await page.locator('#los').click();
  await expect(page.locator('.tplatz.dran')).toHaveAttribute('data-t', '4');
});

test('when the day is over, nothing can be played: no finished door, no secret game, no address', async ({ page }) => {
  await open(page, { 1: NOW, 2: NOW, 3: NOW }, { mice: 5, hash: '#t1-3' });
  await page.locator('#los').click();
  await expect(page.locator('.tplatz.dran')).toHaveCount(0);
  await expect(page.locator('.tplatz[data-t="1"]')).toHaveAttribute('aria-label', /asleep until tomorrow/);
  for (const place of ['.tplatz[data-t="1"]', '.tplatz[data-t="4"]', '.geheim.auf']) {
    await page.locator(place).click({ force: true });
    await expect(page.locator('.kartenblase')).toContainText(/asleep/);
    await expect(page.locator('.burg')).toBeVisible();
    await page.evaluate(() => document.querySelector('.kartenblase').remove());
  }

  // The next day, finished doors open again.
  await page.clock.setFixedTime(NOW + DAY);
  await knock(page, 1);
  await expect(page.locator('.tuerseite')).toBeVisible();
});

test('grown-ups who wake up the next door wake up the whole castle', async ({ page }) => {
  await open(page, { 1: NOW, 2: NOW, 3: NOW }, { set: { wach: 4 } });
  await page.locator('#los').click();
  await knock(page, 1);
  await expect(page.locator('.tuerseite')).toBeVisible();
});

test('the castle also sleeps when all 30 doors are finished', async ({ page }) => {
  const all = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i + 1, i < 27 ? NOW - DAY : NOW]));
  await open(page, all);
  await page.locator('#los').click();
  await knock(page, 30);
  await expect(page.locator('.kartenblase')).toContainText(/asleep/);
});

test('Pip also falls asleep when grown-ups opened the doors in another order', async ({ page }) => {
  await open(page, { 1: NOW, 2: NOW }, { hash: `#t7-${lastPage(7)}` });
  await next(page);
  await expect(bubble(page)).toContainText(/Good night/, { timeout: 20_000 });
  await next(page);
  // No "Tomorrow: …" about door 8, because door 3 is next
  await expect(page.locator('.tplatz[data-t="3"]')).toHaveAttribute('aria-label', /asleep until tomorrow/);
});

test('grown-ups switch the limit off, and the next door opens on the same day', async ({ page }) => {
  await open(page, { 1: NOW, 2: NOW, 3: NOW });
  await page.locator('#los').click();
  await expect(page.locator('.tplatz.dran')).toHaveCount(0);
  await openGrownUps(page);
  await expect(page.locator('[data-k="limit"][data-v="3"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-k="limit"][data-v="0"]').click();
  await expect(page.locator('[data-k="limit"][data-v="0"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.oben .rund').click();
  await expect(page.locator('.tplatz.dran')).toHaveAttribute('data-t', '4');
  await knock(page, 4);
  await expect(page.locator('.tuerseite')).toBeVisible();
});

test('without a limit, a door ends without an announcement', async ({ page }) => {
  await open(page, { 1: NOW, 2: NOW }, { set: { limit: 0 }, hash: `#t3-${lastPage(3)}` });
  await expect(page.locator('.sag .ding')).toBeVisible();
  await next(page);
  await expect(page.locator('.tplatz.dran')).toHaveAttribute('data-t', '4', { timeout: 20_000 });
});

test('with one door each day, Pip says so before the door', async ({ page }) => {
  await open(page, { 1: NOW - DAY }, { set: { limit: 1 } });
  await page.locator('#los').click();
  await knock(page, 2);
  await expect(bubble(page)).toContainText(/only one door/);
  await next(page);
  await expect(page.locator('.tuerseite')).toBeVisible();
});

test('a door that grown-ups woke up is announced as the last one', async ({ page }) => {
  await open(page, { 1: NOW, 2: NOW, 3: NOW });
  await page.locator('#los').click();
  await openGrownUps(page);
  await page.locator('#wecken').click();
  await knock(page, 4);
  await expect(bubble(page)).toContainText(/One more door/);
});
