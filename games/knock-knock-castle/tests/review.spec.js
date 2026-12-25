/** Problems that test players found. Each test keeps one of them away. */
import { expect, openGame, test } from '../../../tests/browser/watch.js';
import story from '../src/data/story.json' with { type: 'json' };

const ADDRESS = '/knock-knock-castle/play/';
const find = (wanted) => {
  for (const [door, { seiten }] of story.doors.entries()) {
    const index = seiten.findIndex(wanted);
    if (index >= 0) return `#t${door + 1}-${index}`;
  }
};

/** Opens the game with a saved state. `finished` lists the doors with a star. */
async function open(page, { finished = [], mice = 0, intro = 1, hash = '' } = {}) {
  await page.addInitScript(
    ([finished, mice, intro]) => {
      const fill = (list) => Object.fromEntries(list.map((door) => [door, 1]));
      const set = { t: 1, stimme: true, ton: false, musik: false, figuren: 'helden', modus: 'tag', name: '', wach: 0 };
      const maus = fill(Array.from({ length: mice }, (_, index) => index + 1));
      const stand = { t: 0, k: 0, ts: 0 };
      localStorage.setItem(
        'burg-klopfklopf',
        JSON.stringify({ v: 1, held: 'blitz', set, tage: fill(finished), maus, stand, rekord: 0, intro, neu: 0 }),
      );
    },
    [finished, mice, intro],
  );
  await openGame(page, ADDRESS + hash);
}
async function solveSum(page) {
  const [a, b] = (await page.locator('.kasten p').innerText()).match(/\d+/g).map(Number);
  for (const digit of String(a * b)) await page.locator(`[data-x="${digit}"]`).click();
}

test('grown-ups who look at the settings first do not skip the story', async ({ page }) => {
  await open(page, { intro: 0 });
  await page.locator('#eltern').click();
  await solveSum(page);
  await expect(page.locator('.tagliste button').first()).toHaveText('Open');
  await page.locator('.oben .rund').click();
  await expect(page.locator('#stimme')).toBeVisible();
});

test('a child with stars never goes back to the opening story', async ({ page }) => {
  await open(page, { intro: 0, finished: [1, 2] });
  await page.locator('#los').click();
  await expect(page.locator('.tplatz.dran')).toHaveAttribute('data-t', '3');
});

test('the big monster itself can be hit', async ({ page }) => {
  await open(page, { hash: find((entry) => entry.t === 'hau') });
  await page.locator('#hau').waitFor();
  const filled = () => page.locator('.balken i').evaluate((bar) => Number(bar.style.getPropertyValue('--p')));
  expect(await filled()).toBe(0);
  await page.locator('.sag .haupt').click({ force: true });
  expect(await filled()).toBeGreaterThan(0);
});

test('when every move must be a hit, empty squares have no dots', async ({ page }) => {
  await open(page, { hash: find((entry) => entry.kette) });
  await expect(page.locator('.brett .hau').first()).toBeVisible();
  await expect(page.locator('.brett .da')).toHaveCount(0);
});

test('Splat Alert offers only characters that the child knows, and a hand helps', async ({ page }) => {
  await open(page, { finished: [1, 2, 3, 4, 5], mice: 5 });
  await page.locator('#los').click();
  await page.locator('.geheim.auf').click({ force: true });
  await expect(page.locator('.karte')).toHaveCount(3);
  await page.locator('.karte[data-c="R"]').click({ force: true });
  await expect(page.locator('.brett .haendchen')).toBeVisible({ timeout: 8000 });
});

test('Splat Alert does not praise a child who caught nothing', async ({ page }) => {
  await page.clock.install();
  await open(page, { finished: [1, 2, 3, 4, 5], mice: 5 });
  await page.locator('#los').click();
  await page.locator('.geheim.auf').click({ force: true });
  await page.clock.runFor(2000);
  await page.locator('.karte[data-c="R"]').click({ force: true });
  await page.clock.runFor(1000);
  await expect(page.locator('#punkte')).toHaveText('0');
  await page.clock.runFor(61_000);
  await expect(page.locator('.sag .blase')).toContainText('The Splats were faster');
});

test('playing a door again brings no new star, and says so', async ({ page }) => {
  await open(page, { finished: [1, 2, 3], hash: `#t1-${story.doors[0].seiten.length - 1}` });
  for (let step = 0; step < 4 && !(await page.locator('#st').isVisible()); step++) {
    await page.locator('.weiter, #st').first().waitFor();
    if (await page.locator('#st').isVisible()) break;
    await page.waitForTimeout(1100);
    await page.locator('.weiter').click({ force: true });
    await page.waitForTimeout(700);
  }
  await expect(page.locator('.sag .blase')).toHaveText('You did it!');
});

test('a pawn that walks when it must hit says why that was wrong', async ({ page }) => {
  await open(page, { hash: find((entry) => entry.schraeg) });
  const squares = page.locator('.brett .f');
  const pawn = await page.locator('.brett .fg.gut').evaluate((piece) => ({
    x: Number(piece.style.getPropertyValue('--x')),
    y: Number(piece.style.getPropertyValue('--y')),
  }));
  await squares.nth((pawn.y - 1) * 3 + pawn.x).click({ force: true });
  await expect(page.locator('.spielseite .blase')).toContainText('Straight is only for walking');
});

test('the lock for grown-ups takes the keyboard and allows a second try', async ({ page }) => {
  await open(page);
  await page.locator('#eltern').click();
  await page.keyboard.type('11');
  await expect(page.locator('.nochmal')).toHaveText('Not quite. Try again!');
  await expect(page.locator('.zahl')).toHaveText('_ _');
  const [a, b] = (await page.locator('.kasten p').innerText()).match(/\d+/g).map(Number);
  await page.keyboard.type(String(a * b));
  await expect(page.locator('.tagliste')).toBeVisible();
});

test('Escape closes the lock for grown-ups', async ({ page }) => {
  await open(page);
  await page.locator('#eltern').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.tor')).toHaveCount(0);
});

test('no door on the map covers another door or its number', async ({ page }) => {
  await open(page);
  await page.locator('#los').click();
  await page.locator('.tplatz').first().waitFor();
  const { covered, hidden } = await page.evaluate(() => {
    const doors = [...document.querySelectorAll('.tplatz')];
    const boxes = doors.map((door) => ({ t: door.dataset.t, box: door.getBoundingClientRect() }));
    const touch = ({ box: a }, { box: b }) =>
      a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const pairs = boxes.flatMap((a, i) => boxes.slice(i + 1).map((b) => [a, b]));
    return {
      covered: pairs.filter(([a, b]) => touch(a, b)).map(([a, b]) => `${a.t} and ${b.t}`),
      hidden: doors
        .filter((door) => {
          door.scrollIntoView({ block: 'center' });
          const box = door.querySelector('.nr').getBoundingClientRect();
          return document.elementFromPoint(box.left + box.width / 2, box.top + 5)?.closest('.tplatz') !== door;
        })
        .map((door) => door.dataset.t),
    };
  });
  expect(covered).toEqual([]);
  expect(hidden).toEqual([]);
});
