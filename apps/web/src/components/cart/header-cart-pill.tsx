'use client';

// src/components/cart/header-cart-pill.tsx
//
// Site-wide header affordance — a 36px circular pill with a shopping-bag
// icon and a red count badge in the top-right, mirrors the x-rated
// CartHeaderButton (variant="inline").
//
// Tap behaviour: opens the slide-out CartDrawer (not the /cart route).
// The /cart page is still mounted and reachable via the drawer's
// "View full cart page" link, so deep-linked cart URLs continue to work.

import { ShoppingBag } from 'lucide-react';
import { useCartCount } from './use-cart-count';
import { useCartDrawer } from './cart-drawer-provider';

export function HeaderCartPill() {
  const count = useCartCount();
  const { openCart } = useCartDrawer();
  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={count > 0 ? `Open cart — ${count} items` : 'Open cart'}
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-gold text-brand-navy shadow-[0_2px_8px_rgba(244,200,66,0.35)] transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold"
    >
      <ShoppingBag className="h-5 w-5" aria-hidden="true" />
      {count > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-gradient-to-b from-rose-600 to-rose-800 px-1 text-[10px] font-extrabold leading-none text-white shadow"
        >
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
    </button>
  );
}
