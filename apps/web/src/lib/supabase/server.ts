// apps/web/src/lib/supabase/server.ts
//
// Server-side Supabase client factory for IndonesianMade.
//
// Approved scope (owner-sealed 2026-12-12 "SUPABASE FOUNDATION A ONLY"):
//   - foundation only; no tables, no schema, no migrations
//   - uses the publishable (anon) key only — NO service_role key, NO
//     direct Postgres connection string
//   - must be imported only from server components, route handlers,
//     and server actions
//
// Unlike the browser client, server clients are created per request so
// Next.js's request-scoped data cache + any future cookie-bound auth
// does not leak across requests. For this foundation there is no
// cookie binding yet.

import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Build a Supabase client for use inside a single server request. */
export function getSupabaseServerClient(): SupabaseClient {
  if (!url || !anonKey) {
    throw new Error(
      'Supabase server client: NEXT_PUBLIC_SUPABASE_URL or ' +
        'NEXT_PUBLIC_SUPABASE_ANON_KEY is not set. Add them to ' +
        'apps/web/.env.local and restart the dev server.',
    );
  }
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    // Opt out of ambient fetch retries so a flaky network does not hide
    // a real outage during verification.
    global: {
      headers: { 'x-application': 'indoniseamade-web/server' },
    },
  });
}
