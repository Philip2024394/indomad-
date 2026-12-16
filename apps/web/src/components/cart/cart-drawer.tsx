'use client';

// src/components/cart/cart-drawer.tsx
//
// Left-side slide-out cart surface. Replaces the full-page `/cart`
// route as the default landing when a buyer taps the header pill or
// the floating pill. The old route is still mounted and reachable so
// deep-linked cart URLs continue to work.
//
// Layout (top → bottom):
//   - Header: close button | title | 90-min session timer badge
//   - Banner: 16:5 image strip (honest fallback: hides if asset missing)
//   - Items : scrollable list of landscape line rows
//   - Footer: subtotal (grouped by currency) + checkout CTA
//
// Honesty constraints (owner-sealed rules):
//   - Timer copy = "Your cart session ends in …" (NEVER "reserved")
//   - Ineligible lines keep the same dimming + notice the /cart page shows
//   - Empty cart renders a quiet empty-state; never fabricates items

import * as React from 'react';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { useCartDrawer } from './cart-drawer-provider';
import { CartTimerBadge } from './cart-timer-badge';
import { CartDrawerBanner } from './cart-drawer-banner';
import { CartDrawerItem } from './cart-drawer-item';
import { CartFulfilmentViz } from './cart-fulfilment-viz';
import { getCart, subscribe } from '@/lib/im-cart/cart-store';
import { formatPrice } from '@/lib/im-cart/format-price';
import type { ImCartItem } from '@/lib/im-cart/cart-types';

const EMPTY: ReadonlyArray<ImCartItem> = [];

function useCart(): ReadonlyArray<ImCartItem> {
  return useSyncExternalStore(
    subscribe,
    getCart,
    () => EMPTY as ImCartItem[],
  );
}

export interface CartDrawerProps {
  readonly locale: 'en' | 'id';
  /** Server-rendered allowlist of product ids that are both PUBLIC and
   *  PURCHASE-ELIGIBLE. Lines whose id isn't on the list render dimmed
   *  with a notice and the checkout CTA is disabled until the buyer
   *  removes them — defence in depth, same gate the /cart page uses. */
  readonly purchaseEligibleIds: ReadonlyArray<string>;
}

export function CartDrawer({ locale, purchaseEligibleIds }: CartDrawerProps) {
  const { open, closeCart } = useCartDrawer();
  const items = useCart();
  const count = items.reduce((s, it) => s + it.quantity, 0);

  const eligibleSet = React.useMemo(
    () => new Set(purchaseEligibleIds),
    [purchaseEligibleIds],
  );
  const isEligible = (id: string): boolean => eligibleSet.has(id);
  const ineligibleCount = items.filter((it) => !isEligible(it.id)).length;

  // Group subtotals by currency — matches the /cart page behaviour so
  // the header pill tap doesn't change what the buyer sees.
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

  // Focus the close button on open so keyboard users land at a
  // predictable, dismissable control.
  const closeBtnRef = React.useRef<HTMLButtonElement | null>(null);
  React.useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);
    return () => window.clearTimeout(id);
  }, [open]);

  return (
    <>
      {/* Backdrop — click to close. */}
      <div
        data-im-cart-drawer-backdrop
        aria-hidden="true"
        onClick={closeCart}
        className={`fixed inset-0 z-[70] bg-black/50 transition-opacity duration-200 ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Drawer panel. */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Your cart"
        data-im-cart-drawer
        data-open={open ? 'true' : 'false'}
        className={`fixed left-0 top-0 z-[71] flex h-dvh w-[min(420px,92vw)] flex-col bg-brand-navy text-brand-cream shadow-[8px_0_32px_rgba(0,0,0,0.5)] transition-transform duration-[240ms] ease-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex flex-shrink-0 items-center gap-3 border-b border-brand-gold/20 px-4 py-3">
          <button
            ref={closeBtnRef}
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="inline-grid h-9 w-9 place-items-center rounded-full border border-brand-gold/40 text-brand-cream transition hover:bg-brand-gold/10 focus:outline-none focus:ring-2 focus:ring-brand-gold"
          >
            <X size={16} aria-hidden="true" />
          </button>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="text-[13px] font-black uppercase tracking-wide text-brand-cream">
              Your cart{count > 0 ? ` · ${count}` : ''}
            </div>
            <CartTimerBadge />
          </div>
        </div>

        <CartDrawerBanner />

        {/* Fulfilment viz — pallet + container utilisation preview.
            Dimensions aren't on the cart line itself; the viz accepts
            an optional id→dims map (RSC-fed, wired in a later pass)
            and renders an honest "no dims yet" state until then. */}
        <CartFulfilmentViz items={items} />

        {/* Items list */}
        <div className="flex-1 overflow-y-auto px-4">
          {ineligibleCount > 0 ? (
            <div
              data-im-cart-drawer-ineligible-banner
              className="mt-3 rounded-lg border border-rose-400/40 bg-rose-500/10 p-3 text-[11px] font-semibold leading-relaxed text-rose-200"
            >
              <strong>Review required.</strong> {ineligibleCount} item
              {ineligibleCount === 1 ? '' : 's'} in your cart{' '}
              {ineligibleCount === 1 ? 'is' : 'are'} not currently available
              for purchase. Remove the flagged items below to continue.
            </div>
          ) : null}

          {count === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <p className="text-sm font-black text-brand-cream">
                Your cart is empty
              </p>
              <p className="mt-2 max-w-[260px] text-[12px] leading-relaxed text-brand-cream/70">
                Browse our Indonesian suppliers and add the products you
                would like to purchase or receive a quotation for.
              </p>
              <Link
                href="/find-products"
                onClick={closeCart}
                className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-gold px-4 text-xs font-black uppercase tracking-wide text-brand-navy transition hover:bg-brand-gold-deep"
              >
                Explore products
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div>
              {items.map((it) => (
                <CartDrawerItem
                  key={it.key}
                  item={it}
                  locale={locale}
                  eligible={isEligible(it.id)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer — subtotal + checkout. Only rendered when the cart has
            lines so an empty drawer doesn't surface a dead CTA. */}
        {count > 0 ? (
          <div className="flex-shrink-0 border-t border-brand-gold/20 bg-brand-navy px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-black uppercase tracking-wider text-brand-cream/55">
                  Subtotal
                </div>
                <div className="mt-0.5 text-[16px] font-black text-brand-gold">
                  {subtotalLabels.join(' · ')}
                </div>
              </div>
              {ineligibleCount > 0 ? (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  data-im-cart-drawer-checkout-disabled
                  title="Remove the flagged items above to continue to checkout."
                  className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full bg-neutral-500 px-4 py-2.5 text-[11px] font-black uppercase tracking-wide text-white"
                >
                  Checkout
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              ) : (
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand-gold px-4 py-2.5 text-[11px] font-black uppercase tracking-wide text-brand-navy transition hover:bg-brand-gold-deep"
                >
                  Checkout
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              )}
            </div>
            <div className="mt-2 flex items-center justify-between text-[10.5px] text-brand-cream/55">
              <Link
                href="/cart"
                onClick={closeCart}
                className="underline-offset-4 hover:underline"
              >
                View full cart page →
              </Link>
            </div>
          </div>
        ) : null}
      </aside>
    </>
  );
}
