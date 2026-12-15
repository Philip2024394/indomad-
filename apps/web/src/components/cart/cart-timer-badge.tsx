'use client';

// src/components/cart/cart-timer-badge.tsx
//
// Displays the 90-minute cart session countdown inside the drawer header.
// Hidden when the cart is empty. Copy is the honest "session ends in"
// phrasing — never "reserved" (no stock-reservation backing).

import * as React from 'react';
import { Clock } from 'lucide-react';
import {
  getRemainingMs,
  subscribeToCartTimer,
  formatHMS,
  getCartTimer,
} from '@/lib/im-cart/cart-timer';
import { getCart, subscribe as subscribeToCart } from '@/lib/im-cart/cart-store';

export function CartTimerBadge() {
  // Local tick state — rerender every 1s while the drawer is mounted.
  const [, forceRender] = React.useReducer((n: number) => n + 1, 0);

  React.useEffect(() => {
    const unsubTimer = subscribeToCartTimer(() => forceRender());
    const unsubCart = subscribeToCart(() => forceRender());
    const intervalId = window.setInterval(() => forceRender(), 1000);
    return () => {
      unsubTimer();
      unsubCart();
      window.clearInterval(intervalId);
    };
  }, []);

  // Don't show when cart empty or timer not started.
  const count = getCart().reduce((s, it) => s + it.quantity, 0);
  if (count === 0) return null;
  if (getCartTimer() === null) return null;

  const remaining = getRemainingMs();
  const warn = remaining < 5 * 60 * 1000;
  const danger = remaining < 60 * 1000;

  const tone = danger
    ? 'text-rose-300 animate-pulse'
    : warn
      ? 'text-amber-300'
      : 'text-brand-cream/80';

  return (
    <div
      className={`flex items-center gap-1.5 text-[11px] font-semibold ${tone}`}
      role="timer"
      aria-live="off"
      aria-label={`Cart session ends in ${formatHMS(remaining)}`}
      title={`Your cart will expire at ${new Date(Date.now() + remaining).toLocaleTimeString()}`}
    >
      <Clock size={12} aria-hidden="true" />
      <span>Your cart session ends in {formatHMS(remaining)}</span>
    </div>
  );
}
