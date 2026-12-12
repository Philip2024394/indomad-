'use client';

/**
 * LanguagePicker — a flag-only trigger that opens a right-anchored
 * dropdown listing every language.
 *
 * Behaviour:
 *  - Trigger is the circular flag alone (no badge, no chevron).
 *  - Clicking the flag opens a dropdown panel directly below the
 *    trigger (anchored to its right edge so it never spills off the
 *    viewport on the right).
 *  - Dropdown closes on outside click, Escape, or after a successful
 *    locale change.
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
import { Check } from 'lucide-react';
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
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const firstOptionRef = useRef<HTMLButtonElement | null>(null);

  const current: LanguageDef =
    LANGUAGE_BY_CODE[locale] ?? LANGUAGE_BY_CODE[DEFAULT_LANG];

  // Outside-click + Escape close. Focus the first option when opening.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    // pointerdown instead of click so the dropdown closes before any
    // other click handler fires on the page.
    document.addEventListener('pointerdown', onPointer);
    firstOptionRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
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
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${t('common.languageMenu')}: ${current.nativeName}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="language-picker-panel"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-black/20"
      >
        {/* Flag reduced from 32 → 22 px per owner direction 2026-12-13
            ("reduce the country flag"). Dropdown-row flag stays 24. */}
        <CircularFlag code={current.code} size={22} decorative />
      </button>

      {open && (
        <div
          ref={panelRef}
          id="language-picker-panel"
          role="listbox"
          aria-labelledby={titleId}
          className={cn(
            'absolute right-0 top-full z-50 mt-2 w-[min(88vw,320px)]',
            'max-h-[70vh] overflow-y-auto overscroll-contain',
            'rounded-xl border border-brand-card-border bg-brand-navy shadow-[0_8px_30px_rgba(0,0,0,0.5)]',
          )}
        >
          <p
            id={titleId}
            className="sticky top-0 border-b border-brand-card-border bg-brand-navy px-4 py-2 text-[0.6rem] font-bold uppercase tracking-[0.2em] text-brand-gold"
          >
            {t('common.chooseLanguage')}
          </p>

          <ul className="p-2">
            {LANGUAGES.map((l, idx) => {
              const selectable = isSelectable(l);
              const active = l.code === locale;
              const isPending = pending === l.code;
              return (
                <li key={l.code}>
                  <button
                    ref={idx === 0 ? firstOptionRef : undefined}
                    type="button"
                    role="option"
                    aria-selected={active}
                    disabled={!selectable || isPending}
                    onClick={() => (selectable ? choose(l.code) : undefined)}
                    className={cn(
                      'my-0.5 flex w-full items-center gap-3 rounded-lg border px-2.5 py-2 text-left transition',
                      active
                        ? 'border-brand-gold/60 bg-brand-gold/10'
                        : selectable
                          ? 'border-transparent hover:border-brand-gold/40 hover:bg-brand-card-input'
                          : 'cursor-not-allowed border-transparent opacity-60',
                    )}
                  >
                    <CircularFlag code={l.code} size={24} decorative />
                    <span className="min-w-0 flex-1">
                      <span
                        lang={l.htmlLang}
                        dir={l.direction}
                        className={cn(
                          'block truncate text-sm font-semibold',
                          active ? 'text-brand-gold' : 'text-white',
                        )}
                      >
                        {l.nativeName}
                      </span>
                      <span className="block truncate text-[0.65rem] text-neutral-400">
                        {l.englishName}
                      </span>
                    </span>
                    <span className="flex flex-none items-center gap-1.5">
                      {l.status === 'draft' && (
                        <span className="rounded-full border border-brand-gold/40 bg-brand-gold/10 px-1.5 py-0.5 text-[0.55rem] font-bold uppercase tracking-wide text-brand-gold">
                          {t('common.statusDraft')}
                        </span>
                      )}
                      {l.status === 'coming-soon' && (
                        <span className="rounded-full border border-white/20 bg-white/5 px-1.5 py-0.5 text-[0.55rem] font-bold uppercase tracking-wide text-neutral-400">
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
              className="border-t border-brand-card-border px-4 py-2 text-xs text-red-300"
            >
              {t('common.chooseLanguage')} — {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
