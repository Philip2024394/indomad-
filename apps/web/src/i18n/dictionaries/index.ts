/**
 * Dictionary loader.
 *
 * Returns the dictionary for a given language code, with a strict
 * typing contract: every dictionary must be shape-compatible with the
 * English source-of-truth (`Dictionary`).
 *
 * Unknown codes collapse to English. `coming-soon` languages never
 * reach this function because `normaliseLocale` rejects them earlier.
 */
import type { LanguageCode } from '../config';
import { en, type Dictionary } from './en';
import { id } from './id';

type DictionaryMap = Partial<Record<LanguageCode, Dictionary>>;

const DICTIONARIES: DictionaryMap = {
  en,
  id,
};

export function getDictionary(code: LanguageCode): Dictionary {
  return DICTIONARIES[code] ?? en;
}

export { en, id };
export type { Dictionary };
