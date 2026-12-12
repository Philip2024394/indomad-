// src/lib/im-cart/cart-store.ts
//
// Thin localStorage-backed cart store. SSR-safe (returns an empty
// snapshot on the server). All reads/writes guard on `window` presence.
//
// Deliberately NOT a React context — individual components subscribe
// via `useSyncExternalStore` so a single storage write broadcasts to
// the AddToCartButton, the header count, and the /cart page without
// a provider around the tree.

import {
  IM_CART_STORAGE_KEY,
  type ImCartItem,
} from './cart-types';

type Listener = () => void;
const listeners = new Set<Listener>();

/**
 * Cached snapshot — `useSyncExternalStore` requires that `getSnapshot()`
 * returns the same reference when nothing has changed, otherwise React
 * detects spurious state transitions and loops. We parse localStorage
 * once per mutation and hand out the same array until the next write
 * (local) or cross-tab storage event (remote).
 */
const EMPTY_SNAPSHOT: ReadonlyArray<ImCartItem> = Object.freeze([]);
let cachedSnapshot: ImCartItem[] | null = null;
let crossTabListenerBound = false;

function emit() {
  for (const l of listeners) l();
}

function readFromStorage(): ImCartItem[] {
  if (typeof window === 'undefined') return EMPTY_SNAPSHOT as ImCartItem[];
  try {
    const raw = window.localStorage.getItem(IM_CART_STORAGE_KEY);
    if (!raw) return EMPTY_SNAPSHOT as ImCartItem[];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return EMPTY_SNAPSHOT as ImCartItem[];
    return parsed as ImCartItem[];
  } catch {
    return EMPTY_SNAPSHOT as ImCartItem[];
  }
}

/** Bind a single cross-tab listener the first time anyone reads the
 *  cart on the client. We invalidate the cached snapshot + emit so
 *  every subscriber re-reads. */
function ensureCrossTabBinding() {
  if (crossTabListenerBound) return;
  if (typeof window === 'undefined') return;
  crossTabListenerBound = true;
  window.addEventListener('storage', (e: StorageEvent) => {
    if (e.key !== IM_CART_STORAGE_KEY) return;
    cachedSnapshot = null;
    emit();
  });
}

function readRaw(): ImCartItem[] {
  ensureCrossTabBinding();
  if (cachedSnapshot === null) {
    cachedSnapshot = readFromStorage();
  }
  return cachedSnapshot;
}

function writeRaw(items: ImCartItem[]): void {
  if (typeof window === 'undefined') return;
  cachedSnapshot = items;
  try {
    window.localStorage.setItem(IM_CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Quota exceeded / disabled storage — silently drop; the UI will
    // simply not show the add on the next read.
  }
  emit();
}

export function getCart(): ImCartItem[] {
  return readRaw();
}

/** Cart line dedupe key — same product + same variant set collapses
 *  to one line with a bumped quantity. */
function dedupeKey(input: {
  id: string;
  variants: string[];
}): string {
  return `${input.id}::${[...input.variants].sort().join('|')}`;
}

export function addToCart(input: Omit<ImCartItem, 'key' | 'added_at'>): void {
  const items = readRaw();
  const key = dedupeKey(input);
  const existingIdx = items.findIndex(
    (it) => dedupeKey({ id: it.id, variants: it.variants }) === key,
  );
  if (existingIdx >= 0) {
    const existing = items[existingIdx]!;
    const next: ImCartItem = {
      ...existing,
      quantity: existing.quantity + input.quantity,
    };
    const updated = [...items];
    updated[existingIdx] = next;
    writeRaw(updated);
    return;
  }
  const item: ImCartItem = {
    ...input,
    key: `${key}-${Date.now()}`,
    added_at: Date.now(),
  };
  writeRaw([...items, item]);
}

export function removeFromCart(key: string): void {
  writeRaw(readRaw().filter((it) => it.key !== key));
}

export function setQuantity(key: string, quantity: number): void {
  const clamped = Math.max(1, Math.floor(quantity));
  writeRaw(
    readRaw().map((it) =>
      it.key === key ? { ...it, quantity: clamped } : it,
    ),
  );
}

export function clearCart(): void {
  writeRaw([]);
}

export function subscribe(l: Listener): () => void {
  // Cross-tab sync is bound centrally in ensureCrossTabBinding() the
  // first time anyone reads the cart; we only manage listener
  // membership here. Note: avoid attaching a per-subscribe storage
  // listener — doing so re-fires `l()` on every storage event even
  // when nothing material has changed and triggers an infinite
  // render loop under useSyncExternalStore.
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function getCartCount(): number {
  return readRaw().reduce((sum, it) => sum + it.quantity, 0);
}
