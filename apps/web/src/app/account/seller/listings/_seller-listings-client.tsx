'use client';

/**
 * Seller dashboard: lists all drafts owned by the current demo account.
 *
 * Reads `im_seller_listings_v1` localStorage via the seller-listings
 * store, filtered by current `account.id`. CRUD controls: new / edit
 * (status toggle) / delete. Replaces the previous DashboardPlaceholder
 * — compare commits in src/components/account/dashboard-placeholder.tsx.
 */

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Package, Plus, Trash2, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import {
  listForSeller,
  deleteListing,
  updateListing,
  subscribe,
} from '@/lib/im-seller-listings/store';
import {
  SELLER_LISTING_CATEGORY_LABELS,
  type ImSellerListing,
} from '@/lib/im-seller-listings/types';
import { formatPrice } from '@/lib/im-cart/format-price';

function useListings(sellerId: string | null): ImSellerListing[] {
  const [listings, setListings] = React.useState<ImSellerListing[]>([]);
  React.useEffect(() => {
    if (!sellerId) {
      setListings([]);
      return;
    }
    const refresh = () => setListings(listForSeller(sellerId));
    refresh();
    const unsub = subscribe(refresh);
    return unsub;
  }, [sellerId]);
  return listings;
}

export function SellerListingsClient() {
  const { account } = useAccount();
  const params = useSearchParams();
  const createdId = params?.get('created') ?? null;
  const listings = useListings(account?.id ?? null);

  if (!account) {
    return (
      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <header>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            Seller dashboard
          </p>
          <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
            Sign in to see your listings
          </h1>
          <p className="mt-2 text-sm text-brand-cream/70">
            Listings are owned by your seller account. Sign in or register as
            a seller first.
          </p>
        </header>
        <div className="mt-6 flex gap-3">
          <Link
            href="/register/seller"
            className="inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
          >
            Register as a seller
          </Link>
        </div>
      </section>
    );
  }

  const hasSeller = account.roles.includes('seller') && account.seller !== null;

  return (
    <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 pb-10 sm:pt-28">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            Seller dashboard
          </p>
          <h1 className="mt-1 flex items-center gap-2 text-xl font-bold text-brand-cream sm:text-2xl">
            <Package className="h-5 w-5 text-brand-gold" aria-hidden="true" />
            My listings
          </h1>
          <p className="mt-2 text-[0.75rem] leading-relaxed text-brand-cream/70">
            Product listings you have created. Demo-mode drafts are stored
            locally in this browser; they appear in /find-products with a
            visible DEMO · DRAFT badge so they cannot be mistaken for
            real, HQ-reviewed listings.
          </p>
        </div>
        {hasSeller ? (
          <Link
            href="/account/seller/listings/new"
            className="inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            New listing
          </Link>
        ) : null}
      </header>

      {createdId && listings.some((l) => l.id === createdId) ? (
        <div className="mt-4 inline-flex items-center gap-2 rounded-md border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-[0.75rem] text-emerald-100">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Listing saved. It is now visible on /find-products as DEMO · DRAFT.
        </div>
      ) : null}

      {!hasSeller ? (
        <div className="mt-6 rounded-xl border border-amber-200/40 bg-amber-200/5 p-5 text-[0.75rem] text-amber-50">
          Add a seller profile to this account before you can create
          listings.
          <div className="mt-3">
            <Link
              href="/register/seller"
              className="inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
            >
              Add seller profile
            </Link>
          </div>
        </div>
      ) : listings.length === 0 ? (
        <div className="mt-6 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-6 text-center">
          <p className="text-sm text-brand-cream/70">
            You haven&apos;t created any listings yet.
          </p>
          <Link
            href="/account/seller/listings/new"
            className="mt-4 inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            Create your first listing
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {listings.map((l) => (
            <ListingRow key={l.id} listing={l} />
          ))}
        </ul>
      )}
    </section>
  );
}

function ListingRow({ listing }: { listing: ImSellerListing }) {
  const [busy, setBusy] = React.useState(false);

  function toggleVisibility() {
    setBusy(true);
    updateListing(listing.id, {
      status: listing.status === 'DEMO_VISIBLE' ? 'DRAFT' : 'DEMO_VISIBLE',
    });
    setBusy(false);
  }

  function remove() {
    if (!window.confirm(`Delete "${listing.name}"? This cannot be undone.`)) return;
    deleteListing(listing.id);
  }

  const priceLabel = formatPrice({
    priceMinor: listing.price_minor,
    currency: listing.currency,
    locale: 'en',
  });

  const cover = listing.image_urls[0] ?? null;

  return (
    <li className="flex items-start gap-3 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-3">
      <div className="h-24 w-24 flex-none overflow-hidden rounded-md bg-brand-navy-card">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[0.55rem] italic text-brand-cream/50">
            No image
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-brand-cream">{listing.name}</p>
            <p className="text-[0.68rem] uppercase tracking-wide text-brand-cream/60">
              {SELLER_LISTING_CATEGORY_LABELS[listing.category]}
              {' · '}
              <span
                className={
                  listing.status === 'DEMO_VISIBLE'
                    ? 'text-emerald-300'
                    : 'text-brand-cream/50'
                }
              >
                {listing.status === 'DEMO_VISIBLE'
                  ? 'Visible in /find-products'
                  : 'Hidden (draft only)'}
              </span>
            </p>
          </div>
          <p className="whitespace-nowrap text-sm font-bold text-brand-gold">{priceLabel}</p>
        </div>
        <p className="mt-1 line-clamp-2 text-[0.72rem] text-brand-cream/70">
          {listing.short_description}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={toggleVisibility}
            className="inline-flex items-center gap-1 rounded-md border border-brand-card-border bg-brand-card-dark/80 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-brand-cream/80 hover:border-brand-gold/40"
          >
            {listing.status === 'DEMO_VISIBLE' ? (
              <>
                <EyeOff className="h-3 w-3" aria-hidden="true" />
                Hide
              </>
            ) : (
              <>
                <Eye className="h-3 w-3" aria-hidden="true" />
                Make visible
              </>
            )}
          </button>
          <Link
            href={`/find-products/${listing.id}`}
            className="inline-flex items-center gap-1 rounded-md border border-brand-card-border bg-brand-card-dark/80 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-brand-cream/80 hover:border-brand-gold/40"
          >
            <Eye className="h-3 w-3" aria-hidden="true" />
            Preview
          </Link>
          <button
            type="button"
            onClick={remove}
            className="inline-flex items-center gap-1 rounded-md border border-red-400/40 bg-red-500/10 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-red-200 hover:bg-red-500/20"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>
    </li>
  );
}
