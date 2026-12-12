'use client';

import { useSyncExternalStore } from 'react';
import { getCartCount, subscribe } from '@/lib/im-cart/cart-store';

/** Stable zero for the SSR / "no window" snapshot so React doesn't
 *  see a fresh value every render. */
const SSR_ZERO = () => 0;

/** Reactive cart count — subscribes to the shared store so the header
 *  pill and any other consumer update the instant AddToCartButton
 *  mutates localStorage. SSR snapshot is 0. */
export function useCartCount(): number {
  return useSyncExternalStore(subscribe, getCartCount, SSR_ZERO);
}
