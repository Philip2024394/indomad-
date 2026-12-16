// src/lib/im-chat/validation.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY.
// Request-shape validation for the guest chat endpoints. Shared with
// the API route handlers AND the vitest suite so a single source of
// truth describes what a valid payload looks like.
//
// Rules applied:
//   - E.164 validation is intentionally lenient (prefix + 4–14 digits).
//     We do NOT require live phone verification to send a question —
//     owner directive §3 ("don't make phone verification a barrier").
//   - Message bodies are length-capped (1..4000) and stripped of
//     control chars to prevent terminal-colour / zero-width attacks on
//     HQ consoles when audit logs are tailed.
//   - Privacy consent is required: the client must have shown the
//     notice and the buyer must have ticked it before first submit.
// ─────────────────────────────────────────────────────────────────────────

import { z } from 'zod';

/** Tightened string: trim + reject zero-width + reject control chars. */
const safeString = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/[\u0000-\u001F\u007F\u200B-\u200F\u2028-\u202F\uFEFF]/g, ''))
    .pipe(z.string().trim().min(1).max(max));

const optionalSafeString = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/[\u0000-\u001F\u007F\u200B-\u200F\u2028-\u202F\uFEFF]/g, ''))
    .pipe(z.string().trim().max(max));

/** ISO-3166-1 alpha-2 shape, uppercased. */
const isoCountrySchema = z
  .string()
  .trim()
  .transform((s) => s.toUpperCase())
  .pipe(z.string().regex(/^[A-Z]{2}$/, 'ISO country must be 2 letters'));

/** Dial prefix: +1 to +999 digits. */
const dialPrefixSchema = z.string().regex(/^\+[0-9]{1,4}$/, 'Invalid dial prefix');

/** National number: 4..14 digits after stripping non-digits. */
const nationalNumberSchema = z
  .string()
  .transform((s) => s.replace(/\D/g, ''))
  .pipe(z.string().regex(/^[0-9]{4,14}$/, 'Phone must be 4–14 digits'));

/** Full guest contact payload accepted by POST /api/im-chat/questions. */
export const guestContactSchema = z.object({
  name: safeString(120),
  email: z.string().trim().toLowerCase().email().max(200),
  phone_country_iso: isoCountrySchema,
  phone_country_prefix: dialPrefixSchema,
  phone_national: nationalNumberSchema,
  consent_privacy: z.literal(true, {
    errorMap: () => ({ message: 'Privacy consent is required to submit.' }),
  }),
});

/** Product-context payload — attested from the server catalogue, never trusted raw. */
export const productContextSchema = z.object({
  product_id: safeString(128),
  product_name: safeString(240),
  product_image_url: z.string().url().max(2048).nullable(),
  product_page_path: z
    .string()
    .trim()
    .max(2048)
    .refine((p) => p.startsWith('/'), { message: 'Product path must be site-relative.' }),
  supplier_display_name: safeString(240),
  variants: z.array(safeString(120)).max(16).readonly(),
  /**
   * Factory Directory completion directive 2026-12-15 — the directory
   * slug the enquiry came from. Enquiries raised from a factory profile
   * (either about the factory itself or about a product in its gallery)
   * MUST carry this reference so HQ can identify which manufacturer the
   * enquiry concerns. Optional + nullable so product-page enquiries
   * that do not come via the Factory Directory keep validating.
   * Length limit matches product_id (both are slug-shaped).
   */
  factory_id: safeString(128).nullable().optional(),
});

/** POST /api/im-chat/questions body. */
export const createQuestionBodySchema = z.object({
  guest_contact: guestContactSchema,
  product: productContextSchema,
  message: safeString(4000),
  /**
   * Optional second consent (owner authorisation 2026-12-15 — LOCAL
   * DIRECT TRADE). When true AND the routing resolves to LOCAL_WA, the
   * pre-filled WhatsApp message body includes the buyer's email + phone
   * so the seller can reply outside WhatsApp. Defaults to false —
   * contact details stay in the HQ record only unless explicit consent
   * is granted.
   */
  share_contact_with_seller: z.boolean().optional().default(false),
});

/** POST /api/im-chat/conversations/[id]/messages body. */
export const appendMessageBodySchema = z.object({
  message: safeString(4000),
});

/**
 * POST /api/im-chat/checkout body. Owner-sealed 2026-12-16.
 *
 * Starts a NEW conversation whose product_id is a synthetic `checkout_*`
 * slug — the enquiry is cart-scope, not product-scope. The first
 * buyer message body is built SERVER-SIDE from the item list so the
 * client cannot smuggle pre-fabricated numbers into HQ's inbox.
 *
 * Fields:
 *   - guest_contact: same shape the single-product chat uses (reused).
 *   - items:         the cart snapshot. Each line is trusted as the
 *                    buyer's stated intent only — nothing here is
 *                    treated as an attested catalogue fact. The server
 *                    re-formats these into the summary message.
 *   - notes:         optional short buyer note. 2000-char cap.
 */
export const checkoutItemSchema = z.object({
  id: safeString(128),
  name: safeString(240),
  supplier_display_name: optionalSafeString(240).optional(),
  price_minor: z.number().int().nonnegative().max(1_000_000_000),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Currency must be a 3-letter ISO code')
    .max(3),
  quantity: z.number().int().positive().max(9999),
  variants: z.array(safeString(120)).max(16).default([]),
  image_url: z.string().url().max(2048).nullable().optional(),
});

export const checkoutBodySchema = z.object({
  guest_contact: guestContactSchema,
  items: z.array(checkoutItemSchema).min(1).max(100),
  notes: optionalSafeString(2000).optional(),
  /**
   * Client-minted idempotency key (owner review 2026-12-16). When the
   * first POST's response is lost to a disconnect and the client
   * retries with the same key, the server returns the SAME conversation
   * identity pair rather than minting a second conversation. Shape is
   * constrained to printable URL-safe chars so a malicious payload
   * cannot smuggle control bytes through a Map key.
   */
  idempotency_key: z
    .string()
    .trim()
    .min(8)
    .max(128)
    .regex(/^[A-Za-z0-9._\-]+$/, 'Idempotency key must be URL-safe')
    .optional(),
});

/** POST /api/hq-dev/enquiries/[id]/reply body. */
export const hqReplyBodySchema = z.object({
  message: safeString(4000),
  author_name: optionalSafeString(120).optional(),
});

/** Compose E.164 from prefix + national digits (prefix starts with "+"). */
export function composeE164(prefix: string, nationalDigitsOnly: string): string {
  const digits = nationalDigitsOnly.replace(/\D/g, '');
  const prefixDigits = prefix.replace(/\D/g, '');
  return `+${prefixDigits}${digits}`;
}
