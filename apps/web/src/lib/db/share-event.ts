// apps/web/src/lib/db/share-event.ts
//
// Append-only telemetry for which share channel a buyer picked.
// RLS on share_event allows anyone to INSERT (user_id null for
// logged-out visitors), staff-only SELECT. We fire-and-forget: a
// failure here never blocks the share action itself.

'use client';

import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getCurrentUserId } from './auth-bridge';
import type { ShareChannel } from './types';

export async function recordShareEvent(
  listingId: string,
  channel: ShareChannel,
  locale?: string,
): Promise<void> {
  try {
    const sb = getSupabaseBrowserClient();
    await sb
      .schema('imade')
      .from('share_event')
      .insert({
        listing_id: listingId,
        user_id: getCurrentUserId(),
        channel,
        locale: locale ?? null,
      });
  } catch {
    // Telemetry — never block the share.
  }
}
