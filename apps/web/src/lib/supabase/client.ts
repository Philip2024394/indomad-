// apps/web/src/lib/supabase/client.ts
//
// Browser-side Supabase client singleton for IndonesianMade.
//
// Approved scope (owner-sealed 2026-12-12 "SUPABASE FOUNDATION A ONLY"):
//   - foundation only; no tables, no schema, no migrations
//   - uses the publishable (anon) key only
//   - must be referenced from `'use client'` modules only
//
// The anon key is designed to be shipped to the browser and is scoped
// by Supabase RLS on the server side. Even so, we never log or print
// the key or the project URL from this module — if debugging requires
// identifying the project, log `new URL(url).hostname` ONLY.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Module-level singleton so hot-reloads + repeated imports share the
 *  same WebSocket + fetch pool instead of leaking one per call. */
let browserClient: SupabaseClient | null = null;

/** Lazy-create the browser Supabase client. Throws a descriptive error
 *  if the env is missing so the failure is obvious in dev. Returns the
 *  same instance on every subsequent call within a given browser tab. */
export function getSupabaseBrowserClient(): SupabaseClient {
  if (!url || !anonKey) {
    throw new Error(
      'Supabase browser client: NEXT_PUBLIC_SUPABASE_URL or ' +
        'NEXT_PUBLIC_SUPABASE_ANON_KEY is not set. Add them to ' +
        'apps/web/.env.local and restart the dev server.',
    );
  }
  if (browserClient) return browserClient;
  browserClient = createClient(url, anonKey, {
    auth: {
      // No auth features are approved yet — keep sessions out of storage
      // so we don't silently collect anything.
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  return browserClient;
}
