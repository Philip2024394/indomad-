// src/lib/im-cart/price-audit.ts
//
// ─────────────────────────────────────────────────────────────────────
// Canonical price-capture math + audit chain
// Owner directive 2026-12-14 (sealed, delivered in the EXECUTION FIX
// PRODUCT DESCRIPTIONS AND PRICE RECOVERY instruction):
//   "Preserve the original source price separately from the converted
//    selling price. Use the existing approved conversion calculation
//    of IDR ÷ 200 to obtain GBP pence, then apply the 10% sourcing
//    margin. Do not round or overwrite the original source amount."
//
// This module is the SINGLE place where the conversion arithmetic
// lives. Any other place that computes +10% or ÷200 is a drift point —
// prefer importing from here.
//
// Audit chain fields written per owner directive:
//   - original_idr               : raw IDR captured from source
//   - source_url                 : the seller URL
//   - source_product_id          : marketplace product id
//   - source_variant_id?         : marketplace variant/model id if any
//   - captured_at                : ISO-8601 timestamp of capture
//   - gbp_converted_minor        : original_idr ÷ 200 (pre-margin, pence)
//   - margin_percent             : 10 (bps/100 — kept explicit so a
//                                  future adjustment is visible in the
//                                  audit record, not hidden in code)
//   - idr_final                  : round(original_idr × 1.10) (what the
//                                  ID-locale customer sees)
//   - final_gbp_minor            : round(idr_final ÷ 200) (what the
//                                  EN-locale customer sees)
//   - margin_added_minor         : final_gbp_minor − gbp_converted_minor
//                                  (cross-check; redundant with the
//                                  above but handy for reconciliation)
//   - price_basis                : 'indicative_reference' (owner
//                                  clarification 2026-12-14: Shopee
//                                  observed price is NOT confirmed
//                                  wholesale. Supplier-confirmed is a
//                                  separate downstream basis.)
//   - verification_status        : 'source_observed' until supplier
//                                  confirms. Never claim confirmed on
//                                  a scraped or capture-entered price.
//
// Honesty invariants:
//   - original_idr is never rounded, never overwritten.
//   - A zero or negative IDR is rejected (never persisted as a price).
//   - The HQ render layer stores the computed GBP/IDR in
//     price_by_locale (so existing render code keeps working); the
//     full audit chain is kept alongside in override.price_audit for
//     traceability.

export const IM_IDR_PER_GBP = 20_000; // → ÷200 pence (per owner-sealed rate)
export const IM_MARGIN_PERCENT = 10;

export interface PriceAuditChain {
  original_idr: number;
  source_url: string;
  source_product_id: string;
  source_variant_id?: string | null;
  captured_at: string;
  gbp_converted_minor: number;
  margin_percent: number;
  idr_final: number;
  final_gbp_minor: number;
  margin_added_minor: number;
  price_basis: 'indicative_reference';
  verification_status: 'source_observed';
  /** Who/what performed the capture. 'hq-manual' for owner entry,
   *  'playwright-<run-id>' for automated capture. */
  captured_by: string;
}

export interface ComputePriceInput {
  original_idr: number;
  source_url: string;
  source_product_id: string;
  source_variant_id?: string | null;
  captured_by: string;
  captured_at?: string; // optional override for testing
}

export interface ComputePriceResult {
  ok: true;
  audit: PriceAuditChain;
  // Convenience for callers that want to write price_by_locale:
  price_by_locale: {
    en: { minor: number; currency: 'GBP' };
    id: { minor: number; currency: 'IDR' };
  };
}

export interface ComputePriceError {
  ok: false;
  error: string;
}

/**
 * Canonical capture math. Returns both the audit chain and a ready-to-
 * persist price_by_locale object. Exactly one place in the codebase
 * computes +10% and ÷200 — this one.
 */
export function computePriceFromIdr(
  input: ComputePriceInput,
): ComputePriceResult | ComputePriceError {
  const { original_idr } = input;
  if (!Number.isFinite(original_idr) || !Number.isInteger(original_idr)) {
    return { ok: false, error: 'original_idr must be a finite integer.' };
  }
  if (original_idr <= 0) {
    return {
      ok: false,
      error: 'original_idr must be > 0. Zero or negative prices are never persisted (use null/missing instead).',
    };
  }
  if (original_idr > 1_000_000_000) {
    return { ok: false, error: 'original_idr unreasonably large (> 1,000,000,000 Rp).' };
  }
  if (!input.source_url || typeof input.source_url !== 'string') {
    return { ok: false, error: 'source_url is required.' };
  }
  if (!input.source_product_id || typeof input.source_product_id !== 'string') {
    return { ok: false, error: 'source_product_id is required.' };
  }

  // Conversion
  const gbp_converted_minor = Math.round(original_idr / (IM_IDR_PER_GBP / 100));
  // Margin
  const idr_final = Math.round(original_idr * (1 + IM_MARGIN_PERCENT / 100));
  const final_gbp_minor = Math.round(idr_final / (IM_IDR_PER_GBP / 100));
  const margin_added_minor = final_gbp_minor - gbp_converted_minor;

  const audit: PriceAuditChain = {
    original_idr,
    source_url: input.source_url,
    source_product_id: input.source_product_id,
    source_variant_id: input.source_variant_id ?? null,
    captured_at: input.captured_at ?? new Date().toISOString(),
    gbp_converted_minor,
    margin_percent: IM_MARGIN_PERCENT,
    idr_final,
    final_gbp_minor,
    margin_added_minor,
    price_basis: 'indicative_reference',
    verification_status: 'source_observed',
    captured_by: input.captured_by,
  };

  return {
    ok: true,
    audit,
    price_by_locale: {
      en: { minor: final_gbp_minor, currency: 'GBP' },
      id: { minor: idr_final, currency: 'IDR' },
    },
  };
}
