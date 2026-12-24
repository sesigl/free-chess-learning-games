/**
 * Translation runtime for all games.
 *
 * The page calls `setMessages()` once, before it loads the game code. After that, game code reads texts with
 * `tr('area.key', …values)` and longer content with `section('name')`.
 */
import { DEFAULT_LANGUAGE, LANGUAGES } from './languages.js';
import { localMove } from './notation.js';

let lang = DEFAULT_LANGUAGE;
let sections = { ui: {} };
let plurals = new Intl.PluralRules(LANGUAGES[lang].locale);
/** Texts of the outermost `tr()` calls while `keyed()` runs. */
let recorder = null;

/** Stores the language and its texts. `messages` has one entry for each file in `locales/<lang>/`. */
export function setMessages(language, messages) {
  lang = language;
  sections = messages;
  plurals = new Intl.PluralRules(LANGUAGES[lang].locale);
}

export const language = () => lang;
export const locale = () => LANGUAGES[lang].locale;

/** A complete locale file, for example `section('course')`. */
export function section(name) {
  if (!sections[name]) throw new Error(`No "${name}" texts for language "${lang}"`);
  return sections[name];
}

/**
 * Text for a key from `ui.json`. `{0}`, `{1}`, … are replaced with the values.
 * If the entry is an object, the first value selects the form: an exact number ("0") or a plural category ("one", "other").
 */
export function tr(key, ...values) {
  let text = sections.ui[key];
  if (text === undefined) {
    if (import.meta.env?.DEV) throw new Error(`Missing text "${key}" in ${lang}/ui.json`);
    return key;
  }
  if (typeof text === 'object') text = text[values[0]] ?? text[plurals.select(Number(values[0]))] ?? text.other;
  const result = text.replace(/\{(\d+)\}/g, (_, index) => String(values[index] ?? ''));
  recorder?.push([result, key]);
  return result;
}

/**
 * Runs `create` and returns `[text, key]`. The key tells which message produced the complete text.
 * Use it for decisions in code. Never compare translated texts.
 */
export function keyed(create) {
  const outer = recorder;
  recorder = [];
  try {
    const text = create();
    return [text, recorder.findLast(([result]) => result === text)?.[1] ?? ''];
  } finally {
    recorder = outer;
  }
}

/** Writes a move from chess.js (English letters) with the piece letters of the current language. */
export const san = (move) => localMove(move, lang);

/** A number in the notation of the current language. */
export const num = (value, digits) =>
  value.toLocaleString(
    LANGUAGES[lang].locale,
    digits === undefined ? undefined : { minimumFractionDigits: digits, maximumFractionDigits: digits },
  );
