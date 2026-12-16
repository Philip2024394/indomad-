import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { ActionBar } from '@/components/listing-actions/action-bar';

/**
 * Shared landscape card primitive — used by product / factory / property
 * cards. All three entities adapt their shape to `LandscapeCardProps` so
 * the three directory + rotator surfaces share one layout.
 *
 * Share / Save / Like ActionBar sits directly beneath the 112×112 image
 * tile (owner direction 2026-12-13). Two-link layout: the image and the
 * text column are both Links to `href`; the ActionBar between them is
 * NOT wrapped in a Link so its button clicks don't bubble into the card
 * navigation. The outer `<article>` carries `focus-within` + `group`
 * styling so hover/focus feedback is unified across both links.
 */
export interface LandscapeCardProps {
  readonly href: string;
  readonly ariaLabel: string;
  readonly title: string;
  readonly description: string;
  readonly imageUrl: string | null;
  readonly imageAlt: string;
  readonly locationLine: string | null;
  /** Primary one-line label under location (e.g. price, type, category). */
  readonly primaryLine: string;
  /** Optional caveat line below the primary line (plain English). */
  readonly caveatLine?: string | null;
  /** Optional top-left corner badge (e.g. "MOCK" or category). Defaults
   *  to no badge. */
  readonly cornerBadge?: string | null;
  readonly cornerBadgeTone?: 'brand' | 'warn' | 'neutral';
  /** Auxiliary data attributes forwarded to the root link for QA tooling. */
  readonly dataMock?: boolean;
  readonly dataBasis?: string;
  /** ActionBar wiring — required so Share / Save / Like hit the correct
   *  listing row. `listingId` MUST be the deterministic DB UUID
   *  (ImMockProduct.db_id / ImMockFactory.db_id / ImMockProperty.db_id)
   *  so persistence paths that hit Postgres succeed. The string slug id
   *  used in the URL is NOT a valid UUID and MUST NOT be passed here. */
  readonly listingId: string;
  readonly canonicalUrl: string;
  readonly shareTitle: string;
  readonly shareDescription: string;
  readonly returnTo: string;
  readonly locale?: string;
}

const CORNER_BADGE_CLASSES: Record<'brand' | 'warn' | 'neutral', string> = {
  brand: 'bg-brand-gold text-brand-navy',
  warn: 'bg-amber-200 text-amber-950',
  neutral: 'bg-white/90 text-brand-navy',
};

export function LandscapeCard({
  href,
  ariaLabel,
  title,
  description,
  imageUrl,
  imageAlt,
  locationLine,
  primaryLine,
  caveatLine,
  cornerBadge,
  cornerBadgeTone = 'brand',
  dataMock,
  dataBasis,
  listingId,
  canonicalUrl,
  shareTitle,
  shareDescription,
  returnTo,
  locale,
}: LandscapeCardProps) {
  return (
    <article
      data-mock={dataMock ? 'true' : undefined}
      data-basis={dataBasis}
      className="group relative flex items-start gap-3 rounded-sm py-3 transition hover:bg-white/5 focus-within:bg-white/5"
    >
      <div className="flex-none" style={{ width: 112 }}>
        <Link
          href={href}
          aria-label={ariaLabel}
          tabIndex={-1}
          className="block focus:outline-none"
        >
          <div
            className="relative overflow-hidden rounded-md bg-gradient-to-br from-brand-navy-card to-brand-navy"
            style={{ width: 112, height: 112 }}
          >
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt={imageAlt}
                className="h-full w-full object-contain"
                loading="lazy"
                decoding="async"
              />
            ) : null}
            {cornerBadge ? (
              <span
                className={`absolute left-1.5 top-1.5 inline-block rounded-sm px-1.5 py-[2px] text-[0.55rem] font-bold uppercase tracking-[0.1em] shadow ${CORNER_BADGE_CLASSES[cornerBadgeTone]}`}
              >
                {cornerBadge}
              </span>
            ) : null}
          </div>
        </Link>
        <div className="mt-1.5">
          <ActionBar
            listingId={listingId}
            canonicalUrl={canonicalUrl}
            title={shareTitle}
            description={shareDescription}
            returnTo={returnTo}
            locale={locale}
          />
        </div>
      </div>

      <Link
        href={href}
        aria-label={ariaLabel}
        className="flex min-w-0 flex-1 flex-col justify-between py-0.5 focus:outline-none focus:ring-2 focus:ring-brand-gold rounded-sm"
      >
        <div className="min-w-0">
          <h2 className="line-clamp-2 text-sm font-bold leading-tight text-brand-cream">
            {title}
          </h2>
          <p className="mt-1 line-clamp-2 text-[0.72rem] leading-snug text-brand-cream/70">
            {description}
          </p>
        </div>

        <div className="mt-2 min-w-0 space-y-0.5">
          {locationLine ? (
            <p className="inline-flex items-center gap-1 text-[0.68rem] text-brand-cream/70">
              <MapPin className="h-3 w-3 flex-none" aria-hidden="true" />
              {locationLine}
            </p>
          ) : null}
          <p className="whitespace-nowrap text-sm font-bold text-brand-gold">
            {primaryLine}
          </p>
          {caveatLine ? (
            <p className="line-clamp-2 text-[0.6rem] italic leading-snug text-brand-cream/60">
              {caveatLine}
            </p>
          ) : null}
        </div>
      </Link>
    </article>
  );
}
