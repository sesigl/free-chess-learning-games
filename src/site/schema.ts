import { z } from 'zod';
import { LANGUAGE_CODES } from '../kit/languages.js';

const perLanguage = <T extends z.ZodType>(value: T) =>
  z.strictObject(Object.fromEntries(LANGUAGE_CODES.map((code: string) => [code, value])) as Record<string, T>);
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'lower case letters, digits and single hyphens only');
const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'a color such as #1a2b3c');

/** `games/<id>/game.json`: facts about a game that do not depend on the language. */
export const gameSchema = z.strictObject({
  $schema: z.string().optional(),
  id: slug,
  /** `draft` games are built only in development. */
  status: z.enum(['live', 'draft']),
  /** Position in lists. Lower numbers come first. */
  order: z.number().int(),
  slug: perLanguage(slug),
  ages: z.strictObject({ from: z.number().int().min(3), to: z.number().int().optional() }),
  level: z.enum(['first-steps', 'beginner', 'club', 'advanced']),
  /** Typical length of one session in minutes. */
  minutes: z.number().int().positive(),
  published: z.iso.date(),
  updated: z.iso.date(),
  /** Schema.org `teaches`: short English terms. */
  teaches: z.array(z.string()).min(1),
  theme: z.strictObject({
    /** Page background, text on it, main button and text on the button. */
    ground: color,
    ink: color,
    accent: color,
    onAccent: color,
  }),
  /** Font family of headlines. The game page and the game itself load it. */
  displayFont: z.string(),
  displayWeight: z.number().int().default(400),
});
export type GameFacts = z.infer<typeof gameSchema>;

/** `games/<id>/site/<lang>.json`: texts of the game page. */
export const gamePageSchema = z.strictObject({
  name: z.string(),
  /** Name on small signs. */
  shortName: z.string().max(20),
  /** Browser title and search result title. */
  metaTitle: z.string().min(25).max(65),
  metaDescription: z.string().min(90).max(165),
  tagline: z.string(),
  lead: z.string(),
  audience: z.string(),
  play: z.string(),
  facts: z.array(z.strictObject({ value: z.string(), label: z.string() })).min(2),
  /** `film` is the name of a film in `site/clips/`. `npm run clips` records it from the real game. */
  highlights: z
    .array(z.strictObject({ title: z.string().min(1), text: z.string().min(1), film: slug.optional() }))
    .min(3),
  sections: z.array(z.strictObject({ title: z.string(), paragraphs: z.array(z.string()).min(1) })).min(1),
  faq: z.array(z.strictObject({ question: z.string(), answer: z.string() })).min(3),
  /** Free texts for the components in `games/<id>/site/`. */
  extra: z.record(z.string(), z.unknown()).default({}),
});
export type GamePage = z.infer<typeof gamePageSchema>;
