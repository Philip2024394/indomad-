'use client';

// src/app/cart/_cart-client.tsx
//
// Client UI for the enquiry cart. Mirrors the x-rated cart row design
// (image + name + supplier + line price + −/qty/+ stepper + remove)
// and groups the subtotal by currency so a mixed-locale cart still
// reports accurately.

import * as React from 'react';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { Trash2, ArrowRight } from 'lucide-react';
import {
  getCart,
  subscribe,
  removeFromCart,
  setQuantity,
  clearCart,
} from '@/lib/im-cart/cart-store';
import { formatPrice } from '@/lib/im-cart/format-price';
import type { ImCartItem } from '@/lib/im-cart/cart-types';
import { ProductMarquee, type ProductMarqueeItem } from '@/components/landing/product-marquee';
import {
  calculateShipping,
  SHIPPING_ZONE_OPTIONS,
  type ShippingZone,
} from '@/lib/im-cart/shipping-rates';

const SHIPPING_ZONE_STORAGE_KEY = 'im_shipping_zone_v1';

// Directory feed surfaced inside the cart empty-state + purchase-
// eligibility allowlist for the checkout path both arrive as server-
// rendered props from `/cart/page.tsx`. Owner directive 2026-12-14
// Phase 2C.2: "Public components must use approved public product
// accessors. Cart and checkout must independently reject research
// samples and products without supplier-confirmed purchasing
// eligibility." The client bundle no longer embeds IM_MOCK_PRODUCTS.

const EMPTY: ReadonlyArray<ImCartItem> = [];

function useCart(): ReadonlyArray<ImCartItem> {
  return useSyncExternalStore(
    subscribe,
    getCart,
    () => EMPTY as ImCartItem[],
  );
}

export interface CartPageClientProps {
  readonly locale: 'en' | 'id';
  /** Server-rendered empty-cart directory feed. Public-only. */
  readonly directoryItems: ReadonlyArray<ProductMarqueeItem>;
  /** Server-rendered allowlist of product ids that are both PUBLIC and
   *  PURCHASE-ELIGIBLE (price_basis='supplier_confirmed', not a
   *  research sample, at least one image). Cart lines whose id is NOT
   *  in this set are rendered with a notice and the checkout button is
   *  disabled until the buyer removes them — defence in depth beyond
   *  the product-page Add-to-Cart UI gate. Owner directive 2026-12-14
   *  Phase 2C.2. */
  readonly purchaseEligibleIds: ReadonlyArray<string>;
}

export function CartPageClient({
  locale,
  directoryItems,
  purchaseEligibleIds,
}: CartPageClientProps) {
  const items = useCart();
  const count = items.reduce((s, it) => s + it.quantity, 0);
  // O(items) eligibility check — the allowlist is small (≤100) so a
  // Set is overkill, but using one keeps the check linear in items and
  // constant in allowlist lookups.
  const eligibleSet = React.useMemo(
    () => new Set(purchaseEligibleIds),
    [purchaseEligibleIds],
  );
  const isEligible = (id: string): boolean => eligibleSet.has(id);
  const ineligibleCount = items.filter((it) => !isEligible(it.id)).length;

  // Group subtotals by currency so mixed-currency carts don't collide.
  const byCurrency = new Map<string, number>();
  for (const it of items) {
    byCurrency.set(
      it.currency,
      (byCurrency.get(it.currency) ?? 0) + it.price_minor * it.quantity,
    );
  }
  const subtotalLabels = Array.from(byCurrency.entries()).map(([cur, minor]) =>
    formatPrice({ priceMinor: minor, currency: cur, locale }),
  );

  // ────────────────────────────────────────────────────────────────────
  // Owner spec 2026-12-15 user add-on — weight-based 1-Box shipping.
  // Persists the buyer's chosen destination zone in localStorage so a
  // page refresh doesn't drop it. `null` = not yet chosen.
  // ────────────────────────────────────────────────────────────────────
  const [zone, setZoneState] = React.useState<ShippingZone | null>(null);
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SHIPPING_ZONE_STORAGE_KEY);
      if (raw) {
        const parsed = raw as ShippingZone;
        if (SHIPPING_ZONE_OPTIONS.some((o) => o.zone === parsed)) {
          setZoneState(parsed);
        }
      }
    } catch {
      // Storage disabled — silently fall back to the unset state.
    }
  }, []);
  const setZone = (next: ShippingZone | null) => {
    setZoneState(next);
    try {
      if (next === null) window.localStorage.removeItem(SHIPPING_ZONE_STORAGE_KEY);
      else window.localStorage.setItem(SHIPPING_ZONE_STORAGE_KEY, next);
    } catch {
      // Ignore quota / disabled-storage errors.
    }
  };

  const shipping = calculateShipping({
    zone,
    lines: items.map((it) => ({
      key: it.key,
      weight_grams: it.weight_grams ?? null,
      quantity: it.quantity,
      // Freight Data Foundation Gate 1 (2026-12-15) — carry provenance
      // through so the calculator can refuse product-only weights and
      // legacy UNCONFIRMED values.
      weight_basis: it.weight_basis ?? null,
      weight_scope: it.weight_scope ?? null,
    })),
  });
  const shippingLabel =
    shipping.shipping_minor !== null
      ? formatPrice({
          priceMinor: shipping.shipping_minor,
          currency: shipping.currency,
          locale,
        })
      : null;

  if (count === 0) {
    return (
      <>
        <section className="relative z-10 mx-auto mt-8 w-full max-w-container px-4">
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-brand-card-border bg-brand-card-dark p-8 text-center">
            <h2 className="text-lg font-black text-brand-cream">
              You haven&apos;t selected any products yet
            </h2>
            <p className="text-sm leading-relaxed text-brand-cream/75">
              Start exploring our Indonesian suppliers and add the products
              you would like to purchase or receive a quotation for.
            </p>
            <p className="text-sm leading-relaxed text-brand-cream/70">
              You can select products from different suppliers and submit
              them together, making it easier to organise your sourcing
              requirements in one place.
            </p>
            <Link
              href="/find-products"
              className="mt-2 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-gold px-5 text-sm font-black uppercase tracking-wide text-brand-navy transition hover:bg-brand-gold-deep"
            >
              Explore Products
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Landing-page product directory pulled onto the empty cart so a
            buyer can browse inline. Order direction 2026-12-12: "move the
            landing page directory products out of container and add under
            this text". */}
        <section
          aria-labelledby="cart-directory-heading"
          className="relative z-10 mx-auto mt-10 w-full max-w-container px-4"
        >
          <h2
            id="cart-directory-heading"
            className="text-base font-semibold text-brand-cream"
          >
            Tell us what you are looking for.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-brand-cream/70">
            We search across Indonesia to help you discover manufacturers,
            suppliers and products that match your requirements.
          </p>
          <ProductMarquee items={directoryItems} />
        </section>
      </>
    );
  }

  return (
    <section className="relative z-10 mx-auto mt-8 w-full max-w-container px-4">
      {ineligibleCount > 0 ? (
        <div
          data-im-cart-ineligible-banner
          className="mb-4 rounded-2xl border border-red-400/60 bg-red-50 p-3 text-xs leading-relaxed text-red-900"
        >
          <strong>Review required.</strong> {ineligibleCount} item
          {ineligibleCount === 1 ? '' : 's'} in your cart{' '}
          {ineligibleCount === 1 ? 'is' : 'are'} not currently available for
          purchase — the supplier has not confirmed the price or the listing
          is still under review. Remove the flagged items below to continue
          to checkout.
        </div>
      ) : null}
      <div className="rounded-2xl border border-brand-card-border bg-[#FAF3E7] p-4 text-[#0B0F1A]">
        {items.map((it, i) => {
          const lineTotal = formatPrice({
            priceMinor: it.price_minor * it.quantity,
            currency: it.currency,
            locale,
          });
          const unitPrice = formatPrice({
            priceMinor: it.price_minor,
            currency: it.currency,
            locale,
          });
          const lineEligible = isEligible(it.id);
          return (
            <div
              key={it.key}
              data-im-cart-line-eligible={lineEligible ? 'true' : 'false'}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                paddingTop: 10,
                paddingBottom: 10,
                borderTop:
                  i === 0 ? 'none' : '1px dashed rgba(255,114,0,0.22)',
                opacity: lineEligible ? 1 : 0.65,
              }}
            >
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                {it.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={it.image_url}
                    alt=""
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: 12,
                      objectFit: 'contain',
                      flexShrink: 0,
                      background: '#F2F3F5',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: 12,
                      background: '#F2F3F5',
                      flexShrink: 0,
                    }}
                  />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 800,
                      color: '#0B0F1A',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                    }}
                    title={it.name}
                  >
                    {it.name}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: '#6B7280',
                      fontWeight: 600,
                      marginTop: 2,
                    }}
                  >
                    {it.supplier_display_name}
                  </div>
                  {!lineEligible ? (
                    <div
                      data-im-cart-line-ineligible-notice
                      style={{
                        fontSize: 10.5,
                        color: '#8A1F1F',
                        fontWeight: 700,
                        marginTop: 4,
                        lineHeight: 1.35,
                      }}
                    >
                      Not currently available for purchase. The supplier has
                      not confirmed the price or this listing is still under
                      review. Please remove to continue to checkout.
                    </div>
                  ) : null}
                  <div
                    style={{
                      fontSize: 11.5,
                      color: '#FF7200',
                      fontWeight: 900,
                      marginTop: 4,
                    }}
                  >
                    {lineTotal}
                    <span
                      style={{
                        color: '#6B7280',
                        fontWeight: 600,
                        marginLeft: 6,
                        fontSize: 10,
                      }}
                    >
                      {unitPrice} × {it.quantity}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCart(it.key)}
                  aria-label={`Remove ${it.name}`}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    background: 'transparent',
                    border: '1px solid rgba(255,114,0,0.3)',
                    color: '#8A1F1F',
                    cursor: 'pointer',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    borderRadius: 999,
                    border: '1px solid #0B0F1A',
                    background: '#FFF',
                    overflow: 'hidden',
                  }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity(it.key, Math.max(1, it.quantity - 1))
                    }
                    aria-label="Decrease quantity"
                    style={{
                      width: 30,
                      height: 30,
                      background: '#0B0F1A',
                      color: '#FFF',
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: 900,
                      fontSize: 14,
                    }}
                  >
                    −
                  </button>
                  <span
                    style={{
                      minWidth: 32,
                      textAlign: 'center',
                      fontSize: 13,
                      fontWeight: 900,
                      color: '#0B0F1A',
                    }}
                    aria-live="polite"
                  >
                    {it.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity(it.key, Math.min(99, it.quantity + 1))
                    }
                    aria-label="Increase quantity"
                    style={{
                      width: 30,
                      height: 30,
                      background: '#0B0F1A',
                      color: '#FFF',
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: 900,
                      fontSize: 14,
                    }}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {/* Weight-based 1-Box shipping (owner spec 2026-12-15 user add-on). */}
        <div
          data-im-cart-shipping
          style={{
            paddingTop: 12,
            marginTop: 4,
            borderTop: '1px solid rgba(255,114,0,0.22)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div
            style={{
              fontSize: 10,
              fontWeight: 900,
              color: '#6B7280',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            Shipping destination
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <select
              value={zone ?? ''}
              onChange={(e) => setZone((e.target.value || null) as ShippingZone | null)}
              aria-label="Shipping destination"
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                border: '1px solid #0B0F1A',
                background: '#FFF',
                color: '#0B0F1A',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              <option value="">Select a destination…</option>
              {SHIPPING_ZONE_OPTIONS.map((o) => (
                <option key={o.zone} value={o.zone}>
                  {o.label}
                </option>
              ))}
            </select>
            {zone ? (
              <span style={{ fontSize: 11, color: '#6B7280' }}>
                {SHIPPING_ZONE_OPTIONS.find((o) => o.zone === zone)?.helper}
              </span>
            ) : null}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div
              data-im-cart-shipping-notice
              style={{ fontSize: 11, color: '#6B7280', lineHeight: 1.4 }}
            >
              {shipping.missing_weight_lines > 0 ? (
                <>
                  <strong style={{ color: '#8A1F1F' }}>
                    {shipping.missing_weight_lines} item
                    {shipping.missing_weight_lines === 1 ? '' : 's'}
                  </strong>{' '}
                  missing shipping weight — shipping cannot be calculated until
                  HQ fills these in.
                </>
              ) : shipping.product_only_weight_lines > 0 ? (
                // Freight Data Foundation Gate 1 (2026-12-15) — a
                // product-only weight describes the bare item, not the
                // shipping parcel. We refuse to charge freight on it;
                // HQ must capture a packed_shipping weight first.
                <>
                  <strong style={{ color: '#8A1F1F' }}>
                    {shipping.product_only_weight_lines} item
                    {shipping.product_only_weight_lines === 1 ? '' : 's'}
                  </strong>{' '}
                  need a packed shipping weight — only the bare product weight
                  has been recorded, so shipping cannot be calculated until
                  HQ captures the packed-parcel weight.
                </>
              ) : shipping.unconfirmed_weight_lines > 0 ? (
                // Freight Data Foundation Gate 1 (2026-12-15) — legacy
                // weight with no provenance. Displayed as UNCONFIRMED
                // (derived UI state); never upgraded silently.
                <>
                  <strong style={{ color: '#8A1F1F' }}>
                    {shipping.unconfirmed_weight_lines} item
                    {shipping.unconfirmed_weight_lines === 1 ? '' : 's'}
                  </strong>{' '}
                  have an unconfirmed weight — HQ must attach a provenance
                  (supplier-declared, researcher-estimated or physically
                  verified) before shipping can be calculated.
                </>
              ) : shipping.billable_weight_kg > 0 ? (
                <>
                  Billable weight: <strong>{shipping.billable_weight_kg.toFixed(1)} kg</strong>
                  {' '}(product {(shipping.product_weight_grams / 1000).toFixed(2)} kg + box{' '}
                  {(shipping.packaging_buffer_grams / 1000).toFixed(2)} kg, rounded up to the next 0.5 kg)
                </>
              ) : (
                'No item weights yet.'
              )}
            </div>
            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 900,
                  color: '#6B7280',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                Shipping
              </div>
              <div style={{ fontSize: 15, fontWeight: 900, color: '#0B0F1A', marginTop: 2 }}>
                {shippingLabel ??
                  (zone === null
                    ? 'Select destination'
                    : shipping.missing_weight_lines > 0 ||
                        shipping.product_only_weight_lines > 0 ||
                        shipping.unconfirmed_weight_lines > 0
                      ? 'Pending'
                      : '—')}
              </div>
            </div>
          </div>
        </div>

        {/* Subtotal + checkout */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 12,
            marginTop: 4,
            borderTop: '1px solid rgba(255,114,0,0.22)',
          }}
        >
          <div>
            <div
              style={{
                fontSize: 10,
                fontWeight: 900,
                color: '#6B7280',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Subtotal
            </div>
            <div
              style={{
                fontSize: 18,
                fontWeight: 900,
                color: '#FF7200',
                marginTop: 2,
              }}
            >
              {subtotalLabels.join(' · ')}
            </div>
          </div>
          {ineligibleCount > 0 ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              data-im-cart-checkout-disabled
              title="Remove the flagged items above to continue to checkout."
              style={{
                padding: '12px 20px',
                borderRadius: 999,
                background: '#B5B7BD',
                color: '#FFF',
                fontSize: 12,
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                border: 'none',
                cursor: 'not-allowed',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              Checkout <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : (
            <Link
              href="/checkout"
              style={{
                padding: '12px 20px',
                borderRadius: 999,
                background: '#FF7200',
                color: '#FFF',
                fontSize: 12,
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 10px 24px rgba(255,122,0,0.33)',
              }}
            >
              Checkout <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      <div className="mt-4 flex justify-between text-xs text-brand-cream/60">
        <button
          type="button"
          onClick={() => {
            if (window.confirm('Remove every item from your cart?')) clearCart();
          }}
          className="underline-offset-4 hover:underline"
        >
          Clear cart
        </button>
        <Link href="/find-products" className="underline-offset-4 hover:underline">
          Keep browsing →
        </Link>
      </div>
    </section>
  );
}
