/**
 * Customer-facing specification value formatter.
 *
 * Owner-sealed presentation rule (2026-12-13):
 *
 *   When a specification value is unavailable, unknown, or not yet
 *   verified, customer-facing surfaces MUST display `----` instead of
 *   internal phrases like "Supplier confirmation required".
 *
 * Internal verification tracking is unchanged: the mock catalogue
 * (and any future admin / research tooling) continues to store the
 * descriptive phrase so verification workload remains trackable. Only
 * the render layer rewrites those phrases to `----`.
 *
 * Rules enforced here:
 *   1. Verified information → display the actual value.
 *   2. Missing information → display `----`.
 *   3. Unverified information → never presented as fact.
 *   4. Supplier confirmation → tracked internally; never leaks to customer.
 *   5. No invention — this helper only RECOGNISES missing values;
 *      it never fabricates or infers a replacement.
 *   6. Specs chart carries direct specs only (owner-sealed 2026-12-13):
 *      strip trailing seller-attribution parentheticals
 *      (e.g. " (seller-stated)", " (per seller)"), and treat a value
 *      whose entire content is a seller-attribution token as missing.
 *      Attribution/provenance tracking belongs in internal research
 *      records, not on the customer-facing chart.
 *
 * Displaying `----` does NOT mean the product has passed its quality
 * gate. Critical missing specifications are still handled by the
 * publication gate at a separate layer.
 *
 * Apply via {@link toCustomerSpecValue} wherever a product spec value
 * is rendered on a customer-facing surface — product cards, product
 * detail pages, specification tables, etc.
 */

/** The single customer-facing placeholder for any missing / unverified
 *  specification value. Four en-dash-equivalent characters per owner
 *  direction — NOT a long em-dash, NOT the word "Unknown". */
export const CUSTOMER_MISSING_SPEC_VALUE = '----';

/**
 * Internal phrases that signal an unconfirmed / missing specification.
 * Match is case-insensitive and whitespace-tolerant. Extend this list
 * when new internal signals are introduced — do NOT change the
 * customer placeholder.
 */
const INTERNAL_MISSING_SPEC_PHRASES: ReadonlyArray<string> = [
  'supplier confirmation required',
  'awaiting supplier confirmation',
  'awaiting confirmation',
  'information pending',
  'pending supplier confirmation',
  'pending confirmation',
  'unconfirmed',
  'not verified',
  'not available',
  'unknown',
  'tbc',
  'tbd',
  'n/a',
  // Owner rule 2026-12-13: specs chart never carries seller-attribution
  // wording — direct specs only. A row whose entire value is a
  // seller-attribution token has no direct spec to render → `----`.
  'seller stated',
  'seller-stated',
  'seller said',
  'seller claim',
  'seller claims',
  'as stated by seller',
  'as stated by the seller',
  'stated by seller',
  'stated by the seller',
  'according to seller',
  'according to the seller',
  'per seller',
  'per the seller',
];

/**
 * Trailing seller-attribution parentheticals — e.g. ` (seller-stated)`,
 * ` (seller stated)`, ` (per seller)`, ` (according to the seller)`.
 * Stripped from otherwise-direct spec values so the specs chart reads
 * as a direct specification (owner rule 2026-12-13). Anchored to the
 * end of the value and preceded by at least one whitespace char so a
 * legitimate value containing the word "seller" elsewhere is untouched.
 */
const SELLER_ATTRIBUTION_SUFFIX_RE =
  /\s*\((?:seller[-\s]?(?:stated|said|claim|claims|reported|supplied|provided)|(?:as\s+)?stated\s+by\s+(?:the\s+)?seller|according\s+to\s+(?:the\s+)?seller|per\s+(?:the\s+)?seller)\)\s*$/i;

/**
 * Convert an internal spec value into the customer-facing string.
 *
 * - Empty / whitespace-only / nullish → `----`.
 * - Matches an internal "missing" phrase → `----`.
 * - Otherwise → the trimmed value exactly as supplied.
 *
 * The function is pure, side-effect free, and safe to call during
 * render. It never calls out to a network or reads env.
 */
export function toCustomerSpecValue(value: string | null | undefined): string {
  if (value == null) return CUSTOMER_MISSING_SPEC_VALUE;
  const trimmed = value.trim();
  if (trimmed === '') return CUSTOMER_MISSING_SPEC_VALUE;
  // Strip trailing seller-attribution parentheticals so e.g.
  // "Reinforced polyester (seller-stated)" renders as the direct
  // spec "Reinforced polyester" (owner rule 2026-12-13).
  const stripped = trimmed.replace(SELLER_ATTRIBUTION_SUFFIX_RE, '').trim();
  if (stripped === '') return CUSTOMER_MISSING_SPEC_VALUE;
  const lowered = stripped.toLowerCase();
  for (const phrase of INTERNAL_MISSING_SPEC_PHRASES) {
    if (lowered === phrase) return CUSTOMER_MISSING_SPEC_VALUE;
  }
  return stripped;
}
