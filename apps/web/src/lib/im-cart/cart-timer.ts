// src/lib/im-cart/cart-timer.ts
//
// LocalStorage-backed 90-minute cart session timer.
//
// Honesty boundary (owner-sealed `stock_never_implies_confirmed` rule):
// this timer is a UI session expiry, NOT a stock reservation. The cart
// lives in localStorage; nothing is held on the supplier side. Copy in
// the UI must reflect this — "Your cart session ends in …" rather than
// "Your cart is reserved for …".
//
// Lifecycle:
//   - starts when the cart transitions empty → non-empty
//   - persists across reloads (localStorage) and across tabs (storage event)
//   - clears when the cart transitions non-empty → empty (user removed all
//     items manually)
//   - on expiry: calls clearCart() from cart-store and clears itself
//
// SSR safety: every function returns a safe no-op snapshot when window is
// undefined. The wire-up function `installCartTimerIntegration()` is a
// client-only effect that the drawer provider mounts once.

import { getCart, clearCart, subscribe as subscribeToCart } from './cart-store';

export const IM_CART_TIMER_STORAGE_KEY = 'im_cart_timer_v1';
export const IM_CART_TIMER_DURATION_MS = 90 * 60 * 1000; // 90 minutes

export type CartTimerState = {
  started_at: number;
  duration_ms: number;
};

type Listener = () => void;
const listeners = new Set<Listener>();

function emit() {
  for (const l of listeners) l();
}

function readStorage(): CartTimerState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(IM_CART_TIMER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof (parsed as CartTimerState).started_at !== 'number' ||
      typeof (parsed as CartTimerState).duration_ms !== 'number'
    ) {
      return null;
    }
    return parsed as CartTimerState;
  } catch {
    return null;
  }
}

function writeStorage(state: CartTimerState | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (state === null) {
      window.localStorage.removeItem(IM_CART_TIMER_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        IM_CART_TIMER_STORAGE_KEY,
        JSON.stringify(state),
      );
    }
  } catch {
    // Quota / disabled storage — ignore. UI will fall through to no-timer.
  }
  emit();
}

export function getCartTimer(): CartTimerState | null {
  return readStorage();
}

/** Idempotent: only starts if no timer already exists. */
export function startCartTimer(): void {
  if (getCartTimer() !== null) return;
  writeStorage({
    started_at: Date.now(),
    duration_ms: IM_CART_TIMER_DURATION_MS,
  });
}

export function clearCartTimer(): void {
  writeStorage(null);
}

export function getRemainingMs(now: number = Date.now()): number {
  const s = getCartTimer();
  if (!s) return 0;
  const elapsed = now - s.started_at;
  const remaining = s.duration_ms - elapsed;
  return Math.max(0, remaining);
}

export function subscribeToCartTimer(l: Listener): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

// Cross-tab: when another tab updates the timer key, notify our listeners.
let crossTabBound = false;
function bindCrossTab() {
  if (crossTabBound || typeof window === 'undefined') return;
  crossTabBound = true;
  window.addEventListener('storage', (e: StorageEvent) => {
    if (e.key !== IM_CART_TIMER_STORAGE_KEY) return;
    emit();
  });
}

// Integration: connect cart-store transitions to timer lifecycle.
// Call this ONCE from a client component on mount (the cart drawer
// provider handles this). The returned cleanup unsubscribes.
let integrationInstalled = false;
export function installCartTimerIntegration(): () => void {
  if (integrationInstalled || typeof window === 'undefined') {
    return () => {};
  }
  integrationInstalled = true;
  bindCrossTab();

  let lastCount = getCart().reduce((s, it) => s + it.quantity, 0);

  // If storage already has non-zero cart and no timer, the user reloaded
  // mid-session with a cart but we missed the empty→non-empty transition.
  // Start the timer so the badge appears.
  if (lastCount > 0 && getCartTimer() === null) {
    startCartTimer();
  }
  // Conversely, if storage has an empty cart but a lingering timer, clear
  // it (defensive — shouldn't happen under normal flow).
  if (lastCount === 0 && getCartTimer() !== null) {
    clearCartTimer();
  }

  const unsubCart = subscribeToCart(() => {
    const nextCount = getCart().reduce((s, it) => s + it.quantity, 0);
    if (lastCount === 0 && nextCount > 0) {
      startCartTimer();
    } else if (lastCount > 0 && nextCount === 0) {
      clearCartTimer();
    }
    lastCount = nextCount;
  });

  // Tick watcher — checks every 1s whether the timer has expired. Cheap
  // (one Date.now() + one getItem call) and the drawer's seconds display
  // needs the same cadence anyway.
  const tickIntervalId = window.setInterval(() => {
    const remaining = getRemainingMs();
    if (remaining === 0 && getCartTimer() !== null) {
      // Expire: clear cart + timer. clearCart emits to subscribers which
      // will cascade into clearCartTimer via the transition handler, but
      // we call clearCartTimer explicitly here as a safety net.
      clearCart();
      clearCartTimer();
      try {
        window.dispatchEvent(new CustomEvent('im-cart-timer-expired'));
      } catch {
        // CustomEvent polyfill fail in very old browsers — ignore.
      }
    }
  }, 1000);

  return () => {
    unsubCart();
    window.clearInterval(tickIntervalId);
    integrationInstalled = false;
  };
}

/** Format remaining ms as `H:MM:SS` when h>0, else `MM:SS`. */
export function formatHMS(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
}
