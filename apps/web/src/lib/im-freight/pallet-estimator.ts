// src/lib/im-freight/pallet-estimator.ts
//
// Rough pallet count by stacked-volume division. This is explicitly
// NOT a 3D bin-packer — it answers the shopper-facing question
// "roughly how many pallets does this look like?" and labels the
// result as an estimate.
//
// Model: standard export pallet 1200 × 1000 mm floor area, 1800 mm
// maximum safe stack height (common Indonesian export heuristic;
// 40HC door clearance is 2585 mm but goods aren't typically stacked
// to the ceiling). Usable volume per pallet ≈ 2.16 m³ gross. We
// apply an 85% packing-efficiency haircut (air gaps between irregular
// cartons) so the estimate doesn't overclaim density, yielding
// ~1.836 m³ effective per pallet.
//
// Hard boundary: if coverage is insufficient (lines_missing_dims > 0),
// callers should NOT show a pallet count as a promise — the viz uses
// coverage state to downgrade confident copy to "estimate".

export const PALLET_LENGTH_MM = 1200;
export const PALLET_WIDTH_MM = 1000;
export const PALLET_MAX_HEIGHT_MM = 1800;
export const PALLET_PACKING_EFFICIENCY = 0.85;

/** Gross stacked volume of one pallet (m³) before efficiency haircut. */
export function palletGrossM3(): number {
  return (
    (PALLET_LENGTH_MM * PALLET_WIDTH_MM * PALLET_MAX_HEIGHT_MM) /
    1_000_000_000
  );
}

/** Effective usable volume (m³) after air-gap haircut. */
export function palletUsableM3(): number {
  return palletGrossM3() * PALLET_PACKING_EFFICIENCY;
}

export interface ImPalletEstimate {
  /** Rough number of pallets (rounded up). 0 when total_m3 is 0. */
  readonly pallets: number;
  /** Residual m³ that would sit on the last pallet (0 ≤ r < usable). */
  readonly remainder_m3: number;
  /** Fraction of the last pallet's usable volume occupied by the
   *  residual (0..1). Useful for the last-pallet viz. */
  readonly last_pallet_fill: number;
  readonly pallet_usable_m3: number;
}

export function estimatePallets(total_m3: number): ImPalletEstimate {
  const usable = palletUsableM3();
  if (!(total_m3 > 0)) {
    return {
      pallets: 0,
      remainder_m3: 0,
      last_pallet_fill: 0,
      pallet_usable_m3: usable,
    };
  }
  const exact = total_m3 / usable;
  const pallets = Math.ceil(exact);
  const remainder_m3 = total_m3 - (pallets - 1) * usable;
  const last_pallet_fill = Math.min(1, Math.max(0, remainder_m3 / usable));
  return {
    pallets,
    remainder_m3,
    last_pallet_fill,
    pallet_usable_m3: usable,
  };
}
