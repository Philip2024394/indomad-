import Link from 'next/link';
import { Users, Briefcase, FolderSearch, ArrowRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getLocale } from '@/i18n/get-locale';
import { getDictionary } from '@/i18n/dictionaries';

/**
 * Three commercial directions — Blueprint §44 (v1.4 PROPOSED amendment).
 *
 * Direction 1 — Free HQ-Administered Research        (SEALED)
 * Direction 2 — Paid Professional Services           (SEALED)
 * Direction 3 — Factory Directory Findings           (PROPOSED — NOT on sale)
 *
 * Rendering guarantees enforced below:
 *  - Direction 3 shows a visible "Proposed" chip + "Proposed only:" notice.
 *  - Direction 3 renders NO CTA button, NO checkout, NO cart, NO price input.
 *  - The $9.99 figure is informational copy inside the Proposed Price panel.
 *  - Direction 1 CTA jumps to `/request-quotation?direction=free` so the
 *    quotation page can remember which direction the visitor came from.
 *  - Direction 2 CTA uses `?direction=paid` for the same reason.
 *
 * Copy is translatable — see `directions.*` in `dictionaries/en.ts` and
 * `dictionaries/id.ts`. The component reads the full structured section
 * directly from the dictionary so that nested arrays (points, priceLines)
 * work naturally alongside the string-only `createTranslator` helper.
 * Locale fallback: unknown codes collapse to English via `getDictionary`.
 */

type StaticDirectionShape = {
  readonly id: string;
  readonly status: 'sealed' | 'proposed';
  readonly Icon: LucideIcon;
  readonly priceLabelKey: 'priceLabelFee' | 'priceLabelFees' | 'priceLabelProposed';
  readonly cta?: { readonly href: string };
};

const DIRECTION_SHAPE: ReadonlyArray<
  StaticDirectionShape & { readonly dictKey: 'free' | 'paid' | 'directory' }
> = [
  {
    id: 'direction-free',
    status: 'sealed',
    Icon: Users,
    priceLabelKey: 'priceLabelFee',
    dictKey: 'free',
    cta: { href: '/request-quotation?direction=free' },
  },
  {
    id: 'direction-paid',
    status: 'sealed',
    Icon: Briefcase,
    priceLabelKey: 'priceLabelFees',
    dictKey: 'paid',
    cta: { href: '/request-quotation?direction=paid' },
  },
  {
    id: 'direction-directory',
    status: 'proposed',
    Icon: FolderSearch,
    priceLabelKey: 'priceLabelProposed',
    dictKey: 'directory',
    // No CTA. Direction 3 is a commercial PROPOSAL and MUST NOT present a
    // purchase or quotation path. Removing this constraint requires a
    // blueprint amendment.
  },
];

export async function CommercialDirections() {
  const locale = await getLocale();
  const dict = getDictionary(locale).directions;

  return (
    <section
      id="commercial-directions"
      aria-labelledby="commercial-directions-heading"
      className="relative mx-auto w-full max-w-container px-5 pt-4 pb-10 sm:px-8 sm:pt-6"
    >
      <div className="mb-6 sm:mb-8">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold sm:text-xs">
          {dict.eyebrow}
        </p>
        <h2
          id="commercial-directions-heading"
          className="mt-2 text-2xl font-bold leading-tight text-white sm:text-3xl"
        >
          {dict.heading}
        </h2>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-neutral-200 sm:text-base">
          {dict.intro}
        </p>
      </div>

      <ul className="space-y-6">
        {DIRECTION_SHAPE.map((shape) => {
          const d = dict[shape.dictKey];
          const isProposed = shape.status === 'proposed';
          const priceLabel = dict[shape.priceLabelKey];
          const proposedNotice =
            shape.dictKey === 'directory' ? dict.directory.proposedNotice : undefined;

          return (
            <li
              key={shape.id}
              id={shape.id}
              className={cn(
                'relative scroll-mt-24 overflow-hidden rounded-2xl border p-5 shadow-xl sm:p-7',
                isProposed
                  ? 'border-dashed border-brand-gold/40 bg-neutral-900/70'
                  : 'border-brand-card-border bg-brand-card-dark',
              )}
            >
              <div className="relative flex items-start gap-3">
                <span
                  className={cn(
                    'inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg ring-1',
                    isProposed
                      ? 'bg-neutral-700/30 text-neutral-300 ring-neutral-500/40'
                      : 'bg-brand-gold/15 text-brand-gold ring-brand-gold/40',
                  )}
                >
                  <shape.Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      'text-[0.62rem] font-semibold uppercase tracking-[0.2em]',
                      isProposed ? 'text-neutral-400' : 'text-brand-gold',
                    )}
                  >
                    {d.number} · {d.tag}
                  </p>
                  <h3 className="mt-1 text-base font-bold leading-snug text-white sm:text-lg">
                    {d.name}
                  </h3>
                </div>
                <span
                  className={cn(
                    'ml-auto inline-flex flex-none items-center rounded-full px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-wider',
                    isProposed
                      ? 'bg-neutral-700/70 text-amber-200 ring-1 ring-amber-300/40'
                      : 'bg-brand-gold/20 text-brand-gold ring-1 ring-brand-gold/40',
                  )}
                >
                  {isProposed ? dict.statusProposed : dict.statusSealed}
                </span>
              </div>

              <p className="relative mt-4 text-sm leading-relaxed text-neutral-200">
                {d.description}
              </p>

              <p className="relative mt-3 text-[0.72rem] font-semibold uppercase tracking-wider text-brand-gold/90">
                {d.bestFor}
              </p>

              <div
                className={cn(
                  'relative mt-4 rounded-lg border px-4 py-3',
                  isProposed
                    ? 'border-amber-300/30 bg-amber-300/5'
                    : 'border-brand-gold/25 bg-brand-gold/5',
                )}
              >
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
                  {priceLabel}
                </p>
                <ul className="mt-1.5 space-y-0.5 text-sm font-semibold leading-snug text-white">
                  {d.priceLines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>

              <ul className="relative mt-4 space-y-1.5 text-sm leading-relaxed text-neutral-200">
                {d.points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span
                      className="mt-2 h-1 w-1 flex-none rounded-full bg-brand-gold"
                      aria-hidden="true"
                    />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>

              {proposedNotice ? (
                <p className="relative mt-4 rounded-md border border-amber-300/30 bg-amber-300/5 px-3 py-2 text-[0.72rem] leading-snug text-amber-100">
                  <span className="font-bold uppercase tracking-wider text-amber-200">
                    {dict.proposedOnlyLabel}
                  </span>{' '}
                  {proposedNotice}
                </p>
              ) : null}

              {shape.cta && 'ctaLabel' in d ? (
                <div className="relative mt-5">
                  <Link
                    href={shape.cta.href}
                    className="inline-flex items-center gap-2 rounded-full bg-brand-gold px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-brand-navy shadow transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black/20"
                  >
                    {d.ctaLabel}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
