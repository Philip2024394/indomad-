// src/lib/im-cart/shipping-rates.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Weight-based "1-Box" international shipping calculator (owner spec
// 2026-12-15 user add-on).
// ─────────────────────────────────────────────────────────────────────────
//
// Doctrine:
//   - Every item in the buyer's cart ships inside ONE outer box per
//     enquiry — we don't offer multi-parcel splits. Total billable
//     weight = Σ(item.weight_grams × quantity) + packaging buffer
//     (default +300 g), rounded UP to the next 0.5 kg increment.
//   - Per-kg rates are configured PER DESTINATION ZONE. Zones were
//     chosen to match the five markets the brand ships to today: UK,
//     US, EU (Schengen + Ireland), Australia (+ NZ), ASEAN. Everywhere
//     else resolves to `null` — the cart surfaces "Please contact us
//     for shipping" rather than a fabricated rate.
//   - All amounts are returned as minor units (GBP = pence) so the
//     existing price formatter can render them without a special case.
//   - When any cart line is missing `weight_grams`, we return a
//     `missing_weight_lines` tally. The caller surfaces that to the
//     buyer and disables checkout until the HQ team fills in the
//     missing values. We NEVER silently substitute a default — a
//     fabricated weight is an honesty failure under the same doctrine
//     as fabricated stock counts (see drafts-store.ts).

/** Supported destination zones.
 *
 *  Keep the identifiers stable — they're persisted in buyer selections
 *  on the /cart page and may be referenced by future server-side
 *  enquiry payloads. Adding a new zone is additive; removing one is a
 *  breaking change and must come with a migration plan. */
export type ShippingZone = 'UK' | 'US' | 'EU' | 'AU' | 'ASEAN';

export const SHIPPING_ZONE_OPTIONS: ReadonlyArray<{
  zone: ShippingZone;
  label: string;
  /** Rough description shown as a helper under the selector. */
  helper: string;
}> = [
  { zone: 'UK', label: 'United Kingdom', helper: 'England, Scotland, Wales, Northern Ireland' },
  { zone: 'US', label: 'United States', helper: 'Lower 48 + Alaska + Hawaii' },
  { zone: 'EU', label: 'European Union', helper: 'Schengen area + Ireland' },
  { zone: 'AU', label: 'Australia / NZ', helper: 'Australia + New Zealand' },
  { zone: 'ASEAN', label: 'ASEAN', helper: 'Malaysia · Singapore · Thailand · Vietnam · Philippines · others' },
];

/** Per-kg shipping rate table.
 *
 *  Values are expressed in GBP minor units (pence). The cart renders
 *  these using the existing `formatPrice` helper with `currency: 'GBP'`.
 *  Rates are intentionally set from the founder's current courier
 *  quotes and will be reviewed before each launch cycle. Changing a
 *  rate here is a configuration change — no code change required. */
export const SHIPPING_RATE_PER_KG_MINOR: Readonly<Record<ShippingZone, number>> = {
  UK: 1800,     // £18.00 / kg
  US: 2600,     // £26.00 / kg
  EU: 2000,     // £20.00 / kg
  AU: 2800,     // £28.00 / kg
  ASEAN: 1200,  // £12.00 / kg
};

export const SHIPPING_RATE_CURRENCY = 'GBP' as const;

/** Outer-box packaging buffer in grams. The box, void-fill, tape,
 *  waybill and any customs paperwork add weight on top of product
 *  weight — the courier bills by the combined figure. 300 g is the
 *  team's measured average for a medium flat-pack box. */
export const SHIPPING_PACKAGING_BUFFER_GRAMS = 300;

/** Round UP to the next 0.5 kg increment — couriers price per 500 g
 *  tick, not per gram. 0 g → 0 kg, 1 g → 0.5 kg, 501 g → 1.0 kg,
 *  2300 g → 2.5 kg. */
export function roundUpToHalfKg(grams: number): number {
  if (!Number.isFinite(grams) || grams <= 0) return 0;
  const halfKgs = Math.ceil(grams / 500);
  return halfKgs * 0.5;
}

export interface ShippingCalcLine {
  /** Cart line key — passed through so callers can highlight any line
   *  that failed to contribute a weight. */
  key: string;
  weight_grams: number | null;
  quantity: number;
  /** Freight Data Foundation Gate 1 (2026-12-15) — a line only
   *  contributes to billable freight weight when its weight is
   *  (a) a positive integer AND (b) scoped to `packed_shipping` AND
   *  (c) has a non-null basis (supplier_declared / researcher_estimated
   *  / physically_verified). A product-only weight is the bare product
   *  without box, filler, tape or paperwork — it is not safe to charge
   *  freight on. An UNCONFIRMED weight (non-null value but null basis)
   *  is legacy data with no provenance and is likewise refused.
   *  Legacy/missing fields render as `null` and are tallied under
   *  the appropriate disqualifying bucket in `ShippingCalcResult`. */
  weight_basis?: 'supplier_declared' | 'researcher_estimated' | 'physically_verified' | null;
  weight_scope?: 'product_only' | 'packed_shipping' | null;
}

export interface ShippingCalcInput {
  zone: ShippingZone | null;
  lines: ReadonlyArray<ShippingCalcLine>;
  /** Override the default +300g buffer. Caller-supplied; typically
   *  left unset so the module default is used. */
  packaging_buffer_grams?: number;
}

export interface ShippingCalcResult {
  /** Destination zone used; null when the caller hasn't picked one. */
  zone: ShippingZone | null;
  /** Σ(line.weight × qty) — real product weight only, no packaging. */
  product_weight_grams: number;
  /** Packaging buffer actually applied. */
  packaging_buffer_grams: number;
  /** product + buffer, pre-rounding, in grams. */
  billable_weight_grams: number;
  /** Final billable weight after round-up, in kilograms. */
  billable_weight_kg: number;
  /** Number of cart lines that were missing a weight_grams value. */
  missing_weight_lines: number;
  /** Freight Data Foundation Gate 1 (2026-12-15) — lines that carry a
   *  weight but the weight is scoped `product_only` (bare product, not
   *  the shipping parcel). Packed-shipping scope is required to compute
   *  freight; a product-only weight contributes 0 g to billable weight
   *  and blocks the final cost. */
  product_only_weight_lines: number;
  /** Freight Data Foundation Gate 1 (2026-12-15) — lines with a weight
   *  value but no basis provenance (legacy pre-Gate-1 data). UI renders
   *  these as UNCONFIRMED and the calculator refuses to use them. */
  unconfirmed_weight_lines: number;
  /** Final shipping cost in minor units. `null` when the zone is unset
   *  OR when ANY line fails eligibility (missing weight, product_only
   *  scope, or null basis). We refuse to fabricate. */
  shipping_minor: number | null;
  /** Rate used (minor/kg), echoed for transparency. */
  rate_per_kg_minor: number | null;
  currency: typeof SHIPPING_RATE_CURRENCY;
}

/** Compute the "1-Box" shipping cost for a cart. Pure function. */
export function calculateShipping(input: ShippingCalcInput): ShippingCalcResult {
  const buffer =
    typeof input.packaging_buffer_grams === 'number' &&
    Number.isFinite(input.packaging_buffer_grams) &&
    input.packaging_buffer_grams >= 0
      ? Math.floor(input.packaging_buffer_grams)
      : SHIPPING_PACKAGING_BUFFER_GRAMS;

  let productGrams = 0;
  let missing = 0;
  let productOnly = 0;
  let unconfirmed = 0;
  for (const line of input.lines) {
    const w = line.weight_grams;
    const q = Math.max(1, Math.floor(line.quantity));
    if (typeof w !== 'number' || !Number.isFinite(w) || w <= 0) {
      missing += 1;
      continue;
    }
    // Freight Data Foundation Gate 1 (2026-12-15): eligibility is
    // scope + basis, not merely the presence of a weight value.
    // product_only weight = bare product without box/filler/tape.
    // null basis = legacy UNCONFIRMED data with no provenance trail.
    // Either disqualifier blocks billable contribution AND the final
    // total — never silently fall back to a product-only or
    // unconfirmed weight for freight.
    if (line.weight_scope !== 'packed_shipping') {
      productOnly += 1;
      continue;
    }
    if (!line.weight_basis) {
      unconfirmed += 1;
      continue;
    }
    productGrams += Math.floor(w) * q;
  }

  const billableGrams = productGrams + (productGrams > 0 ? buffer : 0);
  const billableKg = roundUpToHalfKg(billableGrams);
  const rate = input.zone ? SHIPPING_RATE_PER_KG_MINOR[input.zone] : null;

  const allEligible = missing === 0 && productOnly === 0 && unconfirmed === 0;
  const shippingMinor =
    rate !== null && allEligible && billableKg > 0
      ? Math.ceil(rate * billableKg)
      : null;

  return {
    zone: input.zone,
    product_weight_grams: productGrams,
    packaging_buffer_grams: productGrams > 0 ? buffer : 0,
    billable_weight_grams: billableGrams,
    billable_weight_kg: billableKg,
    missing_weight_lines: missing,
    product_only_weight_lines: productOnly,
    unconfirmed_weight_lines: unconfirmed,
    shipping_minor: shippingMinor,
    rate_per_kg_minor: rate,
    currency: SHIPPING_RATE_CURRENCY,
  };
}
