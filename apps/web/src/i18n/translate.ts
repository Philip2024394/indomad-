/**
 * Core translate() — nested-key lookup with English fallback and
 * dev-only missing-key warnings.
 *
 * Usage:
 *   t('nav.home.label')                    → "Home" / "Beranda"
 *   t('hero.lead')                          → long paragraph
 *   t('errors.missing', { field: 'Email' })→ "Email is required."
 *
 * Fallback order:
 *   1. The requested language's dictionary.
 *   2. English source-of-truth dictionary.
 *   3. The raw key (so a bad call is visually obvious, never undefined).
 *
 * Missing keys emit `console.warn` ONLY in development so production
 * logs stay clean. Missing-in-English is a HARD warning because the
 * source-of-truth should be complete.
 */
import { en, type Dictionary } from './dictionaries/en';
import { getDictionary } from './dictionaries';
import type { LanguageCode } from './config';

type TranslateParams = Readonly<Record<string, string | number>>;

function lookup(dict: unknown, path: ReadonlyArray<string>): string | undefined {
  let cursor: unknown = dict;
  for (const segment of path) {
    if (cursor === null || typeof cursor !== 'object') return undefined;
    cursor = (cursor as Record<string, unknown>)[segment];
  }
  return typeof cursor === 'string' ? cursor : undefined;
}

function interpolate(template: string, params?: TranslateParams): string {
  if (!params) return template;
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

export function createTranslator(locale: LanguageCode) {
  const primary = getDictionary(locale);
  const fallback: Dictionary = en;
  const isDev = process.env.NODE_ENV !== 'production';
  return function t(key: string, params?: TranslateParams): string {
    const path = key.split('.');
    const primaryHit = lookup(primary, path);
    if (primaryHit !== undefined) return interpolate(primaryHit, params);

    const fallbackHit = lookup(fallback, path);
    if (fallbackHit !== undefined) {
      if (isDev && locale !== 'en') {
        // Soft warning: a non-English dictionary is missing a key that
        // English does have. Expected during gradual translation growth.
        // eslint-disable-next-line no-console
        console.warn(
          `[i18n] Missing "${key}" in "${locale}" — falling back to English.`,
        );
      }
      return interpolate(fallbackHit, params);
    }

    if (isDev) {
      // Hard warning: the key is missing even in the source-of-truth.
      // That is a bug in the call site or the English dictionary.
      // eslint-disable-next-line no-console
      console.warn(`[i18n] Missing "${key}" in ALL dictionaries (including English).`);
    }
    return key;
  };
}

export type Translator = ReturnType<typeof createTranslator>;
