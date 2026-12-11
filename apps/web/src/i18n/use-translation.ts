'use client';

/**
 * useT() — convenience hook exposing the current translator function.
 *
 * Usage inside a client component:
 *   const t = useT();
 *   <span>{t('nav.home.label')}</span>
 *
 * For server components prefer `createTranslator(await getLocale())`
 * directly — that path avoids pulling in Context on the server.
 */
import { useLocaleContext } from './provider';

export function useT() {
  return useLocaleContext().t;
}

export function useLocale() {
  return useLocaleContext().locale;
}

export function useLanguageDef() {
  return useLocaleContext().def;
}
