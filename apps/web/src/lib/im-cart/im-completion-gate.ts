// src/lib/im-cart/im-completion-gate.ts
//
// Product Completion Gate — 12 explicit statuses.
//
// Owner directive 2026-12-14:
//   DISCOVERED → EXTRACTED → IMAGES ACQUIRED → PRICE VERIFIED →
//   NORMALISED → IMPORTED TO HQ → HQ REVIEW APPROVED →
//   RIGHTS APPROVED → SUPPLIER VERIFIED → ORIGIN VERIFIED →
//   PUBLISHED → LIVE VERIFIED → COMPLETE
//
// This module intentionally mirrors pipelines/ingestion/stages/gate.py
// one-for-one. Changes to the ordered list or the pass predicates MUST
// be applied in both files in the same commit.
//
// Honesty rules:
//   * Classification is predicate-only. We never fetch anything here.
//   * A product's `highest_status` is the last gate it passes in order.
//   * HQ-complete and live-complete are returned as separate booleans.
//   * We NEVER fabricate approval, rights, supplier verification or
//     live-fetch evidence. Caller must supply real evidence fields.
//   * The dashboard that consumes this must show both totals so a batch
//     completion % never hides individual-product gaps.
//
// Not a client component. Pure data.

export const GATE_STATUSES = [
  'DISCOVERED',
  'EXTRACTED',
  'IMAGES_ACQUIRED',
  'PRICE_VERIFIED',
  'NORMALISED',
  'IMPORTED_TO_HQ',
  'HQ_REVIEW_APPROVED',
  'RIGHTS_APPROVED',
  'SUPPLIER_VERIFIED',
  'ORIGIN_VERIFIED',
  'PUBLISHED',
  'LIVE_VERIFIED',
  'COMPLETE',
] as const;

export type GateStatus = typeof GATE_STATUSES[number] | 'PENDING';

export const HQ_COMPLETE_STATUSES: ReadonlySet<GateStatus> = new Set([
  'IMPORTED_TO_HQ',
  'HQ_REVIEW_APPROVED',
  'RIGHTS_APPROVED',
  'SUPPLIER_VERIFIED',
  'ORIGIN_VERIFIED',
  'PUBLISHED',
  'LIVE_VERIFIED',
  'COMPLETE',
]);

export const LIVE_COMPLETE_STATUSES: ReadonlySet<GateStatus> = new Set([
  'PUBLISHED',
  'LIVE_VERIFIED',
  'COMPLETE',
]);

/**
 * All optional — absent field means that gate has NOT been passed.
 * Never fill a field with a placeholder; if we lack evidence, omit it.
 */
export type GateProductRecord = {
  product_key: string;
  discovered?: boolean;
  extracted?: boolean;
  image_count_with_bytes?: number;
  price_basis?: 'supplier_confirmed' | 'indicative_reference' | 'prototype_mock' | string | null;
  normalised_at?: string | null;
  imported_to_hq_at?: string | null;
  hq_review_approval?: { approver: string; ts: string } | null;
  image_rights_statuses?: readonly string[];
  supplier_verified?: boolean;
  supplier_contact_recorded?: boolean;
  origin_attestation_doc?: string | null;
  is_active?: boolean;
  live_fetch?: { http_status: number; fetched_at: string } | null;
};

export type GateFinding = {
  product_key: string;
  highest_status: GateStatus;
  hq_complete: boolean;
  live_complete: boolean;
  blockers: string[];
};

/**
 * Classify one product record against the 12-status gate.
 * The first failed check determines highest_status; subsequent checks
 * are recorded as blockers so the dashboard can show all gaps.
 */
export function classifyProduct(rec: GateProductRecord): GateFinding {
  const blockers: string[] = [];
  let highest: GateStatus = 'PENDING';
  let halted = false;

  function step(cond: boolean, name: GateStatus, why: string) {
    if (halted) {
      blockers.push(why);
      return;
    }
    if (cond) {
      highest = name;
    } else {
      halted = true;
      blockers.push(why);
    }
  }

  step(rec.discovered === true, 'DISCOVERED', 'No discovery record.');
  step(rec.extracted === true, 'EXTRACTED', 'No /products/details payload captured.');
  step((rec.image_count_with_bytes ?? 0) > 0, 'IMAGES_ACQUIRED', 'No image with bytes > 0.');
  step(rec.price_basis === 'supplier_confirmed', 'PRICE_VERIFIED',
    `price_basis is "${rec.price_basis ?? 'null'}" — not supplier_confirmed.`);
  step(Boolean(rec.normalised_at), 'NORMALISED', 'Not normalised.');
  step(Boolean(rec.imported_to_hq_at), 'IMPORTED_TO_HQ',
    'Not present in hq-product-overrides.json via Stage F.');
  step(
    Boolean(rec.hq_review_approval?.approver) && Boolean(rec.hq_review_approval?.ts),
    'HQ_REVIEW_APPROVED',
    'No HQ review approval record.',
  );
  step(
    Array.isArray(rec.image_rights_statuses) &&
      rec.image_rights_statuses.length > 0 &&
      rec.image_rights_statuses.every((s) => s === 'VERIFIED'),
    'RIGHTS_APPROVED',
    'At least one image has rights_status != VERIFIED.',
  );
  step(
    rec.supplier_verified === true && rec.supplier_contact_recorded === true,
    'SUPPLIER_VERIFIED',
    'supplier.verified != true or contact not recorded.',
  );
  step(Boolean(rec.origin_attestation_doc), 'ORIGIN_VERIFIED',
    'No supplier-signed country-of-origin attestation.');
  step(rec.is_active === true, 'PUBLISHED',
    'is_active != true — listing not published to customers.');
  step(rec.live_fetch?.http_status === 200, 'LIVE_VERIFIED',
    'Live HTTP fetch did not confirm 200.');

  // If every step above passed, promote to COMPLETE.
  if (!halted && (highest as GateStatus) === 'LIVE_VERIFIED') {
    highest = 'COMPLETE';
  }

  return {
    product_key: rec.product_key,
    highest_status: highest,
    hq_complete: HQ_COMPLETE_STATUSES.has(highest),
    live_complete: LIVE_COMPLETE_STATUSES.has(highest),
    blockers,
  };
}

export type GateTally = {
  total: number;
  hq_catalogue_complete: number;
  live_catalogue_complete: number;
  by_status: Record<GateStatus, number>;
};

export function tallyGate(findings: readonly GateFinding[]): GateTally {
  const by_status: Record<GateStatus, number> = {
    PENDING: 0,
    DISCOVERED: 0,
    EXTRACTED: 0,
    IMAGES_ACQUIRED: 0,
    PRICE_VERIFIED: 0,
    NORMALISED: 0,
    IMPORTED_TO_HQ: 0,
    HQ_REVIEW_APPROVED: 0,
    RIGHTS_APPROVED: 0,
    SUPPLIER_VERIFIED: 0,
    ORIGIN_VERIFIED: 0,
    PUBLISHED: 0,
    LIVE_VERIFIED: 0,
    COMPLETE: 0,
  };
  let hq = 0;
  let live = 0;
  for (const f of findings) {
    by_status[f.highest_status] = (by_status[f.highest_status] ?? 0) + 1;
    if (f.hq_complete) hq += 1;
    if (f.live_complete) live += 1;
  }
  return {
    total: findings.length,
    hq_catalogue_complete: hq,
    live_catalogue_complete: live,
    by_status,
  };
}
