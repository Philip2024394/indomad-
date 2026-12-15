'use client';

// src/components/cart/floating-cart-pill.tsx
//
// Bottom-centre floating pill — mirrors the x-rated FloatingCartPill
// pattern. Appears once the cart has ≥1 item, hides itself otherwise.
// Shows item count + locale-formatted subtotal and links to /cart.
//
// Subtotal is grouped by currency because a buyer can add items across
// locale switches. When a mix exists we show each currency's subtotal
// separated by a dot.

import * as React from 'react';
import { useSyncExternalStore } from 'react';
import { ShoppingBag } from 'lucide-react';
import { getCart, subscribe } from '@/lib/im-cart/cart-store';
import { formatPrice } from '@/lib/im-cart/format-price';
import type { ImCartItem } from '@/lib/im-cart/cart-types';
import { useCartDrawer } from './cart-drawer-provider';

/** Stable empty array — useSyncExternalStore requires the SSR
 *  snapshot to be reference-stable or React warns + loops. */
const EMPTY: ReadonlyArray<ImCartItem> = [];

function useCartSnapshot(): ReadonlyArray<ImCartItem> {
  return useSyncExternalStore(
    subscribe,
    getCart,
    () => EMPTY as ImCartItem[],
  );
}

export function FloatingCartPill({ locale }: { locale: 'en' | 'id' }) {
  const items = useCartSnapshot();
  const { openCart } = useCartDrawer();
  const count = items.reduce((s, it) => s + it.quantity, 0);
  if (count === 0) return null;

  // Group subtotals by currency so mixed-currency carts don't silently
  // sum.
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

  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={`Open cart — ${count} items`}
      className="fixed left-1/2 z-40 inline-flex -translate-x-1/2 items-center gap-2.5 rounded-full border border-brand-gold-deep bg-gradient-to-b from-brand-gold to-brand-gold-deep px-4 py-2.5 text-xs font-extrabold text-brand-navy shadow-[0_14px_34px_rgba(244,200,66,0.42),inset_0_1px_0_rgba(255,255,255,0.35)] transition hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-brand-navy"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0) + 20px)' }}
    >
      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
      <span>{count} {count === 1 ? 'item' : 'items'}</span>
      <span className="rounded-full bg-brand-navy/15 px-2.5 py-0.5">
        {subtotalLabels.join(' · ')}
      </span>
      <span aria-hidden="true">→</span>
    </button>
  );
}
