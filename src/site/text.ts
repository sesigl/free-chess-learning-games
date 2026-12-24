import de from '../locales/de.json';
import en from '../locales/en.json';
import type { Lang } from './routes.ts';

/** Texts of the website itself. The games have their own texts in `games/<id>/`. */
export type SiteText = typeof en;
const texts: Record<Lang, SiteText> = { en, de };
export const siteText = (lang: Lang): SiteText => texts[lang];

/** Replaces `{name}` with `values.name`. */
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''));
