'use client';

// src/components/cart/cart-drawer-item.tsx
//
// Landscape cart line row for the drawer: [80x80 thumb] [name + supplier
// + unit × qty] [line total + stepper + delete]. Reuses `setQuantity`
// and `removeFromCart` from the shared cart-store so a mutation here
// broadcasts to the floating pill, the header count and the /cart page
// the moment the user taps.
//
// Honours the Phase 2C.2 eligibility rule: lines whose product id is
// not on the server-rendered allowlist render dimmed with the same
// "not currently available for purchase" notice the /cart page shows.

import * as React from 'react';
import { Trash2 } from 'lucide-react';
import type { ImCartItem } from '@/lib/im-cart/cart-types';
import { formatPrice } from '@/lib/im-cart/format-price';
import { removeFromCart, setQuantity } from '@/lib/im-cart/cart-store';

export interface CartDrawerItemProps {
  readonly item: ImCartItem;
  readonly locale: 'en' | 'id';
  readonly eligible: boolean;
}

export function CartDrawerItem({ item, locale, eligible }: CartDrawerItemProps) {
  const lineTotal = formatPrice({
    priceMinor: item.price_minor * item.quantity,
    currency: item.currency,
    locale,
  });
  const unitPrice = formatPrice({
    priceMinor: item.price_minor,
    currency: item.currency,
    locale,
  });

  return (
    <div
      data-im-cart-drawer-line
      data-im-cart-drawer-line-eligible={eligible ? 'true' : 'false'}
      className="flex gap-3 border-b border-brand-gold/20 py-3 last:border-b-0"
      style={{ opacity: eligible ? 1 : 0.65 }}
    >
      {item.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.image_url}
          alt=""
          className="h-20 w-20 flex-shrink-0 rounded-lg object-contain"
          style={{ background: '#FFFFFF' }}
        />
      ) : (
        <div
          aria-hidden="true"
          className="h-20 w-20 flex-shrink-0 rounded-lg"
          style={{ background: '#FFFFFF' }}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div
          className="text-[13px] font-extrabold leading-tight text-brand-cream"
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
          }}
          title={item.name}
        >
          {item.name}
        </div>
        <div className="mt-0.5 text-[11px] font-semibold text-brand-cream/60">
          {item.supplier_display_name}
        </div>

        {!eligible ? (
          <div
            data-im-cart-drawer-line-ineligible-notice
            className="mt-1 text-[10.5px] font-bold leading-snug text-rose-300"
          >
            Not currently available for purchase. Remove to continue to
            checkout.
          </div>
        ) : null}

        <div className="mt-1 text-[11.5px] font-black text-brand-gold">
          {lineTotal}
          <span className="ml-1.5 text-[10px] font-semibold text-brand-cream/55">
            {unitPrice} × {item.quantity}
          </span>
        </div>

        <div className="mt-2 flex items-center gap-2">
          <div className="inline-flex items-center overflow-hidden rounded-full border border-brand-gold/40 bg-brand-navy">
            <button
              type="button"
              onClick={() =>
                setQuantity(item.key, Math.max(1, item.quantity - 1))
              }
              disabled={item.quantity <= 1}
              aria-label="Decrease quantity"
              className="h-7 w-7 bg-brand-gold text-brand-navy text-sm font-black disabled:cursor-not-allowed disabled:opacity-40"
            >
              −
            </button>
            <span
              aria-live="polite"
              className="min-w-[2rem] text-center text-[12px] font-black text-brand-cream"
            >
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() =>
                setQuantity(item.key, Math.min(99, item.quantity + 1))
              }
              disabled={item.quantity >= 99}
              aria-label="Increase quantity"
              className="h-7 w-7 bg-brand-gold text-brand-navy text-sm font-black disabled:cursor-not-allowed disabled:opacity-40"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={() => removeFromCart(item.key)}
            aria-label={`Remove ${item.name}`}
            className="ml-auto inline-grid h-7 w-7 place-items-center rounded-full border border-rose-400/40 text-rose-300 transition hover:bg-rose-500/10"
          >
            <Trash2 size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
