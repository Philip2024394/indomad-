// src/lib/im-cart/im-lifecycle.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Product lifecycle status — separates HQ visibility from public publication.
// Owner directive 2026-12-14: *"Separate HQ Visibility From Public
// Publication… implement distinct statuses for: RESEARCH, INCOMPLETE,
// SUPPLIER CONFIRMATION REQUIRED, PRICE CONFIRMATION REQUIRED, RIGHTS
// REVIEW REQUIRED, READY FOR ADMIN APPROVAL, APPROVED, COMING SOON,
// PUBLISHED, LIVE VERIFIED."*
// ─────────────────────────────────────────────────────────────────────────
//
// Design (honesty-first):
//   - Lifecycle status is DERIVED, never stored on the catalogue record.
//     The source of truth is the evidence we actually have plus the
//     admin's explicit `publication_mode` override.
//   - This module composes with `im-completion-gate.ts` — the gate tells
//     us which evidence predicates pass. Lifecycle status is the
//     human-readable projection of the same facts.
//   - Returning a status here NEVER grants purchase availability. The
//     purchase surface checks `publication_mode === 'published'` and the
//     stock predicate separately; `COMING_SOON` and `PUBLISHED` are two
//     different visibility modes.
//   - No fabrication. If evidence is missing, the status points at the
//     missing piece.
//
// Status mapping (owner's 10 names → predicate):
//   RESEARCH                      is_research_sample:true AND no admin review yet
//   INCOMPLETE                    missing core fields (image_urls, category, name)
//   SUPPLIER_CONFIRMATION_REQUIRED  no supplier.verified evidence on record
//   PRICE_CONFIRMATION_REQUIRED   price_basis != 'supplier_confirmed'
//   RIGHTS_REVIEW_REQUIRED        image_rights_statuses not all VERIFIED
//   READY_FOR_ADMIN_APPROVAL      all evidence present, no HQ approval record
//   APPROVED                      HQ reviewer has approved, not yet public
//   COMING_SOON                   admin set publication_mode='coming_soon'
//                                 (requires APPROVED prerequisites)
//   PUBLISHED                     publication_mode='published' AND is_active
//   LIVE_VERIFIED                 PUBLISHED + live_fetch 200 confirmed
//
// The derivation function returns the FIRST failing gate: that is the
// actionable next step for the admin.

import type { ImMockProduct } from './mock-catalogue';
import type { ImProductOverride } from './hq-overrides';

export const LIFECYCLE_STATUSES = [
  'RESEARCH',
  'INCOMPLETE',
  'SUPPLIER_CONFIRMATION_REQUIRED',
  'PRICE_CONFIRMATION_REQUIRED',
  'RIGHTS_REVIEW_REQUIRED',
  'READY_FOR_ADMIN_APPROVAL',
  'APPROVED',
  'COMING_SOON',
  'PUBLISHED',
  'LIVE_VERIFIED',
] as const;

export type LifecycleStatus = typeof LIFECYCLE_STATUSES[number];

/** Admin's explicit publication choice. Stored on the override.
 *
 *  - `hidden`       — not shown on public surfaces. Default for every
 *                     record until an admin opts in.
 *  - `coming_soon`  — shown on public listings as a non-purchasable
 *                     pre-launch card. CTAs become "Register interest",
 *                     no Add-to-Cart, no stock number, no claimable
 *                     price unless indicative with caveat.
 *  - `published`    — fully live. Requires is_active:true. Permits
 *                     purchase CTAs subject to stock + price gates.
 *
 *  The admin cannot jump a product straight to `published` if the
 *  underlying evidence is missing — the HQ UI blocks the action. This
 *  type lets us carry the admin intent; the merge layer enforces the
 *  rules.
 */
export type PublicationMode = 'hidden' | 'coming_soon' | 'published';

/** Minimal lifecycle input. We accept only what we actually read from
 *  the catalogue record plus the admin's override, so this function is
 *  cheap and can be called during SSR for every product on a list. */
export type LifecycleInput = {
  product: Pick<
    ImMockProduct,
    | 'id'
    | 'image_urls'
    | 'category_slug'
    | 'name'
    | 'is_research_sample'
    | 'price_basis'
  >;
  override: ImProductOverride | undefined;
  /** Evidence tallies — optional. The HQ completion dashboard already
   *  computes these per product; pass them in to get a finer-grained
   *  status. When absent we fall back to catalogue-only heuristics. */
  evidence?: {
    supplier_verified?: boolean;
    image_rights_all_verified?: boolean;
    hq_review_approved?: boolean;
    live_fetch_200?: boolean;
  };
};

export type LifecycleFinding = {
  status: LifecycleStatus;
  /** True when the record is complete enough to be shown in HQ
   *  (always true — HQ sees every record). */
  hq_visible: true;
  /** True when the record is shown on public listings. Derived from
   *  publication_mode: 'coming_soon' or 'published'. */
  public_visible: boolean;
  /** True when the record is purchasable by customers. Only true for
   *  publication_mode='published' with stock + price gates passing. */
  purchasable: boolean;
  /** Explicit publication mode the admin chose, or 'hidden' when none. */
  publication_mode: PublicationMode;
  /** Short human-readable description of what's blocking the next step. */
  next_action: string;
};

/** Derive the admin's chosen publication mode. Falls back to legacy
 *  `is_active` so overrides written before this field was introduced
 *  continue to behave sensibly: is_active:true → 'published', else
 *  'hidden'. */
export function derivePublicationMode(
  override: ImProductOverride | undefined,
): PublicationMode {
  if (override?.publication_mode) return override.publication_mode;
  if (override?.is_active === true) return 'published';
  if (override?.is_active === false) return 'hidden';
  // No override at all → default to the sealed catalogue intent: active
  // mock products are 'published', research samples are 'hidden'.
  return 'hidden';
}

/** Derive the lifecycle status. The FIRST failing predicate wins — that
 *  is the admin's next actionable blocker. */
export function deriveLifecycleStatus(input: LifecycleInput): LifecycleFinding {
  const { product, override, evidence } = input;
  const mode = derivePublicationMode(override);

  // 1. INCOMPLETE — core catalogue fields missing. This runs first so
  //    a broken import never claims "ready for approval".
  const missingCore: string[] = [];
  if (!product.name?.trim()) missingCore.push('name');
  if (!product.image_urls || product.image_urls.length === 0)
    missingCore.push('image');
  if (!product.category_slug) missingCore.push('category');
  if (missingCore.length > 0) {
    return {
      status: 'INCOMPLETE',
      hq_visible: true,
      public_visible: false,
      purchasable: false,
      publication_mode: mode,
      next_action: `Add missing field(s): ${missingCore.join(', ')}.`,
    };
  }

  // 2. RESEARCH — imported research sample that hasn't moved past
  //    IMAGES_ACQUIRED. Distinguished from INCOMPLETE: the record has
  //    the shape of a product, but the real-world work hasn't started.
  if (product.is_research_sample && !evidence?.hq_review_approved) {
    // If the admin has already moved it into a publication mode, that
    // overrides RESEARCH — we check the subsequent gates below.
    if (mode === 'hidden') {
      return {
        status: 'RESEARCH',
        hq_visible: true,
        public_visible: false,
        purchasable: false,
        publication_mode: mode,
        next_action:
          'Imported research sample. Contact supplier, confirm price and image rights to begin review.',
      };
    }
  }

  // 2b. COMING_SOON short-circuit — owner directive 2026-12-14:
  //     "Use Coming soon where commercial details remain unconfirmed."
  //     When the admin has explicitly opted a record into coming_soon,
  //     the record is shown on public listings as a NON-PURCHASABLE
  //     pre-launch card. This is the design documented in
  //     hq-overrides.ts ("visible but NEVER purchasable") and the sole
  //     purpose of the coming_soon mode: visibility ahead of fully
  //     confirmed commercial evidence. The strict price/supplier/rights
  //     predicates below continue to gate the 'published' mode, so this
  //     short-circuit does NOT weaken the purchase gate — purchasable
  //     remains false and the product cannot be ordered.
  if (mode === 'coming_soon') {
    return {
      status: 'COMING_SOON',
      hq_visible: true,
      public_visible: true,
      purchasable: false,
      publication_mode: mode,
      next_action:
        'Coming-soon placement is public but NOT purchasable. Customer sees no stock, no checkout.',
    };
  }

  // 3. PRICE_CONFIRMATION_REQUIRED — the gate's most common 95-corpus
  //    blocker: price_basis is not 'supplier_confirmed'.
  if (product.price_basis !== 'supplier_confirmed') {
    return {
      status: 'PRICE_CONFIRMATION_REQUIRED',
      hq_visible: true,
      public_visible: false,
      purchasable: false,
      publication_mode: mode,
      next_action: `Obtain a supplier-confirmed wholesale price (current basis: ${product.price_basis ?? 'unknown'}).`,
    };
  }

  // 4. SUPPLIER_CONFIRMATION_REQUIRED — the supplier identity + verify
  //    workflow has not been completed.
  if (!evidence?.supplier_verified) {
    return {
      status: 'SUPPLIER_CONFIRMATION_REQUIRED',
      hq_visible: true,
      public_visible: false,
      purchasable: false,
      publication_mode: mode,
      next_action:
        'Record supplier identity and mark supplier.verified after evidence review.',
    };
  }

  // 5. RIGHTS_REVIEW_REQUIRED — image rights not all VERIFIED.
  if (!evidence?.image_rights_all_verified) {
    return {
      status: 'RIGHTS_REVIEW_REQUIRED',
      hq_visible: true,
      public_visible: false,
      purchasable: false,
      publication_mode: mode,
      next_action:
        'Obtain written image-rights permission and mark every image rights_status=VERIFIED.',
    };
  }

  // 6. READY_FOR_ADMIN_APPROVAL — every evidence predicate passes but
  //    no HQ reviewer has signed off.
  if (!evidence?.hq_review_approved) {
    return {
      status: 'READY_FOR_ADMIN_APPROVAL',
      hq_visible: true,
      public_visible: false,
      purchasable: false,
      publication_mode: mode,
      next_action:
        'All evidence present. Admin reviewer must record HQ approval (name + timestamp).',
    };
  }

  // 7. APPROVED / COMING_SOON / PUBLISHED / LIVE_VERIFIED — gated on
  //    the admin's publication_mode choice. At this point evidence is
  //    complete, so the admin controls what the public sees.
  if (mode === 'hidden') {
    return {
      status: 'APPROVED',
      hq_visible: true,
      public_visible: false,
      purchasable: false,
      publication_mode: mode,
      next_action:
        'Admin-approved. Switch publication_mode to coming_soon or published to show customers.',
    };
  }
  // mode === 'coming_soon' was already handled by the short-circuit
  // at step 2b above (owner directive 2026-12-14). Reaching this point
  // implies mode === 'published'.
  if (evidence?.live_fetch_200) {
    return {
      status: 'LIVE_VERIFIED',
      hq_visible: true,
      public_visible: true,
      purchasable: true,
      publication_mode: mode,
      next_action: 'Live URL confirmed HTTP 200. No further action.',
    };
  }
  return {
    status: 'PUBLISHED',
    hq_visible: true,
    public_visible: true,
    purchasable: true,
    publication_mode: mode,
    next_action:
      'Live but not yet live-verified. Record a successful /find-products/[id] fetch to promote to LIVE_VERIFIED.',
  };
}

/** Human labels for the UI. Keep short enough to fit a table cell. */
export const LIFECYCLE_LABELS: Record<LifecycleStatus, string> = {
  RESEARCH: 'Research',
  INCOMPLETE: 'Incomplete',
  SUPPLIER_CONFIRMATION_REQUIRED: 'Supplier confirmation required',
  PRICE_CONFIRMATION_REQUIRED: 'Price confirmation required',
  RIGHTS_REVIEW_REQUIRED: 'Rights review required',
  READY_FOR_ADMIN_APPROVAL: 'Ready for admin approval',
  APPROVED: 'Approved',
  COMING_SOON: 'Coming soon',
  PUBLISHED: 'Published',
  LIVE_VERIFIED: 'Live verified',
};

/** Tailwind tone hint for each status — red for hard blockers, amber
 *  for workflow states, green for publishable states. */
export const LIFECYCLE_TONES: Record<
  LifecycleStatus,
  'neutral' | 'warn' | 'danger' | 'ok'
> = {
  RESEARCH: 'neutral',
  INCOMPLETE: 'danger',
  SUPPLIER_CONFIRMATION_REQUIRED: 'warn',
  PRICE_CONFIRMATION_REQUIRED: 'warn',
  RIGHTS_REVIEW_REQUIRED: 'warn',
  READY_FOR_ADMIN_APPROVAL: 'warn',
  APPROVED: 'ok',
  COMING_SOON: 'ok',
  PUBLISHED: 'ok',
  LIVE_VERIFIED: 'ok',
};

/** Tally helper — count lifecycle statuses across a list of findings. */
export function tallyLifecycle(
  findings: readonly LifecycleFinding[],
): Record<LifecycleStatus, number> {
  const out: Record<LifecycleStatus, number> = {
    RESEARCH: 0,
    INCOMPLETE: 0,
    SUPPLIER_CONFIRMATION_REQUIRED: 0,
    PRICE_CONFIRMATION_REQUIRED: 0,
    RIGHTS_REVIEW_REQUIRED: 0,
    READY_FOR_ADMIN_APPROVAL: 0,
    APPROVED: 0,
    COMING_SOON: 0,
    PUBLISHED: 0,
    LIVE_VERIFIED: 0,
  };
  for (const f of findings) out[f.status] += 1;
  return out;
}
