// src/lib/im-freight/cbm.ts
//
// Pure CBM / weight accumulation from a cart.
//
// Honest coverage model: the cart line itself only carries weight +
// its provenance basis/scope (ImCartItem). Dimensions live on the
// product catalogue record (ImMockProduct.dimensions_cm) and must
// be looked up via an id→dims map provided by the caller (RSC layer).
//
// When a line's id isn't in the map OR the map entry is null, we
// report it as `missing_dims` — the viz uses that count to render
// the coverage badge honestly ("estimate based on N of M lines"),
// never a fabricated total.

import type { ImCartItem } from '@/lib/im-cart/cart-types';

export type ImMeasurementBasis =
  | 'supplier_declared'
  | 'researcher_estimated'
  | 'physically_verified';
export type ImMeasurementScope = 'product_only' | 'packed_shipping';

/** One dimensional record the caller resolves from the catalogue. */
export interface ImLineDimensions {
  readonly length_cm: number;
  readonly width_cm: number;
  readonly height_cm: number;
  readonly basis: ImMeasurementBasis | null;
  readonly scope: ImMeasurementScope | null;
}

/** Map from product id → dims (or null when the catalogue has no
 *  dims recorded for that id). Caller may simply pass {} when no
 *  dims are known for any line — the viz will render the fully-honest
 *  "0% coverage" empty state. */
export type ImDimensionsByProductId = Readonly<Record<string, ImLineDimensions | null>>;

export interface ImCbmLine {
  readonly key: string;
  readonly id: string;
  readonly name: string;
  readonly quantity: number;
  /** cm³ for one unit (length × width × height). 0 when unknown. */
  readonly unit_cm3: number;
  /** cm³ for the full quantity on this cart line. 0 when unknown. */
  readonly line_cm3: number;
  readonly unit_grams: number;
  readonly line_grams: number;
  readonly has_dims: boolean;
  readonly has_weight: boolean;
  readonly dim_basis: ImMeasurementBasis | null;
  readonly dim_scope: ImMeasurementScope | null;
  readonly weight_basis: ImMeasurementBasis | null;
  readonly weight_scope: ImMeasurementScope | null;
}

export interface ImCbmTotals {
  readonly total_m3: number;
  readonly total_kg: number;
  readonly total_lines: number;
  readonly lines_with_dims: number;
  readonly lines_missing_dims: number;
  readonly lines_with_weight: number;
  readonly lines_missing_weight: number;
  readonly total_quantity: number;
  readonly lines: ReadonlyArray<ImCbmLine>;
}

/** Severity order for provenance basis (worst first). Used to surface
 *  the single worst-basis label on the viz badge so the user is
 *  never upsold a verified claim they haven't earned. */
const BASIS_RANK: Record<NonNullable<ImMeasurementBasis>, number> = {
  researcher_estimated: 0,
  supplier_declared: 1,
  physically_verified: 2,
};

export function worseBasis(
  a: ImMeasurementBasis | null,
  b: ImMeasurementBasis | null,
): ImMeasurementBasis | null {
  if (!a) return b;
  if (!b) return a;
  return BASIS_RANK[a] <= BASIS_RANK[b] ? a : b;
}

/** Any line whose scope is `product_only` disqualifies the total from
 *  being presented as a "packed, ready to ship" figure — packed
 *  dimensions and product dimensions are different concerns under
 *  the sealed Freight Data Foundation doctrine. */
export function hasAnyProductOnlyDim(totals: ImCbmTotals): boolean {
  return totals.lines.some((l) => l.has_dims && l.dim_scope === 'product_only');
}

export function computeCbmTotals(
  items: ReadonlyArray<ImCartItem>,
  dimsById: ImDimensionsByProductId = {},
): ImCbmTotals {
  let total_cm3 = 0;
  let total_grams = 0;
  let lines_with_dims = 0;
  let lines_with_weight = 0;
  let total_quantity = 0;

  const lines: ImCbmLine[] = items.map((it) => {
    const dims = dimsById[it.id] ?? null;
    const has_dims =
      !!dims &&
      dims.length_cm > 0 &&
      dims.width_cm > 0 &&
      dims.height_cm > 0;
    const unit_cm3 = has_dims
      ? dims!.length_cm * dims!.width_cm * dims!.height_cm
      : 0;
    const line_cm3 = unit_cm3 * it.quantity;

    const unit_grams =
      typeof it.weight_grams === 'number' && it.weight_grams > 0
        ? it.weight_grams
        : 0;
    const line_grams = unit_grams * it.quantity;
    const has_weight = unit_grams > 0;

    total_cm3 += line_cm3;
    total_grams += line_grams;
    total_quantity += it.quantity;
    if (has_dims) lines_with_dims += 1;
    if (has_weight) lines_with_weight += 1;

    return {
      key: it.key,
      id: it.id,
      name: it.name,
      quantity: it.quantity,
      unit_cm3,
      line_cm3,
      unit_grams,
      line_grams,
      has_dims,
      has_weight,
      dim_basis: dims?.basis ?? null,
      dim_scope: dims?.scope ?? null,
      weight_basis: it.weight_basis ?? null,
      weight_scope: it.weight_scope ?? null,
    };
  });

  return {
    total_m3: total_cm3 / 1_000_000,
    total_kg: total_grams / 1000,
    total_lines: items.length,
    lines_with_dims,
    lines_missing_dims: items.length - lines_with_dims,
    lines_with_weight,
    lines_missing_weight: items.length - lines_with_weight,
    total_quantity,
    lines,
  };
}
