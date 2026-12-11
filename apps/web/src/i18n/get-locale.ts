/**
 * Server-side locale reader.
 *
 * Reads the `im_lang` cookie on the current request and returns a known
 * selectable language code, or the default. Must only be called from
 * server components / route handlers / layouts (anything that is OK to
 * use `next/headers`).
 *
 * The middleware is responsible for SETTING the cookie on first visit
 * (IP geo → language). This function is only for READING it.
 */
import { cookies } from 'next/headers';
import {
  COOKIE_NAME,
  DEFAULT_LANG,
  LANGUAGE_BY_CODE,
  normaliseLocale,
  type LanguageCode,
  type LanguageDef,
} from './config';

export async function getLocale(): Promise<LanguageCode> {
  // Next 15: cookies() is async.
  const jar = await cookies();
  return normaliseLocale(jar.get(COOKIE_NAME)?.value);
}

export async function getLanguageDef(): Promise<LanguageDef> {
  const code = await getLocale();
  return LANGUAGE_BY_CODE[code] ?? LANGUAGE_BY_CODE[DEFAULT_LANG];
}
