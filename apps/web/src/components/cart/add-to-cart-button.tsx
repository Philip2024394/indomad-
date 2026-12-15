'use client';

import * as React from 'react';
import { ShoppingBag, Check, Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { addToCart } from '@/lib/im-cart/cart-store';
import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';

/**
 * Add-to-cart affordance adapted from the x-rated
 * `_add-to-cart-button.tsx` pattern:
 *   - quantity stepper (− / N / +)
 *   - primary CTA with a short "Added ✓" confirmation state
 *   - no checkout, no payment capture
 *
 * Writes into the shared localStorage store via addToCart. The header
 * cart pill subscribes separately and reacts automatically.
 */
export function AddToCartButton({
  product,
  locale,
}: {
  product: ImMockProduct;
  locale: 'en' | 'id';
}) {
  const [qty, setQty] = React.useState(1);
  const [confirming, setConfirming] = React.useState(false);

  const priceEntry =
    product.price_by_locale[locale] ?? product.price_by_locale.en;

  const handleAdd = () => {
    addToCart({
      kind: 'product',
      id: product.id,
      supplier_id: product.supplier.id,
      supplier_slug: product.supplier.slug,
      supplier_display_name: product.supplier.display_name,
      name: product.name,
      price_minor: priceEntry.minor,
      currency: priceEntry.currency,
      image_url: product.image_urls[0] ?? null,
      quantity: qty,
      variants: [],
      description: product.short_description,
      weight_grams: product.weight_grams ?? null,
    });
    setConfirming(true);
    window.setTimeout(() => setConfirming(false), 1800);
  };

  const decrement = () => setQty((q) => Math.max(1, q - 1));
  const increment = () => setQty((q) => Math.min(99, q + 1));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="inline-flex items-center overflow-hidden rounded-md border border-brand-card-border bg-brand-card-input">
          <button
            type="button"
            onClick={decrement}
            aria-label="Decrease quantity"
            className="grid h-10 w-10 place-items-center text-brand-cream/80 transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-brand-gold"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span
            className="w-10 text-center text-sm font-bold text-brand-cream"
            aria-live="polite"
          >
            {qty}
          </span>
          <button
            type="button"
            onClick={increment}
            aria-label="Increase quantity"
            className="grid h-10 w-10 place-items-center text-brand-cream/80 transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-brand-gold"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          data-confirming={confirming ? 'true' : undefined}
          className={cn(
            'inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md px-4 text-sm font-bold uppercase tracking-wide transition focus:outline-none focus:ring-2 focus:ring-brand-gold',
            confirming
              ? 'bg-emerald-500 text-brand-navy'
              : 'bg-brand-gold text-brand-navy hover:bg-brand-gold-deep',
          )}
        >
          {confirming ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              Added
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Add to Cart
            </>
          )}
        </button>
      </div>
      <p className="text-[0.68rem] leading-relaxed text-brand-cream/55">
        No checkout. Adding to cart saves the item locally so you can submit
        them together as a sourcing enquiry — no payment is captured.
      </p>
    </div>
  );
}
