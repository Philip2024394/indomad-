'use client';

/**
 * localStorage-backed demo stores for saves + likes.
 *
 * Fires `im:save-changed` / `im:like-changed` CustomEvents so that
 * dashboards subscribed through `subscribe()` refresh in-sync. Data is
 * namespaced by demo account id so switching accounts in the same
 * browser shows the right per-user set.
 *
 * ⚠ Demo scaffold only. The real pipeline is Supabase listing_save /
 *   listing_like with RLS by auth.uid(). This fallback fires when
 *   DbNotProvisionedError bubbles up from the DB layer.
 */

const SAVES_KEY = 'im_saves_v1';
const LIKES_KEY = 'im_likes_v1';
const SAVE_EVENT = 'im:save-changed-local';
const LIKE_EVENT = 'im:like-changed-local';

type Bag = Record<string, string[]>; // userId -> listingIds

function readBag(key: string): Bag {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Bag = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (Array.isArray(v)) out[k] = v.filter((x): x is string => typeof x === 'string');
    }
    return out;
  } catch {
    return {};
  }
}

function writeBag(key: string, bag: Bag, evt: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(bag));
    window.dispatchEvent(new CustomEvent(evt));
  } catch {
    /* quota / disabled */
  }
}

export function localListSaved(userId: string): string[] {
  return readBag(SAVES_KEY)[userId] ?? [];
}

export function localSetSaved(userId: string, listingId: string, next: boolean): void {
  const bag = readBag(SAVES_KEY);
  const prev = bag[userId] ?? [];
  const already = prev.includes(listingId);
  if (next === already) return;
  bag[userId] = next ? [...prev, listingId] : prev.filter((x) => x !== listingId);
  writeBag(SAVES_KEY, bag, SAVE_EVENT);
}

export function localListLiked(userId: string): string[] {
  return readBag(LIKES_KEY)[userId] ?? [];
}

export function localSetLiked(userId: string, listingId: string, next: boolean): void {
  const bag = readBag(LIKES_KEY);
  const prev = bag[userId] ?? [];
  const already = prev.includes(listingId);
  if (next === already) return;
  bag[userId] = next ? [...prev, listingId] : prev.filter((x) => x !== listingId);
  writeBag(LIKES_KEY, bag, LIKE_EVENT);
}

export function subscribeSaves(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onChange = () => listener();
  const onStorage = (e: StorageEvent) => {
    if (e.key === SAVES_KEY) listener();
  };
  window.addEventListener(SAVE_EVENT, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(SAVE_EVENT, onChange);
    window.removeEventListener('storage', onStorage);
  };
}

export function subscribeLikes(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onChange = () => listener();
  const onStorage = (e: StorageEvent) => {
    if (e.key === LIKES_KEY) listener();
  };
  window.addEventListener(LIKE_EVENT, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(LIKE_EVENT, onChange);
    window.removeEventListener('storage', onStorage);
  };
}
