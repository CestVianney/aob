// App language. Keys are the English texts themselves ({name} = placeholder), so English
// needs no dictionary and a missing French entry falls back to English.
// Ability names and effects are not translated: they follow the official English cards.
import { FR } from './fr';

export type Lang = 'en' | 'fr';

let current: Lang = 'en';

/** Called by the prefs provider; the app tree is remounted on change so every text updates. */
export function setLanguage(lang: Lang) {
  current = lang;
}

export function getLanguage() {
  return current;
}

export function t(text: string, vars?: Record<string, string | number>): string {
  let out = current === 'fr' ? FR[text] ?? text : text;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}

/** Picks the singular or plural key (n ≤ 1 is singular in French; English "0 games" uses the plural). */
export function tn(n: number, one: string, many: string, vars?: Record<string, string | number>) {
  const singular = current === 'fr' ? n <= 1 : n === 1;
  return t(singular ? one : many, { n, ...vars });
}

/** Locale for dates. */
export const dateLocale = () => (current === 'fr' ? 'fr-FR' : 'en-GB');
