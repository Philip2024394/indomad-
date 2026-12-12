// src/lib/im-variants/types.ts
//
// Variant record shape used on IndoniseaMade product pages. One row
// per variant — same shape the NEX seller `VariantsBuilder` emits.
//
// Price and stock overrides are optional: when absent, the variant
// inherits from the parent product.

import type { ImVariantAxis } from './axes';

export interface ImVariantRow {
  /** Stable id within the parent product (e.g. "belt-85"). */
  readonly id: string;
  /** Human-readable value shown in the picker (e.g. "85", "Red"). */
  readonly name: string;
  readonly axis: ImVariantAxis;
  /** Optional price override in minor units. When null, variant inherits
   *  the parent product's price for the active locale. */
  readonly price_minor_override?: number | null;
  /** Optional per-variant stock figure. Honours mock-values doctrine —
   *  must be `null` when no seller has confirmed a count. */
  readonly stock_count?: number | null;
  /** Stock provenance flag for this variant, independent of the parent
   *  product's `stock.basis`. Only required when `stock_count` is set. */
  readonly stock_basis?:
    | 'seller_declared'
    | 'independently_verified'
    | 'awaiting_supplier_confirmation';
  /** Optional per-variant thumbnail shown on the left of the variant
   *  row. Truthful reuse of the parent product photograph is permitted
   *  when the variant is the same physical item in a different size /
   *  accessory configuration. `null` or omitted → row renders without a
   *  thumbnail slot. */
  readonly image_url?: string | null;
}

/** Variant group attached to a product. Contains all the variant rows
 *  plus the optional template key that drives size-chart display. */
export interface ImVariantGroup {
  /** Label the buyer sees above the picker (e.g. "Size", "Colour"). */
  readonly label: string;
  /** Which template seeded this group (drives size-chart render). */
  readonly template_key?: string | null;
  readonly rows: ReadonlyArray<ImVariantRow>;
}
