/** Plays one door like a child: taps on everything that looks like the next step and follows the helping hand. */
import { openGame } from '../../../tests/browser/watch.js';

const SAVE = {
  v: 1,
  held: 'blitz',
  set: { t: 1, stimme: true, ton: false, musik: false, figuren: 'helden', modus: 'frei', name: '', wach: 0 },
  tage: {},
  maus: {},
  stand: { t: 0, k: 0, ts: 0 },
  rekord: 0,
  intro: 1,
  neu: 0,
};

/** Runs in the browser: one tap. */
function tap() {
  const one = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const press = (element, x, y) => {
    const box = element.getBoundingClientRect();
    const event = {
      bubbles: true,
      clientX: x ?? box.left + box.width / 2,
      clientY: y ?? box.top + box.height / 2,
      pointerId: 1,
      isPrimary: true,
      button: 0,
    };
    element.dispatchEvent(new PointerEvent('pointerdown', event));
    element.dispatchEvent(new PointerEvent('pointerup', event));
    element.dispatchEvent(new MouseEvent('click', { ...event, detail: 1 }));
  };
  if (one('#effekt').classList.contains('fang')) return;
  const mouse = one('.maus');
  if (mouse && !mouse.dataset.caught) {
    mouse.dataset.caught = '1';
    press(mouse);
  }
  for (const selector of ['.klopfen', '#hau', '.weiter', '.unten .knopf'])
    if (one(selector)) return press(one(selector));
  const cards = all('.karte:not([disabled])').filter((element) => element.onclick);
  if (cards.length) return press(any(cards));
  if (all('.loch').length) return all('.loch').forEach((element) => press(element));
  if (all('.seifen').length)
    return all('.seifen')
      .slice(0, 2)
      .forEach((element) => press(element));
  if (one('button.fig.haupt')) return press(one('button.fig.haupt'));
  const things = all('button.sache').filter((element) => element.onclick);
  // Three hats, one star: the child has watched where the star went.
  const star = one('.szene > div.sache');
  if (star && things.length === 3) {
    const middle = (element) => element.getBoundingClientRect().left + element.getBoundingClientRect().width / 2;
    const far = (element) => Math.abs(middle(element) - middle(star));
    return press(things.sort((left, right) => far(left) - far(right))[0]);
  }
  if (things.length) return press(any(things));
  const board = one('.brett');
  if (!board) return;
  // Dance floor: repeat the squares that lit up.
  if (window.danceSteps.length && !one('.fg.gut,.fg.boes')) {
    if (performance.now() - window.lastStep > 1500) {
      window.replaying = true;
      const steps = window.danceSteps;
      window.danceSteps = [];
      steps.forEach((square, index) =>
        setTimeout(() => {
          press(square);
          if (index === steps.length - 1)
            setTimeout(() => {
              window.replaying = false;
            }, 600);
        }, index * 120),
      );
    }
    return;
  }
  const hint = one('.f.hilf');
  if (hint) return press(hint);
  const help = one('.hilfe');
  if (help && one('.fg.gut,.linie')) return press(help);
  if (!help && all('.fg.boes').length) {
    const box = any(all('.fg.boes')).getBoundingClientRect();
    press(board, box.left + box.width / 2, box.top + box.height / 2);
  }
}

/** Opens one page of a door. */
async function open(page, address, door, index) {
  await page.addInitScript((save) => {
    if (!localStorage.getItem('burg-klopfklopf')) localStorage.setItem('burg-klopfklopf', JSON.stringify(save));
    window.danceSteps = [];
    new MutationObserver((changes) => {
      for (const { target, oldValue } of changes) {
        const lit =
          target.classList?.contains('f') && target.classList.contains('an') && !(oldValue ?? '').includes(' an');
        if (!lit || window.replaying) continue;
        window.danceSteps.push(target);
        window.lastStep = performance.now();
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  }, SAVE);
  await openGame(page, `${address}#t${door}-${index}`);
}

/** Plays a door until the castle map is back. */
export async function playDoor(page, address, door) {
  await open(page, address, door, 0);
  while (!(await page.locator('.burg').count())) {
    await page.evaluate(tap);
    await page.waitForTimeout(180);
  }
}

/** Plays one page of a door until the next page starts or the door ends. */
export async function playPage(page, address, door, index) {
  await open(page, address, door, index);
  const done = ([door, index]) => {
    const { stand, tage } = JSON.parse(localStorage.getItem('burg-klopfklopf'));
    return Boolean(tage[door]) || (stand.t === door && stand.k > index);
  };
  while (!(await page.evaluate(done, [door, index]))) {
    await page.evaluate(tap);
    await page.waitForTimeout(120);
  }
}
