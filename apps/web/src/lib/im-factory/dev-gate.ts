// src/lib/im-factory/dev-gate.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Dev-only kill switch for the Factory Directory HQ surface.
// Owner directive 2026-12-15 (Factory Directory completion cycle).
// ─────────────────────────────────────────────────────────────────────────
//
// WHAT THIS IS
// ------------
// A one-line env gate used by:
//   • app/hq/factories/page.tsx              (list)
//   • app/hq/factories/[factoryId]/page.tsx  (edit)
//   • app/api/hq-dev/factories/[factoryId]/route.ts  (PATCH)
//
// It returns `true` ONLY when the running process is both (a) in
// Node's `development` mode AND (b) the operator has explicitly opted
// in with `HQ_DEV_API_ENABLED=true`. Both conditions are required.
//
// WHAT THIS IS NOT
// ----------------
// This is NOT HQ authentication. It is a kill switch. Real HQ auth
// (Workstream A + Business Gateway /hq/ authorisation + Supabase
// session) does not exist yet. A caller with network access to the
// dev endpoint while the switch is on can PATCH any factory record.
//
// WHY THE EXTRA NODE_ENV CHECK
// ----------------------------
// The owner's 2026-12-15 completion directive explicitly rules that
// `NODE_ENV !== 'production'` is insufficient on its own: staging and
// preview environments may be built with `NODE_ENV=production` AND
// mis-configured env vars, and a bare `HQ_DEV_API_ENABLED=true`
// without a development build would still expose the surface. We
// therefore require BOTH an explicit opt-in AND a development build.
//
// To use locally:
//   `HQ_DEV_API_ENABLED=true pnpm dev`  (or add to apps/web/.env.local)

export function isFactoryHqDevEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED !== 'true') return false;
  if (process.env.NODE_ENV !== 'development') return false;
  return true;
}

/** Human-readable reason the gate is closed — used in the
 *  "disabled" message on HQ pages so an operator understands which
 *  flag is missing. Never shown to buyers (HQ pages 404 for them). */
export function factoryHqDevGateReason(): string | null {
  if (process.env.NODE_ENV !== 'development') {
    return 'This HQ surface is only reachable from a Next.js development build.';
  }
  if (process.env.HQ_DEV_API_ENABLED !== 'true') {
    return 'HQ_DEV_API_ENABLED is not set to "true" in this environment.';
  }
  return null;
}
