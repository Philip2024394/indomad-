'use client';

// src/components/cart/header-cart-pill.tsx
//
// Site-wide header affordance — a 36px circular pill with a shopping-bag
// icon and a red count badge in the top-right, mirrors the x-rated
// CartHeaderButton (variant="inline"). Hidden visually until the first
// item is added so the header stays uncluttered before interaction.

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useCartCount } from './use-cart-count';

export function HeaderCartPill() {
  const count = useCartCount();
  return (
    <Link
      href="/cart"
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
    </Link>
  );
}
