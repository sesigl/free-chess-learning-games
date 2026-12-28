/** Sound that is switched on can be heard, also after the browser stopped it. */
import { expect, openGame, test } from '../../../tests/browser/watch.js';

const ADDRESS = '/knock-knock-castle/play/';

/** Counts every sound that starts in a running context, and remembers the contexts. */
async function open(page) {
  await page.addInitScript(() => {
    window.contexts = [];
    window.heard = { voices: 0, effects: 0 };
    const Original = window.AudioContext;
    window.AudioContext = class extends Original {
      constructor() {
        super();
        window.contexts.push(this);
      }
      get state() {
        return this.pretend ?? super.state;
      }
      resume() {
        if (this.broken) return new Promise(() => {});
        this.pretend = undefined;
        return super.resume();
      }
    };
    for (const [type, kind] of [
      [AudioBufferSourceNode, 'voices'],
      [OscillatorNode, 'effects'],
    ]) {
      const start = type.prototype.start;
      type.prototype.start = function (...parts) {
        if (this.context.state === 'running') window.heard[kind]++;
        return start.apply(this, parts);
      };
    }
    const set = { t: 1, stimme: true, ton: true, musik: false, figuren: 'helden', modus: 'tag', name: '', wach: 0 };
    const stand = { t: 0, k: 0, ts: 0 };
    localStorage.setItem(
      'burg-klopfklopf',
      JSON.stringify({ v: 1, held: 'blitz', set, tage: { 1: 1 }, maus: {}, stand, rekord: 0, intro: 1, neu: 0 }),
    );
  });
  await openGame(page, ADDRESS);
  await page.locator('#los').click();
  await expect.poll(() => page.evaluate(() => window.contexts.at(-1)?.state)).toBe('running');
}
const heard = (page, kind) => page.evaluate((k) => window.heard[k], kind);
/** Knocks on a closed door, which answers with a voice. */
const knock = (page) => page.locator('.tplatz[data-t="3"]').click({ force: true });

for (const state of ['suspended', 'interrupted'])
  test(`one tap brings the voice back when the sound is ${state}`, async ({ page }) => {
    await open(page);
    await page.evaluate(async (value) => {
      const context = window.contexts.at(-1);
      await context.suspend();
      if (value === 'interrupted') context.pretend = value; // Only Safari has this state
      window.heard.voices = 0;
    }, state);
    await knock(page);
    await expect.poll(() => heard(page, 'voices')).toBeGreaterThan(0);
  });

test('the end of a touch wakes up the sound, because the start gives no permission', async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.contexts.at(-1).suspend());
  await page.evaluate(() => document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })));
  await expect.poll(() => page.evaluate(() => window.contexts.at(-1).state)).toBe('running');
});

test('a sound that does not come back is built again', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(1400); // The check after the first tap is over
  await page.evaluate(async () => {
    const context = window.contexts.at(-1);
    await context.suspend();
    context.broken = true;
    window.heard.voices = 0;
  });
  await knock(page);
  await page.waitForTimeout(1500);
  await knock(page);
  await expect.poll(() => heard(page, 'voices')).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.contexts.length)).toBe(2);
});
