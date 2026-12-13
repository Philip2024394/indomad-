'use client';

/**
 * Client-side fallback for the /find-products/[productId] route.
 *
 * The server tried `findMockProduct(productId)` and got null. Before
 * declaring not-found, the client checks `im_seller_listings_v1` in
 * localStorage — the slug may belong to a demo-mode seller draft
 * created on this browser. If so, render a minimal preview (reusing
 * the four-state DEMO · DRAFT honesty framework). Otherwise show a
 * simple not-found message.
 *
 * This is intentionally a thin preview — not the full product-page
 * layout. It is enough for the owner to inspect the seller→buyer loop
 * on localhost, and clearly signals that the listing is a local demo.
 */

import * as React from 'react';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { getListing } from '@/lib/im-seller-listings/store';
import {
  SELLER_LISTING_CATEGORY_LABELS,
  type ImSellerListing,
} from '@/lib/im-seller-listings/types';
import { formatPrice } from '@/lib/im-cart/format-price';

interface DraftPreviewClientProps {
  productId: string;
  locale: 'en' | 'id';
}

export function DraftPreviewClient({ productId, locale }: DraftPreviewClientProps) {
  const [state, setState] = React.useState<
    { kind: 'loading' } | { kind: 'found'; listing: ImSellerListing } | { kind: 'missing' }
  >({ kind: 'loading' });

  React.useEffect(() => {
    const found = getListing(productId);
    setState(found ? { kind: 'found', listing: found } : { kind: 'missing' });
  }, [productId]);

  if (state.kind === 'loading') {
    return (
      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <p className="text-sm text-brand-cream/60">Loading…</p>
      </section>
    );
  }

  if (state.kind === 'missing') {
    return (
      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <h1 className="text-xl font-bold text-brand-cream sm:text-2xl">
          Listing not found
        </h1>
        <p className="mt-2 text-sm text-brand-cream/70">
          No product in the catalogue, and no demo-mode seller draft with
          that id on this browser.
        </p>
        <Link
          href="/find-products"
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
        >
          Back to all products
        </Link>
      </section>
    );
  }

  const listing = state.listing;
  const priceLabel = formatPrice({
    priceMinor: listing.price_minor,
    currency: listing.currency,
    locale,
  });
  const cover = listing.image_urls[0] ?? null;
  const cityRegion = [listing.city, listing.region].filter(Boolean).join(' · ');

  return (
    <main className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 pb-16 sm:pt-28">
      <Link
        href="/find-products"
        className="text-[0.72rem] font-bold uppercase tracking-wide text-brand-cream/60 hover:text-brand-cream"
      >
        ← Back to all products
      </Link>

      <span className="mt-3 inline-block rounded-sm bg-amber-300 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.1em] text-brand-navy">
        DEMO · DRAFT · local only
      </span>

      <h1 className="mt-2 text-2xl font-bold text-brand-cream sm:text-3xl">
        {listing.name}
      </h1>
      <p className="mt-1 text-[0.72rem] uppercase tracking-wide text-brand-cream/60">
        {SELLER_LISTING_CATEGORY_LABELS[listing.category]} ·{' '}
        {listing.seller_display_name}
      </p>

      <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,420px)_1fr]">
        <div className="aspect-square overflow-hidden rounded-xl bg-brand-navy-card">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={listing.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[0.7rem] italic text-brand-cream/50">
              No image uploaded
            </div>
          )}
        </div>

        <div>
          <p className="text-3xl font-bold text-brand-gold">{priceLabel}</p>
          <p className="mt-1 text-[0.68rem] italic text-brand-cream/60">
            Price entered by seller · not independently verified
          </p>

          {cityRegion ? (
            <p className="mt-4 inline-flex items-center gap-1 text-[0.75rem] text-brand-cream/70">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {cityRegion}, {listing.country}
            </p>
          ) : null}

          <section className="mt-5 space-y-3 text-sm leading-relaxed text-brand-cream/80">
            <p>{listing.short_description}</p>
            {listing.long_description ? (
              <p className="whitespace-pre-wrap">{listing.long_description}</p>
            ) : null}
          </section>

          <div className="mt-6 rounded-xl border border-amber-200/40 bg-amber-200/5 p-4 text-[0.72rem] leading-relaxed text-amber-50">
            This is a local demo listing — stored only in this browser. On
            the real site it would move through DRAFT → PENDING_REVIEW →
            PUBLISHED after HQ identity + business verification. No
            enquiries are routed to a real seller inbox from here.
          </div>
        </div>
      </div>

      {listing.image_urls.length > 1 ? (
        <section className="mt-8">
          <h2 className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-cream/60">
            More images
          </h2>
          <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {listing.image_urls.slice(1).map((src, idx) => (
              <li
                key={idx}
                className="aspect-square overflow-hidden rounded-md border border-brand-card-border bg-brand-navy-card"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-full w-full object-cover" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
