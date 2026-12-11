import Link from 'next/link';
import { Users, Briefcase, FolderSearch, ArrowRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getLocale } from '@/i18n/get-locale';
import { getDictionary } from '@/i18n/dictionaries';

/**
 * Home-page three-choice panel — Blueprint §44.E.
 *
 * Points visitors at the three commercial directions explained in full on
 * `/services#commercial-directions`. Deliberately a compact summary — the
 * detail cards live on the Services page, not duplicated here.
 *
 * Direction 3 (Factory Directory Findings) is a PROPOSED commercial tier.
 * The home-panel card shows a visible "Proposed" chip and routes to the
 * services-page anchor, never to a separate `/factory-directory` route —
 * that route deliberately does not exist while Direction 3 is unapproved.
 *
 * Copy is translatable via `threeChoice.*` keys. The component reads from
 * the active locale's dictionary via `getDictionary`, which falls back to
 * English for unknown codes.
 */
type ChoiceShape = {
  readonly id: string;
  readonly dictKey: 'free' | 'paid' | 'directory';
  readonly Icon: LucideIcon;
  readonly href: string;
  readonly status: 'sealed' | 'proposed';
};

const CHOICES: ReadonlyArray<ChoiceShape> = [
  {
    id: 'free',
    dictKey: 'free',
    Icon: Users,
    href: '/services#direction-free',
    status: 'sealed',
  },
  {
    id: 'paid',
    dictKey: 'paid',
    Icon: Briefcase,
    href: '/services#direction-paid',
    status: 'sealed',
  },
  {
    id: 'directory',
    dictKey: 'directory',
    Icon: FolderSearch,
    href: '/services#direction-directory',
    status: 'proposed',
  },
];

export async function ThreeChoicePanel() {
  const locale = await getLocale();
  const dict = getDictionary(locale).threeChoice;

  return (
    <section
      id="three-choice-panel"
      aria-labelledby="three-choice-heading"
      className="relative mx-auto w-full max-w-container px-5 pt-10 pb-6 sm:px-8 sm:pt-14"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold sm:text-xs">
        {dict.eyebrow}
      </p>
      <h2
        id="three-choice-heading"
        className="mt-2 text-2xl font-bold leading-tight text-white drop-shadow sm:text-3xl"
      >
        {dict.heading}
      </h2>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-white/90 drop-shadow sm:text-base">
        {dict.intro}
      </p>

      {/*
        Always stacks 1-column. The site caps every page at
        `max-w-container = 28rem (448px)` with no responsive override, so
        multi-col grids compress legibility sharply. One card per row
        matches the `CoreServices` convention on `/services`.
      */}
      <ul className="mt-6 flex flex-col gap-4">
        {CHOICES.map((c) => {
          const isProposed = c.status === 'proposed';
          const copy = dict[c.dictKey];
          const ariaSuffix = isProposed ? ` — ${dict.statusProposed.toLowerCase()}` : '';
          return (
            <li key={c.id}>
              <Link
                href={c.href}
                aria-label={`${copy.name}${ariaSuffix}: ${copy.summary}`}
                className={cn(
                  'group block h-full rounded-2xl border p-4 shadow-xl transition focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black/40 sm:p-5',
                  isProposed
                    ? 'border-dashed border-brand-gold/40 bg-neutral-900/70 hover:border-brand-gold/70'
                    : 'border-brand-card-border bg-brand-card-dark hover:border-brand-gold/70',
                )}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      'inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg ring-1',
                      isProposed
                        ? 'bg-neutral-700/30 text-neutral-300 ring-neutral-500/40'
                        : 'bg-brand-gold/15 text-brand-gold ring-brand-gold/40',
                    )}
                  >
                    <c.Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="mt-0.5 flex-1 text-sm font-bold leading-snug text-white sm:text-base">
                    {copy.name}
                  </h3>
                  {isProposed ? (
                    <span className="inline-flex flex-none items-center rounded-full bg-neutral-700/70 px-2 py-0.5 text-[0.55rem] font-bold uppercase tracking-wider text-amber-200 ring-1 ring-amber-300/40">
                      {dict.statusProposed}
                    </span>
                  ) : null}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-neutral-200 sm:text-sm">
                  {copy.summary}
                </p>
                <p
                  className={cn(
                    'mt-4 inline-flex items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-wider',
                    isProposed ? 'text-amber-200' : 'text-brand-gold',
                  )}
                >
                  {isProposed ? dict.ctaProposed : dict.ctaSealed}
                  <ArrowRight
                    className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
