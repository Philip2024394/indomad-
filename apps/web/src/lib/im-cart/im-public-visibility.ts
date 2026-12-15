// src/lib/im-cart/im-public-visibility.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Server-side public-visibility gate.
//
// Owner directive 2026-12-14 (Phase 2A P1):
//   "The public catalogue must enforce both publication approval and
//    lifecycle requirements server-side. Do not rely on the current
//    dev-only image route returning 503 to protect the products."
//   "is_active alone must never authorise public publication.
//    publication_mode must be checked. Lifecycle approval requirements
//    must be enforced. Research samples must never become purchasable
//    merely because an override says published."
// ─────────────────────────────────────────────────────────────────────────
//
// This module is a THIN COMPOSITION layer over the two existing gate
// modules:
//   - `im-lifecycle.ts`      — derives status from evidence + mode
//   - `im-completion-gate.ts` — classifies evidence (consulted indirectly)
//
// It exposes pure functions that take (base, override, merged) and return
// a `LifecycleFinding`. No I/O, no fs. Callers in `hq-overrides.ts` do
// the file reads once and pass the records through.
//
// Design notes:
//   1. The gate is STRICTER than the pre-existing is_active check. A
//      product that was publicly visible under the legacy code may NOT
//      be publicly visible under this gate. That is the point — the
//      legacy check missed evidence requirements.
//   2. When an override does not set `publication_mode`, the sealed
//      catalogue intent is used as a fallback (research samples hidden
//      by default; non-research baseline products published by default
//      so pre-override hand-authored demo entries don't go dark).
//   3. Evidence beyond `hq_review_approval` is sourced from separate
//      files (supplier-evidence/, hq-image-review.json, live-fetch
//      records). This phase treats those as unverified unless
//      explicitly surfaced — honouring the "absent field means NOT
//      verified" semantic from im-completion-gate.
//   4. We NEVER mutate the persisted override. A local shallow copy
//      with the resolved fallback is passed to the lifecycle engine
//      — the on-disk override is read-only from this module's view.

import type { ImMockProduct } from './mock-catalogue';
import type { ImProductOverride } from './hq-overrides';
import {
  deriveLifecycleStatus,
  type LifecycleFinding,
  type PublicationMode,
} from './im-lifecycle';

/**
 * Fallback publication_mode when the override does not specify one.
 *
 * - `is_research_sample === true`  → 'hidden'
 *     Imported research samples are hidden by default. The admin must
 *     explicitly move them to 'coming_soon' or 'published' once they
 *     clear the evidence gates.
 *
 * - everything else                → 'published'
 *     Hand-authored baseline catalogue entries (mock-01 et al.) that
 *     predate the publication_mode field continue to appear. The
 *     downstream evidence gates in `deriveLifecycleStatus` still apply
 *     — e.g. a non-research product with price_basis !== 'supplier_confirmed'
 *     still fails the PRICE_CONFIRMATION_REQUIRED gate and renders
 *     `public_visible: false`.
 *
 * This mirrors the sealed catalogue intent: research samples start
 * hidden; approved live content stays visible until something downstream
 * fails.
 */
export function defaultPublicationMode(base: ImMockProduct): PublicationMode {
  return base.is_research_sample ? 'hidden' : 'published';
}

/**
 * Derive evidence tally from available override fields. Everything we
 * can't attest to is reported as `false` — matching the
 * im-completion-gate semantic that an absent field means that gate has
 * NOT been passed.
 *
 * We intentionally do NOT read supplier-evidence / image-review files
 * here. The gate's correctness does not depend on those sources being
 * plumbed in during Phase 2A — any value they'd add (e.g. moving a
 * product from PRICE_CONFIRMATION_REQUIRED to SUPPLIER_CONFIRMATION_REQUIRED)
 * does not change `public_visible`, which is what callers consume.
 */
export function deriveEvidence(override: ImProductOverride | undefined) {
  return {
    hq_review_approved: Boolean(override?.hq_review_approval?.approver),
    // Owner spec 2026-12-15 §13 Q3: honest flags set by publishDraft when a
    // draft was published with supplier_confirmed + proof attached + all
    // non-excluded images APPROVED. Catalogue entries without these flags
    // continue to report `false` (the honesty default — "absent means NOT
    // verified").
    supplier_verified: Boolean(override?.supplier_verified_flag),
    image_rights_all_verified: Boolean(
      override?.image_rights_all_verified_flag,
    ),
    live_fetch_200: false,
  };
}

/**
 * Evaluate the public-visibility lifecycle finding for one product.
 *
 * - `base`    is the sealed catalogue record (read-only).
 * - `override` is the persisted admin override (nullable). NOT mutated.
 * - `merged`  is the result of `applyOverride(base, override)` —
 *             passed in so the caller doesn't recompute it. Its
 *             `image_urls` + `category_slug` + `name` + `price_basis`
 *             feed the lifecycle predicates after admin edits.
 *
 * Returns a complete `LifecycleFinding` (not just a boolean) so callers
 * can also drive tier-appropriate UI, telemetry, and copy — e.g. a
 * COMING_SOON card uses "Register interest", a PUBLISHED card uses
 * "Add to Cart". The listing page can also show the human-readable
 * `next_action` to admins browsing in dev mode.
 */
export function evaluatePublicVisibility(
  base: ImMockProduct,
  override: ImProductOverride | undefined,
  merged: ImMockProduct,
): LifecycleFinding {
  // Resolve publication_mode fallback in a local-only copy. The
  // persisted override is never written here.
  const effectiveOverride: ImProductOverride = {
    ...(override ?? {}),
    publication_mode:
      override?.publication_mode ?? defaultPublicationMode(base),
  };
  const finding = deriveLifecycleStatus({
    product: {
      id: merged.id,
      image_urls: merged.image_urls,
      category_slug: merged.category_slug,
      name: merged.name,
      is_research_sample: merged.is_research_sample,
      price_basis: merged.price_basis,
    },
    override: effectiveOverride,
    evidence: deriveEvidence(override),
  });

  // Owner spec 2026-12-15 §9 — stock-tracker clause. When the most
  // recent stock check on a PUBLISHED product reports out_of_stock, the
  // product stays visible (so customers can discover it) but is NOT
  // purchasable. Does not apply to COMING_SOON (already non-purchasable).
  if (
    finding.publication_mode === 'published' &&
    override?.stock_check_last_status === 'out_of_stock'
  ) {
    return {
      ...finding,
      purchasable: false,
      next_action:
        'Latest stock check reports out_of_stock. Purchase disabled until next check reports in_stock.',
    };
  }

  return finding;
}

/** Boolean: is this product shown on public listings?
 *  Covers COMING_SOON, PUBLISHED, LIVE_VERIFIED. */
export function isPubliclyVisible(
  base: ImMockProduct,
  override: ImProductOverride | undefined,
  merged: ImMockProduct,
): boolean {
  return evaluatePublicVisibility(base, override, merged).public_visible;
}

/** Boolean: is this product purchasable (Add-to-Cart active)?
 *  True ONLY for PUBLISHED and LIVE_VERIFIED. COMING_SOON is false. */
export function isPurchasable(
  base: ImMockProduct,
  override: ImProductOverride | undefined,
  merged: ImMockProduct,
): boolean {
  return evaluatePublicVisibility(base, override, merged).purchasable;
}
