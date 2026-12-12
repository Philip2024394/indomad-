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
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';

// Directory feed surfaced inside the cart empty-state so a buyer who
// lands on /cart with nothing selected can browse products inline
// rather than being funnelled out through a single CTA. Matches the
// landing-page SearchCard marquee wiring — the shape is the same, so
// swapping IM_MOCK_PRODUCTS for the published-listing accessor later
// stays a single line change.
const DIRECTORY_ITEMS: ReadonlyArray<ProductMarqueeItem> = IM_MOCK_PRODUCTS.map(
  (p) => ({
    id: p.id,
    name: p.name,
    image_url: p.image_urls[0] ?? '',
  }),
);

const EMPTY: ReadonlyArray<ImCartItem> = [];

function useCart(): ReadonlyArray<ImCartItem> {
  return useSyncExternalStore(
    subscribe,
    getCart,
    () => EMPTY as ImCartItem[],
  );
}

export function CartPageClient({ locale }: { locale: 'en' | 'id' }) {
  const items = useCart();
  const count = items.reduce((s, it) => s + it.quantity, 0);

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
          <ProductMarquee items={DIRECTORY_ITEMS} />
        </section>
      </>
    );
  }

  return (
    <section className="relative z-10 mx-auto mt-8 w-full max-w-container px-4">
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
          return (
            <div
              key={it.key}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                paddingTop: 10,
                paddingBottom: 10,
                borderTop:
                  i === 0 ? 'none' : '1px dashed rgba(255,114,0,0.22)',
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
                      objectFit: 'cover',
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
