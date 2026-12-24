/** Films for the game page. `npm run clips -- knock-knock-castle` records them. */

export const size = { width: 390, height: 600 };

/** A child who has opened some doors and plays without sound. */
export const storage = {
  'burg-klopfklopf': {
    v: 1,
    held: 'falke',
    set: { t: 1, stimme: false, ton: false, musik: false, figuren: 'helden', modus: 'frei', name: '', wach: 0 },
    tage: {},
    maus: {},
    stand: { t: 0, k: 0, ts: 0 },
    rekord: 0,
    intro: 1,
    neu: 0,
  },
};

/** Opens one page of a door. */
const page = (door, index, pause) => async (stage) => {
  await stage.open(`#t${door}-${index}`);
  await stage.page.locator('#buehne').waitFor();
  await stage.wait(pause);
};
/** Taps a square of a board with the given number of columns and rows. */
const square = (stage, column, row, columns, rows, wait) =>
  stage.tap('.brett', { at: [(column + 0.5) / columns, (row + 0.5) / rows], wait });

export const films = {
  /** Pip bops a staircase of Splats: pawns capture diagonally. */
  hero: {
    poster: 1.4,
    before: page(1, 7, 2000),
    play: async (stage) => {
      await stage.wait(700);
      await square(stage, 1, 3, 5, 5, 1200);
      await square(stage, 2, 2, 5, 5, 1200);
      await square(stage, 3, 1, 5, 5, 3400);
    },
  },
  /** Nobody has to read: a hand shows the next step when a child gets stuck. */
  hand: {
    poster: 1.2,
    before: page(4, 2, 4600),
    play: async (stage) => {
      await stage.page.locator('.zeig, .haendchen').first().waitFor();
      await stage.wait(1700);
      await square(stage, 2, 1, 4, 4, 3000);
    },
  },
  /** Cake fight. */
  cakes: {
    poster: 2.5,
    before: page(6, 7, 1500),
    play: async (stage) => {
      // The Splat that looks out of its pot the furthest.
      const highest = () => {
        const [best] = [...document.querySelectorAll('.loch')]
          .map((hole) => {
            const splat = hole.querySelector('.ziel').getBoundingClientRect();
            return { splat, up: hole.querySelector('.topf').getBoundingClientRect().top - splat.top };
          })
          .sort((one, other) => other.up - one.up);
        return best?.up > 25 ? [best.splat.left + best.splat.width / 2, best.splat.top + best.splat.height / 2] : null;
      };
      for (let hits = 0, tries = 0; hits < 9 && tries < 40; tries++) {
        const target = await stage.page.evaluate(highest);
        if (target) {
          await stage.tapAt(...target, 120);
          hits++;
        } else await stage.wait(120);
      }
      await stage.wait(1500);
    },
  },
  /** The star of the day, and the castle with one more open door. */
  star: {
    poster: 1.5,
    before: page(1, 9, 1500),
    play: async (stage) => {
      await stage.wait(300);
      await stage.tap('.weiter', { wait: 9000 });
    },
  },
};
