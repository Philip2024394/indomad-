'use client';

/**
 * Shared list for buyer dashboards: "Saved listings" and
 * "Liked listings". Both are a flat list of listing ids read from the
 * localStorage demo fallback (`im_saves_v1` / `im_likes_v1`); each id
 * is resolved against (a) the mock catalogue or (b) seller-created
 * drafts and rendered as a compact row with its origin tagged — no
 * invented data.
 *
 * If the real `listing_save` / `listing_like` tables come online, the
 * underlying hooks will prefer them — this component only renders
 * what the resolver returns and does not assume the fallback.
 */

import * as React from 'react';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { findMockProduct, type ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import { getListing } from '@/lib/im-seller-listings/store';
import { formatPrice } from '@/lib/im-cart/format-price';
import {
  localListSaved,
  localListLiked,
  subscribeSaves,
  subscribeLikes,
} from '@/lib/im-actions/local-store';
import type { ImSellerListing } from '@/lib/im-seller-listings/types';

type Kind = 'saved' | 'liked';

type ResolvedItem =
  | { kind: 'mock'; product: ImMockProduct }
  | { kind: 'draft'; draft: ImSellerListing }
  | { kind: 'missing'; id: string };

export function SavedLikedList({
  kind,
  accountId,
}: {
  kind: Kind;
  accountId: string;
}) {
  const [ids, setIds] = React.useState<string[]>([]);

  React.useEffect(() => {
    const refresh = () => {
      setIds(kind === 'saved' ? localListSaved(accountId) : localListLiked(accountId));
    };
    refresh();
    const unsub =
      kind === 'saved' ? subscribeSaves(refresh) : subscribeLikes(refresh);
    return unsub;
  }, [kind, accountId]);

  const items: ResolvedItem[] = React.useMemo(() => {
    return ids.map((id): ResolvedItem => {
      const mock = findMockProduct(id);
      if (mock) return { kind: 'mock', product: mock };
      const draft = getListing(id);
      if (draft) return { kind: 'draft', draft };
      return { kind: 'missing', id };
    });
  }, [ids]);

  if (ids.length === 0) {
    return (
      <div className="mt-6 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-6 text-center">
        <p className="text-sm text-brand-cream/70">
          {kind === 'saved'
            ? 'You have not saved any listings yet.'
            : 'You have not liked any listings yet.'}
        </p>
        <Link
          href="/find-products"
          className="mt-4 inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
        >
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <ul className="mt-6 space-y-3">
      {items.map((item, idx) => (
        <li
          key={idx}
          className="rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-3"
        >
          {item.kind === 'mock' ? <MockRow product={item.product} /> : null}
          {item.kind === 'draft' ? <DraftRow draft={item.draft} /> : null}
          {item.kind === 'missing' ? <MissingRow id={item.id} /> : null}
        </li>
      ))}
    </ul>
  );
}

function MockRow({ product }: { product: ImMockProduct }) {
  const priceEntry = product.price_by_locale.en;
  const cover = product.image_urls[0] ?? null;
  return (
    <Link
      href={`/find-products/${product.id}`}
      className="flex items-start gap-3"
    >
      <div className="h-20 w-20 flex-none overflow-hidden rounded-md bg-white">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" className="h-full w-full object-contain" />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-brand-cream">{product.name}</p>
        <p className="mt-0.5 line-clamp-2 text-[0.72rem] text-brand-cream/70">
          {product.short_description}
        </p>
        {/* Owner-sealed 2026-12-16 — city is pseudonymised to '—' in the
         *  public projection (city uniquely identifies a supplier).
         *  Fall back to country-only when city is suppressed. */}
        <p className="mt-1 flex items-center gap-1 text-[0.65rem] text-brand-cream/60">
          <MapPin className="h-3 w-3" aria-hidden="true" />
          {product.supplier.city && product.supplier.city !== '—'
            ? `${product.supplier.city} · ${product.supplier.country}`
            : product.supplier.country}
        </p>
      </div>
      <p className="whitespace-nowrap text-sm font-bold text-brand-gold">
        {formatPrice({
          priceMinor: priceEntry.minor,
          currency: priceEntry.currency,
          locale: 'en',
        })}
      </p>
    </Link>
  );
}

function DraftRow({ draft }: { draft: ImSellerListing }) {
  const cover = draft.image_urls[0] ?? null;
  return (
    <Link
      href={`/find-products/${draft.id}`}
      className="flex items-start gap-3"
    >
      <div className="h-20 w-20 flex-none overflow-hidden rounded-md bg-white">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" className="h-full w-full object-contain" />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-bold text-brand-cream">{draft.name}</p>
          <span className="inline-block rounded-sm border border-amber-300/50 bg-amber-300/10 px-1.5 py-[2px] text-[0.55rem] font-bold uppercase tracking-[0.1em] text-amber-100">
            Demo · Draft
          </span>
        </div>
        <p className="mt-0.5 line-clamp-2 text-[0.72rem] text-brand-cream/70">
          {draft.short_description}
        </p>
        <p className="mt-1 flex items-center gap-1 text-[0.65rem] text-brand-cream/60">
          <MapPin className="h-3 w-3" aria-hidden="true" />
          {[draft.city, draft.country].filter(Boolean).join(' · ')}
        </p>
      </div>
      <p className="whitespace-nowrap text-sm font-bold text-brand-gold">
        {formatPrice({
          priceMinor: draft.price_minor,
          currency: draft.currency,
          locale: 'en',
        })}
      </p>
    </Link>
  );
}

function MissingRow({ id }: { id: string }) {
  return (
    <p className="text-[0.72rem] italic text-brand-cream/50">
      Listing {id} is no longer available.
    </p>
  );
}
