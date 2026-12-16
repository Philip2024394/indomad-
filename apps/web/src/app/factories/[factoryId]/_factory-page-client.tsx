'use client';

import * as React from 'react';
import { Fragment } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Package, ShoppingBag } from 'lucide-react';
import { formatProductPrice } from '@/lib/im-cart/format-product-price';
import { addToCart } from '@/lib/im-cart/cart-store';
import { useCartDrawer } from '@/components/cart/cart-drawer-provider';
import type { MockGalleryTile } from '@/lib/im-factory/build-mock-gallery-tiles';

type AssociatedProduct = {
  readonly id: string;
  readonly name: string;
  readonly short_description: string;
  readonly image_url: string | null;
  readonly category_slug: string;
  /** Price inputs — forwarded from the catalogue record. See
   *  `resolveAssociatedProducts`. `formatProductPrice` decides whether
   *  to render a currency figure or "Price on request". */
  readonly price_minor_en: number;
  readonly currency_en: string;
  readonly price_basis?: 'prototype_mock' | 'indicative_reference' | 'supplier_confirmed';
  readonly is_research_sample?: boolean;
  readonly is_mock?: boolean;
  /** Quick-add cart inputs — pseudonymised at the resolver boundary. */
  readonly supplier_opaque_id?: string;
  readonly supplier_display_name?: string;
  readonly weight_grams?: number | null;
};

/** Union of a real resolved tile and a synthesised mock placeholder.
 *  The placeholder carries extra render hints (tint + aspect ratio)
 *  so the Pinterest-style gallery has varying heights. */
type GalleryTile = AssociatedProduct | MockGalleryTile;

function isMockPlaceholder(t: GalleryTile): t is MockGalleryTile {
  return (t as MockGalleryTile).is_mock_placeholder === true;
}

/** Interstitial banner tile pointing to another published factory.
 *  Rendered inline inside the masonry at seeded-stable positions. */
type OtherFactoryBanner = {
  readonly id: string;
  readonly name: string;
  readonly image_url: string | null;
  readonly short_description: string;
};

/** Small FNV-1a-ish string hash → seed for the mulberry32 PRNG below.
 *  Seeded by `factory.id` so the banner ordering is deterministic on
 *  every render of the same factory page (no layout thrash on
 *  navigation) but differs between factories. */
function hashSeed(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic Fisher–Yates shuffle, PRNG-seeded. */
function seededShuffle<T>(arr: ReadonlyArray<T>, rand: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = a[i] as T;
    a[i] = a[j] as T;
    a[j] = tmp;
  }
  return a;
}

/**
 * Phase E — quick-add from the factory profile.
 *
 * Owner direction 2026-12-16: a buyer must be able to add products
 * from the factory profile itself, not just the product detail page.
 * This is a small floating affordance inside the tile — it stops
 * event propagation so the surrounding Link to /find-products/[id]
 * does not fire when the buyer taps "Add".
 *
 * Addability gate (same doctrine as the product page):
 *   - price_basis MUST be 'supplier_confirmed' (never add a
 *     price-on-request item to the cart)
 *   - is_research_sample MUST be false
 *   - is_mock MUST be false
 *   - supplier_opaque_id MUST be present (resolver provides it;
 *     mock-gallery placeholders do not have one so quick-add is
 *     automatically suppressed on those tiles)
 *
 * On click: writes a 1-unit cart line via the existing localStorage
 * store (addToCart) and opens the global cart drawer so the buyer
 * sees the "proof" of what they just added.
 */
function QuickAddButton({
  productId,
  name,
  short,
  priceMinor,
  currency,
  imageUrl,
  supplierOpaqueId,
  supplierDisplayName,
  weightGrams,
}: {
  productId: string;
  name: string;
  short: string;
  priceMinor: number;
  currency: string;
  imageUrl: string | null;
  supplierOpaqueId: string;
  supplierDisplayName: string;
  weightGrams: number | null;
}) {
  const { openCart } = useCartDrawer();
  const [confirming, setConfirming] = React.useState(false);

  const handle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart({
      kind: 'product',
      id: productId,
      supplier_id: supplierOpaqueId,
      supplier_slug: supplierOpaqueId,
      supplier_display_name: supplierDisplayName,
      name,
      price_minor: priceMinor,
      currency,
      image_url: imageUrl,
      quantity: 1,
      variants: [],
      description: short,
      weight_grams: weightGrams,
    });
    setConfirming(true);
    window.setTimeout(() => setConfirming(false), 1600);
    openCart();
  };

  return (
    <button
      type="button"
      onClick={handle}
      data-im-quick-add
      data-product-id={productId}
      aria-label={`Add ${name} to cart`}
      className={
        confirming
          ? 'absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-emerald-500 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-navy shadow-md'
          : 'absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-brand-gold px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-navy shadow-md transition hover:bg-brand-gold-deep'
      }
    >
      {confirming ? (
        <>
          <Check className="h-3 w-3" aria-hidden="true" />
          Added
        </>
      ) : (
        <>
          <ShoppingBag className="h-3 w-3" aria-hidden="true" />
          Add
        </>
      )}
    </button>
  );
}

/** Return a set of masonry indices at which banners should appear.
 *  Rule: banner every ~5 tiles, capped at min(4, banners.length),
 *  skipping position 0 so the first tile is always a product. */
function pickBannerSlots(
  tileCount: number,
  bannerCount: number,
): ReadonlyArray<number> {
  if (tileCount < 3 || bannerCount === 0) return [];
  const slots: number[] = [];
  const cap = Math.min(bannerCount, 4);
  for (let i = 1; i <= cap; i++) {
    const pos = i * 5;
    if (pos < tileCount) slots.push(pos);
  }
  return slots;
}

/**
 * Factory detail page — client component.
 *
 * Every factual-claim block renders with its basis flag visible. A
 * verified supplier badge may render alongside MOCK indicators on the
 * same page — supplier verification ≠ listing authenticity.
 * Classification (manufacturer / factory / workshop / cooperative /
 * agricultural producer / exporter / trading company / intermediary /
 * state-owned enterprise / GI organisation) is displayed as a seller
 * declaration unless the `classification.status` is
 * `classification_verified`.
 *
 * Research-sample records surface a Research-sample disclosure block
 * and the Ask Seller CTA is gated — no real supplier contact is made
 * from a research-sample profile.
 */
export function FactoryDetailClient({
  factoryId,
  publicDisplayName,
  galleryTiles,
  otherFactories = [],
}: {
  factoryId: string;
  publicDisplayName: string;
  galleryTiles: ReadonlyArray<GalleryTile>;
  otherFactories?: ReadonlyArray<OtherFactoryBanner>;
}) {
  // Owner 2026-12-15 — interstitial "other factory" banners interleaved
  // into the masonry at seeded-stable positions. Seed = factoryId so
  // every visit to the same page sees the same order (no layout jump).
  const rand = mulberry32(hashSeed(factoryId));
  const shuffledBanners = seededShuffle(otherFactories, rand);
  const bannerSlots = pickBannerSlots(
    galleryTiles.length,
    shuffledBanners.length,
  );
  const bannerAt = new Map<number, OtherFactoryBanner>();
  bannerSlots.forEach((pos, i) => {
    const b = shuffledBanners[i];
    if (b) bannerAt.set(pos, b);
  });

  return (
    <article className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
      <Link
        href="/factories"
        className="inline-flex items-center gap-1 text-[0.72rem] font-semibold text-brand-gold hover:text-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold rounded"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Back to factories
      </Link>

      <header className="mt-4">
        <h1 className="text-xl font-bold text-brand-cream sm:text-2xl">
          {publicDisplayName}
        </h1>
      </header>

      {/* Product gallery — Pinterest-style masonry.
       *
       * Owner authorisation 2026-12-15:
       *   - Real `associated_product_ids` render as tiles that link to
       *     `/find-products/[id]` (canonical product record — never
       *     duplicated here).
       *   - If no products are associated yet, synthesise placeholder
       *     tiles from `factory.products_manufactured` so the gallery
       *     is populated. Every placeholder honours the price doctrine
       *     ("Price on request" via `formatProductPrice`) and links to
       *     the real `mock-01` demo product so the click-through flow
       *     is end-to-end even on an unlinked factory.
       *   - CSS `columns-*` layout gives a true masonry — tiles keep
       *     their natural aspect-ratio, producing varied heights. */}
      <section className="mt-6">
        {galleryTiles.length === 0 ? (
          <p className="mt-3 flex items-start gap-2 text-[0.78rem] italic leading-relaxed text-brand-cream/60">
            <Package
              className="mt-0.5 h-3.5 w-3.5 flex-shrink-0"
              aria-hidden="true"
            />
            No products have been associated with this factory yet. HQ adds
            products from the main catalogue — the same product record is
            never duplicated.
          </p>
        ) : (
          <div
            className="[column-gap:0.75rem] columns-2 sm:columns-3 lg:columns-4 xl:columns-5"
          >
            {galleryTiles.map((p, index) => {
              const priceDisplay = formatProductPrice({
                product: {
                  price_basis: p.price_basis,
                  is_research_sample: p.is_research_sample,
                  is_mock: p.is_mock,
                },
                priceMinor: p.price_minor_en,
                currency: p.currency_en,
                locale: 'en',
              });
              const placeholder = isMockPlaceholder(p);
              const banner = bannerAt.get(index);
              return (
                <Fragment key={`frag-${p.id}-${index}`}>
                  {banner ? (
                    <Link
                      key={`banner-${banner.id}`}
                      href={`/factories/${encodeURIComponent(banner.id)}`}
                      prefetch={false}
                      data-banner-factory-id={banner.id}
                      className="mb-3 block break-inside-avoid overflow-hidden rounded-lg border border-brand-gold/30 bg-brand-navy-card transition hover:border-brand-gold"
                    >
                      <div
                        className="relative w-full bg-white"
                        style={{ aspectRatio: '1 / 1' }}
                      >
                        {banner.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={banner.image_url}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover opacity-80"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-navy to-brand-navy-card" />
                        )}
                        <span className="absolute left-1 top-1 rounded-sm bg-brand-gold/90 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-brand-navy">
                          Another factory
                        </span>
                      </div>
                      <div className="p-2">
                        <p className="line-clamp-2 text-[11px] font-semibold text-brand-gold">
                          {banner.name}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[10px] text-brand-cream/60">
                          {banner.short_description}
                        </p>
                      </div>
                    </Link>
                  ) : null}
                <div
                  className="mb-3 break-inside-avoid overflow-hidden rounded-lg border border-white/10 bg-brand-navy-card transition hover:border-brand-gold/60"
                >
                  <Link
                    href={`/find-products/${p.id}`}
                    prefetch={false}
                    className="block"
                    data-factory-id={factoryId}
                    data-product-id={p.id}
                    data-placeholder={placeholder ? 'true' : 'false'}
                  >
                    <div
                      className="relative w-full bg-white"
                      style={{
                        aspectRatio: placeholder ? p.aspect_ratio : '1 / 1',
                      }}
                    >
                      {!placeholder &&
                      p.price_basis === 'supplier_confirmed' &&
                      !p.is_research_sample &&
                      !p.is_mock &&
                      p.supplier_opaque_id &&
                      p.supplier_display_name ? (
                        <QuickAddButton
                          productId={p.id}
                          name={p.name}
                          short={p.short_description}
                          priceMinor={p.price_minor_en}
                          currency={p.currency_en}
                          imageUrl={p.image_url}
                          supplierOpaqueId={p.supplier_opaque_id}
                          supplierDisplayName={p.supplier_display_name}
                          weightGrams={p.weight_grams ?? null}
                        />
                      ) : null}
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.image_url}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain"
                        />
                      ) : placeholder ? (
                        <div
                          className={`flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br ${p.placeholder_tint} px-3 text-center`}
                        >
                          <Package
                            className="h-5 w-5 text-brand-gold/80"
                            aria-hidden="true"
                          />
                          <p className="line-clamp-3 text-[10px] font-semibold uppercase tracking-wider text-brand-cream/90">
                            {p.name}
                          </p>
                        </div>
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] uppercase tracking-wider text-brand-gold/70">
                          No image
                        </div>
                      )}
                    </div>
                    <div className="p-2">
                      <p className="line-clamp-2 text-[11px] font-semibold text-brand-cream">
                        {p.name}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[10px] text-brand-cream/60">
                        {p.short_description}
                      </p>
                      <p
                        className={`mt-1.5 text-[11px] font-bold ${
                          priceDisplay.kind === 'formatted'
                            ? 'text-brand-gold'
                            : 'italic text-brand-cream/60'
                        }`}
                      >
                        {priceDisplay.text}
                      </p>
                    </div>
                  </Link>
                </div>
                </Fragment>
              );
            })}
          </div>
        )}
      </section>
    </article>
  );
}
