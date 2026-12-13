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
];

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
  const lowered = trimmed.toLowerCase();
  for (const phrase of INTERNAL_MISSING_SPEC_PHRASES) {
    if (lowered === phrase) return CUSTOMER_MISSING_SPEC_VALUE;
  }
  return trimmed;
}
