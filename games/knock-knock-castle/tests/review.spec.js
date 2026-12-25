/** Problems that test players found. Each test keeps one of them away. */
import { expect, openGame, test } from '../../../tests/browser/watch.js';
import english from '../locales/en/story.json' with { type: 'json' };
import story from '../src/data/story.json' with { type: 'json' };

const line = (key) => english[key];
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

test('a closed door on the map also answers with text', async ({ page }) => {
  await open(page);
  await page.locator('#los').click();
  await page.locator('.tplatz[data-t="4"]').click({ force: true });
  await expect(page.locator('.kartenblase')).toHaveText(line('x.zu.0'));
});

test('grown-ups can go on in a door that they opened from the list', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('burg-klopfklopf'));
    state.stand = { t: 28, k: 2, ts: 1 };
    localStorage.setItem('later', JSON.stringify(state));
  });
  await page.addInitScript(() => localStorage.setItem('burg-klopfklopf', localStorage.getItem('later')));
  await page.reload();
  await page.locator('#eltern').click();
  await solveSum(page);
  await page.locator('.tagliste [data-t="28"]').click();
  await expect(page.locator('#ja')).toBeVisible();
});

test('Splat hunt: an empty square gets an answer, and new Splats have a name', async ({ page }) => {
  await open(page, { hash: find((entry) => entry.t === 'alarm') });
  await page.locator('.brett .fg.boes').first().waitFor();
  const squares = page.locator('.brett .f');
  await expect(page.locator('.brett .f[aria-label*="Splat"]')).toHaveCount(
    await page.locator('.brett .fg.boes').count(),
  );
  const free = await squares.evaluateAll((all) => all.findIndex((square) => !square.ariaLabel.includes(':')));
  await squares.nth(free).click({ force: true });
  await expect(page.locator('.spielseite .blase')).toContainText('There is no Splat there');
});

test('a rook in front of a wall says that something is in the way, not "too slanty"', async ({ page }) => {
  const hash = find((entry) => entry.t === 'schach' && /R[^|]*#/.test(entry.brett));
  await open(page, { hash });
  const square = await page.locator('.brett').evaluate((element) => {
    const at = (piece) => [piece.style.getPropertyValue('--x'), piece.style.getPropertyValue('--y')].map(Number);
    const [x, y] = at(element.querySelector('.fg.gut'));
    const wall = [...element.querySelectorAll('.fg.klein')].map(at).find(([a, b]) => b === y && a > x);
    return wall[1] * Number(element.style.getPropertyValue('--w')) + wall[0];
  });
  await page.locator('.brett .f').nth(square).click({ force: true });
  await expect(page.locator('.spielseite .blase')).toContainText('Something is in my way');
});

test('a red square has no friendly dot', async ({ page }) => {
  await open(page, { hash: find((entry) => entry.t === 'schach' && entry.zeig) });
  await page.locator('.brett .f.rot').first().waitFor();
  const dots = await page
    .locator('.brett .f.rot')
    .evaluateAll((squares) => squares.map((square) => getComputedStyle(square, '::after').display));
  expect(new Set(dots)).not.toContain('block');
  expect(await page.locator('.brett .f.da:not(.rot)').count()).toBeGreaterThan(0);
});

test('the map shows a new secret door once', async ({ page }) => {
  await open(page, { finished: [1, 2, 3, 4, 5, 6, 7], mice: 5 });
  await page.locator('#los').click();
  await expect(page.locator('.kartenblase')).toHaveText(line('x.geheim.0'), { timeout: 8000 });
  await expect(page.locator('.geheim.auf')).toBeInViewport();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('burg-klopfklopf')).geheim)).toEqual({ 5: 1 });
});

test('after a funny choice, the character and the thing are on the stage', async ({ page }) => {
  await open(page, { hash: find((entry) => entry.t === 'wahl' && entry.frei) });
  await page.locator('.karte').nth(1).click({ force: true });
  await expect(page.locator('.fig.akteur img')).toHaveAttribute('src', /rumms\b(?!_fest)/, { timeout: 5000 });
  await expect(page.locator('.fig.requisit')).toHaveCount(1);
  await page.locator('.weiter').waitFor();
});

test('the first square to tap really glows, as the text says', async ({ page }) => {
  await open(page, { hash: find((entry) => entry.leuchtet) });
  const background = (which) =>
    page
      .locator(which)
      .first()
      .evaluate((square) => getComputedStyle(square).backgroundColor);
  await page.locator('.brett .f.da').waitFor();
  expect(await background('.brett .f.da')).not.toBe(await background('.brett .f:not(.da):not(.d)'));
  expect(await background('.brett .f.da')).not.toBe(await background('.brett .f.d:not(.da)'));
});

test('tapping the star does not hold the child at the end of a door', async ({ page }) => {
  await open(page, { finished: [1, 2], hash: `#t3-${story.doors[2].seiten.length - 1}` });
  await page.locator('.weiter').waitFor();
  await page.waitForTimeout(1100);
  await page.locator('.weiter').click({ force: true });
  await page.locator('#st').waitFor();
  const start = Date.now();
  while (Date.now() - start < 12_000) {
    if (!(await page.locator('#st').count())) break;
    await page.evaluate(() => document.querySelector('#st')?.click());
    await page.waitForTimeout(300);
  }
  expect(Date.now() - start).toBeLessThan(9000);
});

test('a quick correction after a wrong move counts', async ({ page }) => {
  await open(page, { hash: find((entry) => entry.schraeg) });
  const board = page.locator('.brett');
  await page.waitForTimeout(900);
  const box = await board.boundingBox();
  const tap = (x, y) => page.mouse.click(box.x + (box.width * (x + 0.5)) / 3, box.y + (box.height * (y + 0.5)) / 4);
  await tap(1, 1); // Straight ahead: wrong, because the pawn must hit
  await page.waitForTimeout(600);
  await tap(2, 1); // The Splat, while the pawn is still on its way back
  await expect(page.locator('.brett .fg.boes')).toHaveCount(0, { timeout: 4000 });
});

test('with several heroes on the board, a tap on a goal says what to do first', async ({ page }) => {
  await open(page, { hash: find((entry) => entry.welcher) });
  await page.waitForTimeout(700);
  await page.locator('.brett .f').first().click({ force: true });
  await expect(page.locator('.spielseite .blase')).toHaveText(new RegExp(line('x.zuerst.0')));
});

test('where two heroes meet: a tap on a hero shows where it can go', async ({ page }) => {
  await open(page, { hash: find((entry) => entry.was === 'kreuz') });
  await page.waitForTimeout(700);
  const heroes = page.locator('.brett .f[aria-label*=":"]');
  await heroes.first().click({ force: true });
  await heroes.nth(1).click({ force: true });
  expect(await page.locator('.brett .f.spur').count()).toBeGreaterThan(8);
  await page.locator('.brett .f:not(.spur):not([aria-label*=":"])').first().click({ force: true });
  await expect(page.locator('.spielseite .blase')).toContainText(line('x.daneben.0'));
});
