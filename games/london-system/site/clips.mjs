/** Films for the game page. `npm run clips -- london-system` records them. */
import { readFileSync } from 'node:fs';

export const size = { width: 390, height: 700 };

const replies = JSON.parse(readFileSync(new URL('../src/data/responses.json', import.meta.url), 'utf8'));
const solved = (count) => Object.fromEntries(replies.slice(0, count).map(({ id }) => [id, { ok: 1, box: 1, t: 0 }]));
/** A player in the middle of the camp. */
export const storage = {
  'london-camp-v1': {
    done: {},
    lines: {},
    puz: {},
    sit: solved(12),
    kon: {},
    set: { t: 0, level: 2, coach: true },
  },
};

const at = (name) => [('abcdefgh'.indexOf(name[0]) + 0.5) / 8, (8.5 - Number(name[1])) / 8];
const move = async (stage, from, to, wait) => {
  await stage.tap('.board', { at: at(from), wait: 250 });
  await stage.tap('.board', { at: at(to), wait });
};
const open =
  (path, pause = 1200) =>
  async (stage) => {
    await stage.open(path);
    await stage.page.locator('.board').first().waitFor();
    await stage.wait(pause);
  };

/** Opens an exercise and goes straight to the question for the move. */
const exercise = (path) => async (stage) => {
  await open(path)(stage);
  await stage.page.locator('#sk').tap();
  await stage.wait(900);
  await stage.wait(300);
};

export const films = {
  /** The coach asks first, then gives more and more help. */
  coach: {
    poster: 3,
    before: async (stage) => {
      await open('#a-b06')(stage);
      await stage.page.locator('#hp').tap();
      await stage.wait(1500);
    },
    play: async (stage) => {
      await stage.wait(700);
      await stage.tap('#hp', { wait: 2300 });
      await stage.tap('#hp', { wait: 2000 });
      await stage.wait(2600);
    },
  },
  /** The replies of Black, sorted by how often they are played. */
  replies: {
    poster: 4,
    before: async (stage) => {
      await stage.open('#antworten');
      await stage.wait(1500);
      await stage.page.evaluate(() => scrollTo(0, 480));
      await stage.wait(700);
    },
    play: async (stage) => {
      await stage.wait(700);
      await stage.page.evaluate(
        () =>
          new Promise((done) => {
            const start = performance.now();
            const from = scrollY;
            const step = (now) => {
              const part = Math.min(1, (now - start) / 6500);
              scrollTo(0, from + 1700 * (part < 0.5 ? 2 * part * part : 1 - 2 * (1 - part) ** 2));
              if (part < 1) requestAnimationFrame(step);
              else done();
            };
            requestAnimationFrame(step);
          }),
      );
      await stage.wait(900);
    },
  },
  /** Any move is allowed. The engine checks it, and the coach explains. */
  anymove: {
    poster: 4,
    before: exercise('#a-b02'),
    play: async (stage) => {
      await stage.wait(500);
      await move(stage, 'f4', 'c7', 4200);
      await stage.tap('#log .fb:last-child button:not(.term)', { wait: 4800 });
    },
  },
  /** A solved reply switches on a window in the city. */
  lights: {
    poster: 9,
    storage: { 'london-camp-v1': { ...storage['london-camp-v1'], sit: { ...solved(84), b02: undefined } } },
    before: exercise('#a-b02'),
    play: async (stage) => {
      await stage.wait(400);
      await move(stage, 'e2', 'e3', 4200);
      await stage.page.evaluate(() => {
        location.hash = '#start';
      });
      await stage.wait(3800);
    },
  },
};
