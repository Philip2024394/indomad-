// src/lib/im-factory/eligibility.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — FACTORY-ONLY DIRECTORY RULE.
//
// The Factory Directory lists ONLY actual factories, manufacturers,
// workshops, cooperatives, and agricultural producers. Sourcing agents,
// brokers, resellers, retailers without manufacturing, trading
// companies, export agents, and service providers do NOT belong on
// `/factories`.
//
// Two independent gates decide whether a record appears on the public
// `/factories` grid:
//
//   Gate A — CLASSIFICATION TAXONOMY GATE (this file, pure function).
//     Looks at `factory.classification.declared`. Only a sealed
//     allow-list of production-identity classifications passes.
//     Catalogue authors cannot opt a reseller into the directory by
//     toggling `publication_status: 'published'`.
//
//   Gate B — HQ ELIGIBILITY OVERRIDE (see `hq-factory-overrides.ts`).
//     Independently of publish/unpublish, HQ can mark any record as
//     INELIGIBLE with a reason. This gate exists because taxonomy is
//     declared by the seller and may be wrong — an HQ reviewer who
//     discovers that a record declared `manufacturer` is in fact a
//     reseller must be able to pull it from the directory WITHOUT
//     unpublishing it (unpublish is a different signal: "not ready
//     yet"; ineligible is "will not go on the directory ever, because
//     of what they are").
//
// Both gates are enforced here. A record appears on `/factories` iff
// BOTH gates pass. Removing a record from the directory via either
// gate does NOT delete the record — the canonical row stays, the HQ
// manager can still see it, and the eligibility decision carries a
// reason the HQ reviewer wrote.
// ─────────────────────────────────────────────────────────────────────────

import type {
  ImFactoryClassificationDeclared,
  ImMockFactory,
} from './types';

/**
 * Classifications permitted on the public `/factories` directory.
 * Owner-sealed 2026-12-15. Any value added to
 * `ImFactoryClassificationDeclared` is OPT-OUT by default — a new
 * value only appears on the public grid when it is explicitly added
 * to this set.
 *
 * Eligible = the record represents a party that makes things, at any
 * scale (industrial, workshop, artisan, cooperative, farm).
 */
export const ELIGIBLE_FACTORY_CLASSIFICATIONS: ReadonlySet<ImFactoryClassificationDeclared> =
  new Set<ImFactoryClassificationDeclared>([
    'manufacturer',
    'factory',
    'contract_manufacturer',
    'workshop',
    'artisan',
    'cooperative',
    'agricultural_producer',
  ]);

/**
 * Classifications explicitly INELIGIBLE for the public `/factories`
 * directory. Kept as its own set (not just "the complement of the
 * eligible set") so the taxonomy can expand without silently opting
 * new values into either side.
 *
 * Ineligible = the record represents an intermediary, trader,
 * advocacy body, or state entity that is NOT itself a production
 * facility. These records may still exist in the dataset and be
 * reachable by other surfaces — they are simply not listed on the
 * Factory Directory.
 */
export const INELIGIBLE_FACTORY_CLASSIFICATIONS: ReadonlySet<ImFactoryClassificationDeclared> =
  new Set<ImFactoryClassificationDeclared>([
    'exporter',
    'trading_company',
    'intermediary',
    'state_owned_enterprise',
    'gi_organisation',
  ]);

/** Outcome of the eligibility check. The `reason` field is for HQ
 *  diagnostics; the public UI only cares about `eligible`. */
export type FactoryDirectoryEligibility =
  | { readonly eligible: true }
  | {
      readonly eligible: false;
      readonly reason:
        | 'classification_ineligible'
        | 'classification_unknown'
        | 'hq_marked_ineligible';
      /** Optional free-text detail — for ineligible overrides, this is
       *  the HQ reviewer's note. For taxonomy rejections, this is the
       *  declared classification string. */
      readonly detail?: string;
    };

/** HQ-controlled eligibility override. Independent of publish state.
 *  When present and `eligible === false`, the record is pulled from the
 *  directory regardless of taxonomy. */
export interface ImFactoryEligibilityOverride {
  readonly eligible: boolean;
  /** Reviewer-written reason. Required when `eligible === false` so
   *  the HQ log carries the justification. */
  readonly reason?: string;
  readonly updated_at: string;
  readonly updated_by: string;
}

/**
 * Pure eligibility check — Gate A only. No file I/O, no overrides.
 *
 * Safe to call from any layer (server, test, static generation).
 */
export function checkTaxonomyEligibility(
  factory: Pick<ImMockFactory, 'classification'>,
): FactoryDirectoryEligibility {
  const declared = factory.classification.declared;
  if (ELIGIBLE_FACTORY_CLASSIFICATIONS.has(declared)) {
    return { eligible: true };
  }
  if (INELIGIBLE_FACTORY_CLASSIFICATIONS.has(declared)) {
    return {
      eligible: false,
      reason: 'classification_ineligible',
      detail: declared,
    };
  }
  // A new classification value was added to the union without being
  // placed in either set. Fail closed — a buyer-facing directory must
  // not render records of unknown identity.
  return {
    eligible: false,
    reason: 'classification_unknown',
    detail: declared,
  };
}

/**
 * Full eligibility gate — Gate A AND Gate B. HQ override (when
 * present) wins over taxonomy, in both directions: an HQ reviewer can
 * mark an otherwise-eligible manufacturer INELIGIBLE (e.g. they
 * discovered it is actually a reseller), but canNOT grant eligibility
 * to a taxonomy-rejected record — the taxonomy gate is sealed.
 *
 * Decision table (taxonomy × override):
 *   taxonomy=eligible   + override absent        → ELIGIBLE
 *   taxonomy=eligible   + override.eligible=true → ELIGIBLE (no-op)
 *   taxonomy=eligible   + override.eligible=false→ INELIGIBLE (hq_marked)
 *   taxonomy=ineligible + override absent        → INELIGIBLE (taxonomy)
 *   taxonomy=ineligible + override.eligible=true → INELIGIBLE (taxonomy
 *                                                  still rejects — the
 *                                                  override cannot
 *                                                  grant eligibility)
 *   taxonomy=ineligible + override.eligible=false→ INELIGIBLE (hq_marked
 *                                                  takes precedence as
 *                                                  the more specific
 *                                                  reason)
 */
export function checkFactoryEligibility(
  factory: Pick<ImMockFactory, 'classification'>,
  override: ImFactoryEligibilityOverride | undefined,
): FactoryDirectoryEligibility {
  // Gate B first when it is a negative decision — the HQ reviewer's
  // reason is more informative than the taxonomy's.
  if (override && override.eligible === false) {
    return {
      eligible: false,
      reason: 'hq_marked_ineligible',
      detail: override.reason,
    };
  }
  // Otherwise taxonomy decides. An override of `eligible: true` is a
  // no-op when taxonomy passes, and does NOT rescue a taxonomy
  // rejection — the taxonomy gate is sealed.
  return checkTaxonomyEligibility(factory);
}
