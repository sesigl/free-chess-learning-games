/**
 * Joins the neutral chess data (`data/*.json`) with the texts of the current language
 * (`locales/<lang>/{responses,rules,course}.json`). The game code only reads these exports.
 */
import { section } from '../../../src/kit/i18n.js';
import course from './data/course.json' with { type: 'json' };
import frequency from './data/frequency.json' with { type: 'json' };
import puzzles from './data/puzzles.json' with { type: 'json' };
import responses from './data/responses.json' with { type: 'json' };
import rules from './data/rules.json' with { type: 'json' };

const responseTexts = section('responses');
const ruleTexts = section('rules');
const texts = section('course');

const fromEntries = (object, map) =>
  Object.fromEntries(Object.entries(object).map(([key, value]) => [key, map(value, key)]));

/** Situations after common replies of Black. `q` is [question, answers | squares, explanation]. */
export const SIT = responses.map(({ squares, ...data }) => {
  const text = responseTexts[data.id];
  return {
    ...data,
    t: text.title,
    i: text.idea,
    q: [text.question, text.answers ?? squares, text.explain],
    wrong: text.wrong,
    h: text.hints,
    w: text.why,
    ok: text.good,
    no: text.weak,
  };
});
/** Names of the response groups. Index 0 is unused, because group ids start at 1. */
export const GR = ['', ...texts.responseGroups];
export const FIRST = frequency.first;
export const MP = frequency.motif;

/** The chess rules (concepts) that the coach teaches. */
export const K = fromEntries(rules, ({ g, b }, id) => {
  const text = ruleTexts[id];
  return {
    g,
    n: text.name,
    r: text.rule,
    w: text.why,
    x: text.except,
    b: {
      ...b,
      q: text.question,
      h: text.hints,
      e: text.explain,
      ...(text.answers && { a: text.answers, wrong: text.wrong }),
      ...(text.weak && { n: text.weak }),
    },
  };
});
export const KG = texts.ruleGroups;

/** Opening lines. A move is written as `san|comment`. */
export const LINES = course.lines.map((line) => {
  const { notes, ...text } = texts.lines[line.id];
  return { ...line, ...text, mv: line.mv.map((move, ply) => (notes[ply] ? `${move}|${notes[ply]}` : move)) };
});
export const LESSONS = fromEntries(course.lessons, (steps, id) => ({
  name: texts.lessons[id].name,
  s: steps.map(({ ask, ...step }, index) => {
    const text = texts.lessons[id].steps[index];
    return {
      ...step,
      t: text.title,
      x: text.text,
      ...(ask && { ask: { ok: ask.ok, y: text.right, n: text.wrong, alt: text.playable, bad: text.mistakes } }),
    };
  }),
}));
export const QUIZ = fromEntries(course.quiz, (questions, id) => ({
  name: texts.quiz[id].name,
  q: questions.map((question, index) => {
    const text = texts.quiz[id].questions[index];
    return { ...question, x: text.question, o: text.options, w: text.explain };
  }),
}));
export const GAMES = fromEntries(course.games, (game, id) => {
  const { notes, ...text } = texts.games[id];
  return { ...game, ...text, n: notes };
});
export const SPAR = course.sparring.map((opponent) => ({ ...opponent, ...texts.sparring[opponent.id] }));
export const DAYS = course.days.map((steps, day) => {
  const text = texts.days[day];
  return {
    t: text.title,
    x: text.text,
    s: steps.map(([type, key, named, ...rest], index) => [type, key, named ? text.steps[index] : 0, ...rest]),
  };
});
export const PUZ = fromEntries(texts.puzzles, ({ hint, explain }) => [hint, explain]);
export const SETS = fromEntries(course.puzzleSets, (ids, id) => ({ name: texts.puzzleSets[id], ids }));
/** Comments for other good moves: position → move → text. */
export const ALT = fromEntries(course.moveNotes, (moves) => fromEntries(moves, (noteId) => texts.moveNotes[noteId]));
export const P = puzzles;
