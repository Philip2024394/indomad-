/**
 * Shared type + parser for the "continuing from" direction carried on the
 * Request a Quote URL (`?direction=free|paid`).
 *
 * Only the two SEALED commercial directions are accepted here. Direction 3
 * (Factory Directory Findings) is PROPOSED and MUST NOT appear — the
 * services page carries no CTA for it, so a `directory` value in the URL
 * would indicate a broken link or a manual injection. Either way, strip it.
 */
export type QuotationDirection = 'free' | 'paid';

export function parseDirection(raw: string | string[] | undefined): QuotationDirection | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value === 'free' || value === 'paid' ? value : null;
}
