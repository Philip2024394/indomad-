'use client';

/**
 * Client-side section that appends demo-visible seller drafts to the
 * /find-products directory. Deliberately separate from the server-
 * rendered mock-catalogue list above it so the four-state honesty
 * framework stays explicit:
 *
 *   • Mocks (IM_MOCK_PRODUCTS, is_mock:true, hand-authored)
 *   • + DEMO · DRAFT seller drafts (localStorage, is_mock:true)
 *
 * Neither is a real, HQ-reviewed listing. Both carry visible honest
 * indicators so the owner can inspect the full seller→buyer loop on
 * localhost without the risk of a fabricated listing looking genuine.
 */

import * as React from 'react';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import {
  listAllDemoVisibleListings,
  subscribe,
} from '@/lib/im-seller-listings/store';
import {
  SELLER_LISTING_CATEGORY_LABELS,
  type ImSellerListing,
} from '@/lib/im-seller-listings/types';
import { formatPrice } from '@/lib/im-cart/format-price';

interface SellerDraftsSectionProps {
  locale: 'en' | 'id';
}

export function SellerDraftsSection({ locale }: SellerDraftsSectionProps) {
  const [listings, setListings] = React.useState<ImSellerListing[]>([]);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const refresh = () => setListings(listAllDemoVisibleListings());
    refresh();
    return subscribe(refresh);
  }, []);

  // SSR renders nothing — the drafts live in localStorage and are not
  // present on the server. Hydration adds them in. Using `mounted`
  // suppresses the hydration mismatch (server: empty, client: drafts).
  if (!mounted || listings.length === 0) return null;

  return (
    <section
      aria-label="Your demo-mode seller listings"
      className="relative z-10 mx-auto mt-10 w-full max-w-container px-4"
    >
      <header className="border-t border-brand-card-border/60 pt-6">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Demo · seller drafts
        </p>
        <h2 className="mt-1 text-lg font-bold text-brand-cream">
          Local seller drafts on this browser
        </h2>
        <p className="mt-1 text-[0.7rem] leading-relaxed text-brand-cream/60">
          These are listings a seller created from this browser only.
          They are not real, HQ-reviewed listings and no real buyer sees
          them. Every row below is flagged{' '}
          <span className="font-bold text-amber-200">DEMO · DRAFT</span>.
        </p>
      </header>
      <ul className="mt-3 flex flex-col divide-y divide-brand-card-border/60">
        {listings.map((l) => (
          <li key={l.id}>
            <DraftCard listing={l} locale={locale} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function DraftCard({ listing, locale }: { listing: ImSellerListing; locale: 'en' | 'id' }) {
  const priceLabel = formatPrice({
    priceMinor: listing.price_minor,
    currency: listing.currency,
    locale,
  });
  const cover = listing.image_urls[0] ?? null;
  const cityRegion = [listing.city, listing.region].filter(Boolean).join(' · ');
  const href = `/find-products/${listing.id}`;

  return (
    <article
      data-mock="true"
      data-draft="true"
      className="group relative flex items-start gap-3 rounded-sm py-3 transition hover:bg-white/5 focus-within:bg-white/5"
    >
      <div className="flex-none" style={{ width: 140 }}>
        <Link
          href={href}
          aria-label={`${listing.name} — open listing preview`}
          tabIndex={-1}
          className="block focus:outline-none"
        >
          <div
            className="relative overflow-hidden rounded-md bg-gradient-to-br from-brand-navy-card to-brand-navy"
            style={{ width: 140, height: 140 }}
          >
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cover}
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            ) : null}
            <span className="absolute left-1.5 top-1.5 inline-block rounded-sm bg-amber-300 px-1.5 py-[2px] text-[0.55rem] font-bold uppercase tracking-[0.1em] text-brand-navy shadow">
              DEMO · DRAFT
            </span>
          </div>
        </Link>
        <p className="mt-1.5 text-[0.55rem] italic leading-tight text-brand-cream/50">
          Local demo listing · not HQ-reviewed
        </p>
      </div>

      <Link
        href={href}
        className="flex min-w-0 flex-1 flex-col justify-between py-0.5 rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
      >
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-sm font-bold leading-tight text-brand-cream">
            {listing.name}
          </h3>
          <p className="mt-1 line-clamp-2 text-[0.72rem] leading-snug text-brand-cream/70">
            {listing.short_description}
          </p>
          <p className="mt-1 text-[0.62rem] uppercase tracking-wide text-brand-cream/50">
            {SELLER_LISTING_CATEGORY_LABELS[listing.category]} ·{' '}
            {listing.seller_display_name}
          </p>
        </div>
        <div className="mt-2 min-w-0 space-y-0.5">
          {cityRegion ? (
            <p className="inline-flex items-center gap-1 text-[0.68rem] text-brand-cream/70">
              <MapPin className="h-3 w-3 flex-none" aria-hidden="true" />
              {cityRegion}
            </p>
          ) : null}
          <p className="whitespace-nowrap text-xl font-bold text-brand-gold">{priceLabel}</p>
          <p className="text-[0.6rem] italic text-brand-cream/60">
            Price entered by seller · not independently verified
          </p>
        </div>
      </Link>
    </article>
  );
}
