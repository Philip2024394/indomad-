// src/lib/im-variants/matrix-types.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Multi-axis variant representation.
//
// Phase 2B authorisation (owner, 2026-12-14):
//   "Design and implement a structured variant representation supporting
//    multiple axes. Preserve original source variant IDs, axis labels,
//    values, valid combinations and provenance. Do not generate
//    combinations absent from source evidence."
//
// This type is a SIBLING to `ImVariantGroup` — it is NOT a replacement.
// Single-axis records that already use `ImVariantGroup` are untouched.
// Products recovered from Cycle 4 provenance (and, in the future, any
// multi-axis source) use `ImVariantMatrix` instead. A product has at
// most one of `variants` or `variants_matrix` set.
//
// The model is intentionally conservative:
//
//   1. Axes are stored in order.
//   2. Each axis value carries BOTH the source label (Indonesian or
//      mixed-case original) AND the customer-facing label (English, from
//      the controlled lookup). The source label is retained in HQ
//      provenance even when a customer label is available.
//   3. Combinations are an explicit list of SOURCE-OBSERVED combinations.
//      This file never contains the Cartesian product of axis values
//      because the source rarely offers every intersection.
//   4. Prices and stock stay `null` until independently verified.
//   5. Image URLs point at the original source CDN and are retained for
//      audit only — public display requires the separate image-rights
//      review workflow.
//   6. `unresolved_axis_keys` enumerates source labels that the
//      controlled translation map did NOT recognise. Those axes remain
//      visible to HQ reviewers so they can decide whether to extend the
//      map or leave the axis in Indonesian. The customer-facing surface
//      must suppress any axis listed here until an HQ decision is made.
// ─────────────────────────────────────────────────────────────────────────

import type { ImVariantAxis } from './axes';

/** A single value on one axis (e.g. "Hitam" / "Black" on the colour axis). */
export interface ImVariantAxisValue {
  /** Stable per-axis value id. Preserved verbatim from the source when
   *  available (e.g. the Shopee option index) so the import is
   *  idempotent and reversible. */
  readonly id: string;
  /** Original source label. Preserved even after translation so HQ can
   *  audit what the supplier actually wrote. */
  readonly name_source: string;
  /** Customer-facing label. Equals `name_source` when the controlled
   *  translation map returned no mapping — the surface must not invent a
   *  translation. */
  readonly name_customer: string;
  /** Optional original source image URL for this value. Retained for
   *  provenance; public customer-facing display is gated separately on
   *  image-rights review. `null` when no image accompanied the value. */
  readonly image_url?: string | null;
}

/** One axis of a multi-axis variant matrix (e.g. Colour, Size, Material). */
export interface ImVariantAxisDescriptor {
  /** Canonical axis enum. Taken from the 10-axis set in `./axes.ts`. */
  readonly key: ImVariantAxis;
  /** Original source label as written by the supplier
   *  (e.g. "Warna", "Ukuran", "Varian"). */
  readonly label_source: string;
  /** Customer-facing label after controlled translation
   *  (e.g. "Colour", "Size"). Equal to `label_source` when the map had
   *  no entry — the renderer must either suppress the axis or honour
   *  the owner's "flag for review" stance. */
  readonly label_customer: string;
  /** Optional size-chart template key (pass-through for parity with
   *  single-axis `ImVariantGroup.template_key`). */
  readonly template_key?: string | null;
  /** Ordered axis values. At least one entry. No duplicate `id`s. */
  readonly values: ReadonlyArray<ImVariantAxisValue>;
}

/** One source-observed combination of axis values. NEVER the Cartesian
 *  product — only combinations that the source actually declared. */
export interface ImVariantCombination {
  /** Original source variant id, preserved verbatim. */
  readonly id: string;
  /**
   * Axis selection for this combination. Keys MUST be the `key` field of
   * one of the axes in `ImVariantMatrix.axes`. Values MUST be an `id`
   * from the corresponding axis's `values` list. The validator enforces
   * both invariants.
   */
  readonly axis_values: Readonly<Record<string, string>>;
  /**
   * Honesty invariant: `null` until an independent price confirmation
   * lands. The product-page formatter renders "Price unavailable" when
   * null.
   */
  readonly price_minor_override: number | null;
  /**
   * Honesty invariant: `null` until an independent stock count lands.
   * `seller_declared` counts live on the parent product's `stock`
   * field, not here.
   */
  readonly stock_count: number | null;
  /** Stock provenance flag. Only meaningful when `stock_count` is set. */
  readonly stock_basis?:
    | 'seller_declared'
    | 'independently_verified'
    | 'awaiting_supplier_confirmation';
  /** Optional source image URL for the combination (distinct from axis
   *  value images). Retained for provenance; not customer-facing until
   *  image-rights review signs off. */
  readonly image_url?: string | null;
}

/** Full multi-axis variant matrix attached to a product. */
export interface ImVariantMatrix {
  /** Ordered axes. Length ≥ 1. Single-axis cycle4 recoveries land here
   *  with `axes.length === 1` so the HQ renderer has one branch to
   *  learn. */
  readonly axes: ReadonlyArray<ImVariantAxisDescriptor>;
  /** Source-observed combinations. Length ≥ 1. Never Cartesian-filled. */
  readonly combinations: ReadonlyArray<ImVariantCombination>;
  /** Provenance pointer. Required so HQ can trace every row back to the
   *  originating research record. */
  readonly source_provenance: {
    /** System the record originated from (`'shopee'` for cycle4 import). */
    readonly source_system: string;
    /** Original source product identifier, preserved verbatim. */
    readonly source_product_id?: string | null;
    /** ISO date the capture occurred (not the import date). */
    readonly captured_at?: string | null;
    /**
     * Source axis labels that the controlled translation map did NOT
     * recognise. Flagged here so HQ reviewers can see them. Empty array
     * means every axis resolved to a canonical enum + customer label.
     * The customer-facing surface MUST suppress axes listed here.
     */
    readonly unresolved_axis_keys: ReadonlyArray<string>;
    /** Optional free-text note (e.g. "Multi-axis import 2026-12-14"). */
    readonly notes?: string | null;
  };
}
