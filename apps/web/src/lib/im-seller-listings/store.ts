/**
 * Local-only seller-listings store — localStorage demo scaffold.
 *
 * Scoped by current demo-account id so reads only return listings
 * created by the signed-in seller. No cross-user visibility beyond
 * the same browser. Supabase replacement swaps the backend without a
 * signature change.
 *
 * Stage boundary: this store is OWNED by the seller. The /find-products
 * directory also reads it (via listAllDemoVisibleListings) so the
 * owner can see draft listings merged with the hand-authored mock
 * catalogue when inspecting the full buy/sell flow on localhost.
 */

'use client';

import type {
  ImSellerListing,
  ImSellerListingDraftInput,
  ImSellerListingStatus,
} from './types';

const STORAGE_KEY = 'im_seller_listings_v1';

function nowIso(): string {
  return new Date().toISOString();
}

function newId(seed: string): string {
  // Human-readable + collision-resistant enough for a localStorage demo.
  const t = Date.now().toString(36);
  const r = Math.random().toString(36).slice(2, 7);
  const safe = seed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return `sl-${safe || 'listing'}-${t}${r}`;
}

function readAll(): ImSellerListing[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    // Shape guard — a stray entry without `id` is dropped.
    return (parsed as ImSellerListing[]).filter(
      (l) => l && typeof l.id === 'string' && typeof l.seller_account_id === 'string',
    );
  } catch {
    return [];
  }
}

function writeAll(list: ImSellerListing[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent('im:seller-listings-changed'));
  } catch {
    /* quota / disabled — demo only */
  }
}

/**
 * All listings created by the given seller account, newest first.
 */
export function listForSeller(sellerAccountId: string): ImSellerListing[] {
  return readAll()
    .filter((l) => l.seller_account_id === sellerAccountId)
    .sort((a, b) => b.created_at_iso.localeCompare(a.created_at_iso));
}

/**
 * All listings currently flagged DEMO_VISIBLE across every seller on
 * this browser. Used by /find-products to surface drafts next to the
 * hand-authored mock catalogue.
 */
export function listAllDemoVisibleListings(): ImSellerListing[] {
  return readAll()
    .filter((l) => l.status === 'DEMO_VISIBLE')
    .sort((a, b) => b.created_at_iso.localeCompare(a.created_at_iso));
}

export function getListing(id: string): ImSellerListing | null {
  return readAll().find((l) => l.id === id) ?? null;
}

export interface CreateListingArgs {
  readonly input: ImSellerListingDraftInput;
  readonly sellerAccountId: string;
  readonly sellerDisplayName: string;
  readonly city: string | null;
  readonly region: string | null;
  readonly country: string;
}

export function createListing(args: CreateListingArgs): ImSellerListing {
  const listing: ImSellerListing = {
    id: newId(args.input.name),
    seller_account_id: args.sellerAccountId,
    seller_display_name: args.sellerDisplayName,
    name: args.input.name,
    short_description: args.input.short_description,
    long_description: args.input.long_description,
    category: args.input.category,
    price_minor: args.input.price_minor,
    currency: args.input.currency,
    city: args.city,
    region: args.region,
    country: args.country,
    image_urls: args.input.image_urls,
    // Default to DEMO_VISIBLE so the owner's inspection flow sees the
    // listing in /find-products immediately. The seller can hide it
    // again via the dashboard (status → DRAFT) which simulates the
    // real system's unpublish.
    status: 'DEMO_VISIBLE',
    is_mock: true,
    created_at_iso: nowIso(),
    updated_at_iso: nowIso(),
  };
  const next = [listing, ...readAll()];
  writeAll(next);
  return listing;
}

export function updateListing(
  id: string,
  patch: Partial<ImSellerListingDraftInput> & { status?: ImSellerListingStatus },
): ImSellerListing | null {
  const list = readAll();
  const idx = list.findIndex((l) => l.id === id);
  if (idx < 0) return null;
  const prev = list[idx]!;
  const next: ImSellerListing = {
    ...prev,
    ...patch,
    updated_at_iso: nowIso(),
  };
  const updated = [...list];
  updated[idx] = next;
  writeAll(updated);
  return next;
}

export function deleteListing(id: string): void {
  writeAll(readAll().filter((l) => l.id !== id));
}

/** Subscribe helper for components that render dynamic lists. Returns
 *  the unsubscribe fn. */
export function subscribe(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onChange = () => listener();
  window.addEventListener('im:seller-listings-changed', onChange);
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) listener();
  });
  return () => {
    window.removeEventListener('im:seller-listings-changed', onChange);
  };
}
