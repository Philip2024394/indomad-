'use client';

/**
 * LanguagePicker — the circular flag button that sits to the LEFT of
 * the burger menu, with a modal panel listing every language.
 *
 * Behaviour:
 *  - Panel is a right-anchored mini-dialog with scrim + Escape close
 *    (matches the header drawer pattern).
 *  - `available` languages: selectable, no status chip.
 *  - `draft` languages: selectable, "Translation in progress" chip.
 *  - `coming-soon` languages: rendered as disabled rows with "Coming
 *    soon" chip — visible so the roadmap is transparent but not
 *    selectable so visitors never land on an empty translation.
 *  - Selecting a language POSTs to /api/set-locale, then calls
 *    router.refresh() so every server component re-renders with the
 *    new locale.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronDown, X } from 'lucide-react';
import {
  LANGUAGES,
  LANGUAGE_BY_CODE,
  DEFAULT_LANG,
  isSelectable,
  type LanguageCode,
  type LanguageDef,
} from '@/i18n/config';
import { useLocale } from '@/i18n/use-translation';
import { useT } from '@/i18n/use-translation';
import { cn } from '@/lib/utils';
import { CircularFlag } from './flag';

export function LanguagePicker() {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<LanguageCode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();
  const firstOptionRef = useRef<HTMLButtonElement | null>(null);

  const current: LanguageDef =
    LANGUAGE_BY_CODE[locale] ?? LANGUAGE_BY_CODE[DEFAULT_LANG];

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    firstOptionRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  async function choose(code: LanguageCode) {
    if (code === locale) {
      setOpen(false);
      return;
    }
    setPending(code);
    setError(null);
    try {
      const res = await fetch('/api/set-locale', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ locale: code }),
      });
      if (!res.ok) {
        setError('invalid-locale');
        setPending(null);
        return;
      }
      setOpen(false);
      setPending(null);
      router.refresh();
    } catch {
      setError('network');
      setPending(null);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label={`${t('common.languageMenu')}: ${current.nativeName}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="language-picker-panel"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/30 bg-black/20 pl-1 pr-2 text-white backdrop-blur-sm transition hover:bg-black/40 focus:outline-none focus:ring-2 focus:ring-brand-gold"
      >
        <CircularFlag code={current.code} size={28} decorative />
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {/* Scrim */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn(
          'fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-200',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      {/* Panel */}
      <aside
        id="language-picker-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'fixed right-0 top-0 z-50 h-dvh w-[min(92vw,420px)]',
          'flex flex-col border-l border-brand-card-border bg-brand-navy shadow-[0_0_40px_rgba(0,0,0,0.5)]',
          'transition-transform duration-300 ease-out',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <div className="flex items-center justify-between border-b border-brand-card-border px-5 py-4">
          <p id={titleId} className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
            {t('common.chooseLanguage')}
          </p>
          <button
            type="button"
            aria-label={t('common.closeMenu')}
            onClick={() => setOpen(false)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/20 text-white transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-brand-gold"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="flex-1 overflow-y-auto px-3 py-3">
          {LANGUAGES.map((l, idx) => {
            const selectable = isSelectable(l);
            const active = l.code === locale;
            const isPending = pending === l.code;
            return (
              <li key={l.code}>
                <button
                  ref={idx === 0 ? firstOptionRef : undefined}
                  type="button"
                  disabled={!selectable || isPending}
                  onClick={() => (selectable ? choose(l.code) : undefined)}
                  aria-current={active ? 'true' : undefined}
                  className={cn(
                    'my-1 flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition',
                    active
                      ? 'border-brand-gold/60 bg-brand-gold/10'
                      : selectable
                        ? 'border-brand-card-border bg-brand-card-dark hover:border-brand-gold/40 hover:bg-brand-card-input'
                        : 'cursor-not-allowed border-brand-card-border bg-brand-card-dark/50 opacity-60',
                  )}
                >
                  <CircularFlag code={l.code} size={28} decorative />
                  <span className="min-w-0 flex-1">
                    <span
                      lang={l.htmlLang}
                      dir={l.direction}
                      className={cn(
                        'block text-sm font-semibold',
                        active ? 'text-brand-gold' : 'text-white',
                      )}
                    >
                      {l.nativeName}
                    </span>
                    <span className="mt-0.5 block text-[0.7rem] text-neutral-400">
                      {l.englishName}
                    </span>
                  </span>
                  <span className="flex flex-none items-center gap-2">
                    {l.status === 'draft' && (
                      <span className="rounded-full border border-brand-gold/40 bg-brand-gold/10 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide text-brand-gold">
                        {t('common.statusDraft')}
                      </span>
                    )}
                    {l.status === 'coming-soon' && (
                      <span className="rounded-full border border-white/20 bg-white/5 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide text-neutral-400">
                        {t('common.statusComingSoon')}
                      </span>
                    )}
                    {active && (
                      <Check className="h-4 w-4 text-brand-gold" aria-hidden="true" />
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {error && (
          <p
            role="alert"
            className="border-t border-brand-card-border px-5 py-3 text-xs text-red-300"
          >
            {t('common.chooseLanguage')} — {error}
          </p>
        )}
      </aside>
    </>
  );
}
