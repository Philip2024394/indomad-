// apps/web/src/lib/db/likes.ts
//
// Data access for listing_like. Mirrors saves.ts exactly but writes to
// a separate table so the two axes stay independent (a buyer may like
// without saving, or save without liking).

'use client';

import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getCurrentUserId } from './auth-bridge';
import { DbNotProvisionedError } from './types';

function isMissingRelation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  return e.code === '42P01' || /relation .* does not exist/i.test(e.message ?? '');
}

export async function listLikedListingIds(): Promise<string[]> {
  const uid = getCurrentUserId();
  if (!uid) return [];
  const sb = getSupabaseBrowserClient();
  const { data, error } = await sb
    .schema('imade')
    .from('listing_like')
    .select('listing_id')
    .eq('user_id', uid);
  if (error) {
    if (isMissingRelation(error))
      throw new DbNotProvisionedError('listing_like table has not been created yet');
    throw error;
  }
  return (data ?? []).map((r) => r.listing_id as string);
}

export async function likeListing(listingId: string): Promise<void> {
  const uid = getCurrentUserId();
  if (!uid) throw new Error('Must be signed in to like a listing.');
  const sb = getSupabaseBrowserClient();
  const { error } = await sb
    .schema('imade')
    .from('listing_like')
    .upsert({ user_id: uid, listing_id: listingId }, { onConflict: 'user_id,listing_id' });
  if (error) {
    if (isMissingRelation(error))
      throw new DbNotProvisionedError('listing_like table has not been created yet');
    throw error;
  }
}

export async function unlikeListing(listingId: string): Promise<void> {
  const uid = getCurrentUserId();
  if (!uid) throw new Error('Must be signed in to unlike a listing.');
  const sb = getSupabaseBrowserClient();
  const { error } = await sb
    .schema('imade')
    .from('listing_like')
    .delete()
    .eq('user_id', uid)
    .eq('listing_id', listingId);
  if (error) {
    if (isMissingRelation(error))
      throw new DbNotProvisionedError('listing_like table has not been created yet');
    throw error;
  }
}
