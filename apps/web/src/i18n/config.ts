/**
 * IndonesianMade i18n — language registry + country→language map.
 *
 * Design constraints from Founder:
 *  - English is the default and the fallback for every unknown input.
 *  - Bahasa Indonesia is a mandatory launch language.
 *  - Scalable architecture for ~10 additional languages without breaking
 *    existing URLs. We use a cookie + Context model (not path prefixes)
 *    so every URL stays identical across locales.
 *  - A language is NEVER displayed as fully supported until its
 *    translations are reviewed. The `status` field encodes that honesty.
 *  - RTL support is plumbed in now (even if no RTL language is yet
 *    active) so a future Arabic enable does not require re-plumbing.
 */

export type LanguageCode =
  | 'en'
  | 'id'
  | 'es'
  | 'fr'
  | 'de'
  | 'it'
  | 'pt'
  | 'nl'
  | 'ar'
  | 'zh'
  | 'ja'
  | 'ko';

export type LanguageStatus =
  /** Translated AND reviewed — safe to offer as fully supported. */
  | 'available'
  /** Translation drafted but not yet reviewed — visible but marked. */
  | 'draft'
  /** Listed for roadmap transparency only — not selectable. */
  | 'coming-soon';

export type LanguageDirection = 'ltr' | 'rtl';

export type LanguageDef = {
  code: LanguageCode;
  /** Native-script label shown in the picker ("Bahasa Indonesia"). */
  nativeName: string;
  /** English label for accessibility ("Indonesian"). */
  englishName: string;
  direction: LanguageDirection;
  status: LanguageStatus;
  /** BCP-47 locale tag for `<html lang>`. */
  htmlLang: string;
};

export const LANGUAGES: ReadonlyArray<LanguageDef> = [
  { code: 'en', nativeName: 'English',           englishName: 'English',              direction: 'ltr', status: 'available',  htmlLang: 'en' },
  { code: 'id', nativeName: 'Bahasa Indonesia',  englishName: 'Indonesian',           direction: 'ltr', status: 'draft',      htmlLang: 'id' },
  { code: 'es', nativeName: 'Español',           englishName: 'Spanish',              direction: 'ltr', status: 'coming-soon',htmlLang: 'es' },
  { code: 'fr', nativeName: 'Français',          englishName: 'French',               direction: 'ltr', status: 'coming-soon',htmlLang: 'fr' },
  { code: 'de', nativeName: 'Deutsch',           englishName: 'German',               direction: 'ltr', status: 'coming-soon',htmlLang: 'de' },
  { code: 'it', nativeName: 'Italiano',          englishName: 'Italian',              direction: 'ltr', status: 'coming-soon',htmlLang: 'it' },
  { code: 'pt', nativeName: 'Português',         englishName: 'Portuguese',           direction: 'ltr', status: 'coming-soon',htmlLang: 'pt' },
  { code: 'nl', nativeName: 'Nederlands',        englishName: 'Dutch',                direction: 'ltr', status: 'coming-soon',htmlLang: 'nl' },
  { code: 'ar', nativeName: 'العربية',           englishName: 'Arabic',               direction: 'rtl', status: 'coming-soon',htmlLang: 'ar' },
  { code: 'zh', nativeName: '中文',              englishName: 'Chinese (Simplified)', direction: 'ltr', status: 'coming-soon',htmlLang: 'zh-Hans' },
  { code: 'ja', nativeName: '日本語',             englishName: 'Japanese',             direction: 'ltr', status: 'coming-soon',htmlLang: 'ja' },
  { code: 'ko', nativeName: '한국어',             englishName: 'Korean',               direction: 'ltr', status: 'coming-soon',htmlLang: 'ko' },
];

/** Fast lookup by code. */
export const LANGUAGE_BY_CODE: Readonly<Record<LanguageCode, LanguageDef>> =
  Object.freeze(
    LANGUAGES.reduce((acc, l) => {
      acc[l.code] = l;
      return acc;
    }, {} as Record<LanguageCode, LanguageDef>),
  );

export const DEFAULT_LANG: LanguageCode = 'en';

export const COOKIE_NAME = 'im_lang';
/** 1 year — explicit numeric literal (seconds). */
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * Country ISO-3166 alpha-2 (uppercase) → preferred language.
 *
 * Only mapped countries are served in a non-default language when no
 * cookie is set. Everything else falls back to English, per Founder:
 * "when users country can not be confirmed english we be the fall back
 * lanuage always."
 *
 * Countries whose preferred language is still `coming-soon` are
 * intentionally NOT mapped here — mapping them would route users into a
 * translation that does not exist yet. They are added to this map only
 * once their language flips to `draft` or `available`.
 */
export const COUNTRY_LANG: Readonly<Record<string, LanguageCode>> =
  Object.freeze({
    // Indonesian-speaking countries (ID as draft is still better than
    // English for Indonesian visitors — they see familiar chrome and a
    // "translation in progress" badge rather than a fully English page).
    ID: 'id',
    // Explicit English-preferring countries. These are redundant with
    // the default fallback but listed for clarity.
    GB: 'en', US: 'en', AU: 'en', NZ: 'en', IE: 'en', CA: 'en', ZA: 'en', SG: 'en',
    // All other countries resolve to DEFAULT_LANG via get-locale logic.
  });

/**
 * Returns true if the given language is actually usable by a visitor —
 * either fully available OR a draft (drafts are selectable but labelled).
 * `coming-soon` entries are visible in the picker as information but
 * not resolvable as an active locale.
 */
export function isSelectable(def: LanguageDef): boolean {
  return def.status === 'available' || def.status === 'draft';
}

/**
 * Resolve a country code (if any) to the best supported language for a
 * first-time visitor.
 */
export function resolveLanguageFromCountry(
  country: string | null | undefined,
): LanguageCode {
  if (!country) return DEFAULT_LANG;
  const mapped = COUNTRY_LANG[country.toUpperCase()];
  if (!mapped) return DEFAULT_LANG;
  const def = LANGUAGE_BY_CODE[mapped];
  return isSelectable(def) ? mapped : DEFAULT_LANG;
}

/**
 * Parse an incoming cookie value and only return it if it is a known,
 * selectable language. Any other value (including `coming-soon` ones
 * sneaked in by hand) collapses to the default.
 */
export function normaliseLocale(value: string | null | undefined): LanguageCode {
  if (!value) return DEFAULT_LANG;
  const candidate = value.toLowerCase() as LanguageCode;
  const def = LANGUAGE_BY_CODE[candidate];
  if (!def) return DEFAULT_LANG;
  return isSelectable(def) ? candidate : DEFAULT_LANG;
}
