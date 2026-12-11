'use client';

/**
 * LocaleProvider — mounts the current locale + translator into React
 * Context so client components (header picker, drawer, forms) can read
 * the active language without prop-drilling.
 *
 * The provider is rendered inside the root layout (a server component)
 * with the locale resolved server-side by `getLocale()`. The dictionary
 * itself is NOT shipped through Context — the client re-builds its
 * translator from the embedded dictionary lookup so bundle size does
 * not balloon with every language. (Only EN + ID are currently in the
 * bundle; future languages ship via dynamic import.)
 */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { LanguageCode, LanguageDef } from './config';
import { LANGUAGE_BY_CODE } from './config';
import { createTranslator, type Translator } from './translate';

type LocaleContextValue = {
  locale: LanguageCode;
  def: LanguageDef;
  t: Translator;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  locale,
  children,
}: {
  locale: LanguageCode;
  children: ReactNode;
}) {
  const value = useMemo<LocaleContextValue>(() => {
    return {
      locale,
      def: LANGUAGE_BY_CODE[locale],
      t: createTranslator(locale),
    };
  }, [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocaleContext(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error(
      '[i18n] useLocaleContext() called outside <LocaleProvider>. ' +
        'Ensure the component tree is wrapped in the root layout.',
    );
  }
  return ctx;
}
