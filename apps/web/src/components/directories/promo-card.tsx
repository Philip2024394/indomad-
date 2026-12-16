import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { PromoCardSpec } from './promo-config';

/**
 * Promo card renderer for the Pinterest-style directories.
 *
 * Sized a touch smaller than listing cards so a scanner can still tell
 * an promoted slot from an organic listing without being manipulated.
 * Carries an explicit badge for every kind (`Sponsored` / `Service` /
 * `Featured collection`) — never disguised as an organic result (§4).
 */
export function PromoCard({ promo }: { promo: PromoCardSpec }) {
  const badge =
    promo.kind === 'sponsored'
      ? 'Sponsored'
      : promo.kind === 'service'
        ? 'IndoniseaMade service'
        : 'Featured collection';

  return (
    <Link
      href={promo.href}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-brand-gold/30 bg-brand-navy-card text-white shadow-md transition hover:-translate-y-0.5 hover:border-brand-gold/60"
    >
      <div
        className={`relative ${
          promo.shape === 'square' ? 'aspect-square' : 'aspect-[4/5]'
        } bg-gradient-to-br ${promo.tint}`}
        aria-hidden="true"
      >
        <span className="absolute left-2 top-2 rounded bg-black/40 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-white/90 sm:text-[9px]">
          {badge}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5 sm:p-3">
        <div className="text-[11px] font-semibold leading-tight text-brand-gold sm:text-sm">
          {promo.title}
        </div>
        <p className="line-clamp-3 text-[10px] leading-snug text-white/80 sm:text-[11px]">
          {promo.body}
        </p>
        <span className="mt-auto inline-flex items-center gap-1 text-[10px] font-semibold text-brand-gold sm:text-[11px]">
          {promo.ctaLabel} <ArrowRight className="h-3 w-3" />
        </span>
      </div>
    </Link>
  );
}
