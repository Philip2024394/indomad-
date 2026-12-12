// apps/web/src/lib/db/saves.ts
//
// Data access for listing_save. Called from client components (the
// save button hook). Writes go through the browser Supabase client
// which, under RLS, is restricted to rows where user_id = auth.uid().
//
// Exception-L boundary (2026-12-13): the auth bridge currently resolves
// the user id from the local demo account store. When Supabase Auth is
// wired, the bridge returns `session.user.id` and the RLS policy on
// listing_save (user_id = imade.current_user_id()) accepts the insert.
// Until then, these calls will fail at the DB layer — by design: we
// do not fake persistence (see Exception-L "BUILD THE REAL FUNCTIONAL
// SYSTEM. ... Do not invent a project reference or claim a live
// connection that does not exist.").

'use client';

import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getCurrentUserId } from './auth-bridge';
import { DbNotProvisionedError } from './types';

function isMissingRelation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  return e.code === '42P01' || /relation .* does not exist/i.test(e.message ?? '');
}

export async function listSavedListingIds(): Promise<string[]> {
  const uid = getCurrentUserId();
  if (!uid) return [];
  const sb = getSupabaseBrowserClient();
  const { data, error } = await sb
    .schema('imade')
    .from('listing_save')
    .select('listing_id')
    .eq('user_id', uid);
  if (error) {
    if (isMissingRelation(error))
      throw new DbNotProvisionedError('listing_save table has not been created yet');
    throw error;
  }
  return (data ?? []).map((r) => r.listing_id as string);
}

export async function saveListing(listingId: string, note?: string): Promise<void> {
  const uid = getCurrentUserId();
  if (!uid) throw new Error('Must be signed in to save a listing.');
  const sb = getSupabaseBrowserClient();
  const { error } = await sb
    .schema('imade')
    .from('listing_save')
    .upsert(
      { user_id: uid, listing_id: listingId, note: note ?? null },
      { onConflict: 'user_id,listing_id' },
    );
  if (error) {
    if (isMissingRelation(error))
      throw new DbNotProvisionedError('listing_save table has not been created yet');
    throw error;
  }
}

export async function unsaveListing(listingId: string): Promise<void> {
  const uid = getCurrentUserId();
  if (!uid) throw new Error('Must be signed in to unsave a listing.');
  const sb = getSupabaseBrowserClient();
  const { error } = await sb
    .schema('imade')
    .from('listing_save')
    .delete()
    .eq('user_id', uid)
    .eq('listing_id', listingId);
  if (error) {
    if (isMissingRelation(error))
      throw new DbNotProvisionedError('listing_save table has not been created yet');
    throw error;
  }
}
