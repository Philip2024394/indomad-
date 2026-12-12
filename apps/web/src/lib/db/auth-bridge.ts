// apps/web/src/lib/db/auth-bridge.ts
//
// Resolves the current user id for data-access calls.
//
// Exception-L boundary (2026-12-13): Supabase Auth is not yet wired. We
// have a local-only account store (`apps/web/src/lib/im-account/store.ts`)
// that holds a demo account in `localStorage` + a keyed cookie. Until
// the owner confirms a verified IndoniseaMade Supabase project reference
// and we flip to real Supabase Auth, this module is the single place
// that reads the current identity.
//
// Writing one bridge means:
//   - UI code never reads `localStorage` directly for auth.
//   - When auth flips to Supabase, only this module changes.
//   - DB-layer calls can depend on `getCurrentUserId()` without needing
//     to know which auth backend is active.

import 'client-only';
import { readAccount } from '@/lib/im-account/store';

/**
 * Returns the current user id if the visitor has a local demo account,
 * else null. This is the only value the data-access layer uses to
 * attribute saves, likes, and enquiries.
 *
 * NOTE: the demo-account id is a random UUID minted in the browser; it
 * is NOT a Supabase `auth.uid()`. Once Supabase Auth is wired, this
 * function returns the real `session.user.id`.
 */
export function getCurrentUserId(): string | null {
  const account = readAccount();
  return account?.id ?? null;
}

/**
 * Returns true if the current visitor is signed in via the local demo
 * account. UI uses this for gating (save/like/enquire require a user).
 */
export function isSignedIn(): boolean {
  return getCurrentUserId() !== null;
}
