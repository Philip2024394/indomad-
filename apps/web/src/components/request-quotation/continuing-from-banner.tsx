import { Users, Briefcase } from 'lucide-react';
import { getLocale } from '@/i18n/get-locale';
import { getDictionary } from '@/i18n/dictionaries';
import type { QuotationDirection } from './direction';

/**
 * Banner shown at the top of the Request a Quote page when the visitor
 * arrived from one of the sealed commercial directions on `/services`.
 *
 * The purpose is service-retention — the visitor should see confirmation
 * that we know which direction they came from, without having the form
 * silently prefilled with assumed services (that would mislead, because
 * the 10 quotation services are a finer-grained map than the three
 * commercial directions).
 *
 * Only the two SEALED directions can produce this banner. Direction 3
 * (Factory Directory Findings) is PROPOSED and does NOT link to the
 * quotation flow, so this component will never render for it.
 */
export async function ContinuingFromBanner({
  direction,
}: {
  direction: QuotationDirection | null;
}) {
  if (direction !== 'free' && direction !== 'paid') return null;

  const locale = await getLocale();
  const copy = getDictionary(locale).requestQuotation;
  const nameLabel = direction === 'free' ? copy.continuingFromFree : copy.continuingFromPaid;
  const Icon = direction === 'free' ? Users : Briefcase;

  return (
    <section
      aria-label={`${copy.continuingFromLabel}: ${nameLabel}`}
      className="relative mx-auto w-full max-w-container px-5 pt-2 sm:px-8"
    >
      <div className="rounded-xl border border-brand-gold/30 bg-brand-gold/10 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span
            className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/20 text-brand-gold ring-1 ring-brand-gold/50"
            aria-hidden="true"
          >
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
              {copy.continuingFromLabel}
            </p>
            <p className="mt-1 text-base font-bold leading-snug text-white sm:text-lg">
              {nameLabel}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-neutral-200 sm:text-sm">
              {copy.continuingFromHelper}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
