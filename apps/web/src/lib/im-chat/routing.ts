// src/lib/im-chat/routing.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL
// MANAGED TRADE.
//
// Pure functions. No I/O, no env access except via the small helper at
// the bottom. All inputs are explicit so the behaviour can be tested
// deterministically.
//
// The routing decision is: Local Direct Trade (WhatsApp deep link) is
// permitted only when ALL FIVE conditions hold:
//   1. Buyer selected country prefix === '+62'.
//   2. Listing `seller_country_iso === 'ID'` (never inferred from the
//      buyer's phone number).
//   3. Listing `whatsapp_enabled === true`.
//   4. Listing has an HQ-approved WhatsApp destination (number present
//      AND `whatsapp_approved_at_iso` present) — OR the listing is
//      `admin_listed` without an explicit number, in which case the
//      platform default (IM_HQ_DEFAULT_WHATSAPP, fallback
//      `+6281392000050`) is used; the owner-approved platform number
//      is treated as approved-by-definition.
//   5. Env flag `IM_LOCAL_WHATSAPP_ENABLED` is on (defaults to on in
//      development, off in production).
//
// Otherwise the enquiry routes through the existing International
// Managed Trade flow (HQ inbox). This fallthrough is the safe default
// for every untrusted / unverified listing.
// ─────────────────────────────────────────────────────────────────────────

import type { ImChatRouting, ImListingKind } from './types';

/**
 * Listing attributes the resolver needs. These mirror the four routing
 * fields on `ImProductOverride` but are decoupled from that type so the
 * resolver stays I/O-free and testable.
 */
export interface ListingRoutingAttributes {
  readonly listing_kind: ImListingKind;
  readonly seller_country_iso: string | null;
  readonly whatsapp_number_e164: string | null;
  readonly whatsapp_approved_at_iso: string | null;
  readonly whatsapp_enabled: boolean;
}

export interface ResolveRoutingInput {
  readonly buyer_phone_country_prefix: string;
  readonly listing: ListingRoutingAttributes;
  /** Shared across both routing kinds — included in the WA message body. */
  readonly enquiry_reference: string;
  /** Buyer's optional consent to include their email + phone in the WA message. */
  readonly share_contact_with_seller: boolean;
  /** Env flag state — passed in rather than read inline so the resolver is pure. */
  readonly feature_flag_enabled: boolean;
  /** Platform-default WA destination used when admin-listed listings have no explicit number. */
  readonly admin_default_whatsapp_e164: string;
}

/**
 * Decide the routing for a single enquiry.
 */
export function resolveRouting(input: ResolveRoutingInput): ImChatRouting {
  const {
    buyer_phone_country_prefix,
    listing,
    enquiry_reference,
    share_contact_with_seller,
    feature_flag_enabled,
    admin_default_whatsapp_e164,
  } = input;

  if (!feature_flag_enabled) {
    return { kind: 'INTERNATIONAL_HQ', reason: 'feature_flag_disabled' };
  }
  if (buyer_phone_country_prefix !== '+62') {
    return { kind: 'INTERNATIONAL_HQ', reason: 'buyer_not_indonesian' };
  }
  if (listing.seller_country_iso === null || listing.seller_country_iso === undefined) {
    return { kind: 'INTERNATIONAL_HQ', reason: 'seller_country_unverified' };
  }
  if (listing.seller_country_iso !== 'ID') {
    return { kind: 'INTERNATIONAL_HQ', reason: 'seller_not_indonesian' };
  }
  if (!listing.whatsapp_enabled) {
    return { kind: 'INTERNATIONAL_HQ', reason: 'wa_disabled_on_listing' };
  }

  // Resolve the destination + approval. For admin_listed, fall back to
  // the platform default WA number (approved-by-definition because HQ
  // sets the env). Independent sellers and factories MUST have an
  // explicit approved number.
  let destination: string | null = listing.whatsapp_number_e164;
  let approved = listing.whatsapp_approved_at_iso !== null && listing.whatsapp_approved_at_iso !== undefined;

  if (listing.listing_kind === 'admin_listed') {
    if (destination === null || destination === undefined || destination === '') {
      destination = admin_default_whatsapp_e164;
      approved = true;
    }
  }

  if (destination === null || destination === undefined || destination === '') {
    return { kind: 'INTERNATIONAL_HQ', reason: 'wa_number_missing' };
  }
  if (!approved) {
    return { kind: 'INTERNATIONAL_HQ', reason: 'wa_number_not_hq_approved' };
  }

  return {
    kind: 'LOCAL_WA',
    whatsapp_destination_e164: destination,
    listing_kind: listing.listing_kind,
    enquiry_reference,
    share_contact_with_seller,
  };
}

// ─────────────────────────────────────────────────────────────────────────
// WhatsApp message body
// ─────────────────────────────────────────────────────────────────────────

export interface BuildWhatsAppMessageInput {
  readonly customer_name: string;
  readonly product_name: string;
  readonly product_reference: string;
  readonly product_page_url: string;
  readonly question: string;
  readonly enquiry_reference: string;
  /** When true, append email + phone lines. Defaults to false upstream. */
  readonly include_buyer_contact: boolean;
  readonly buyer_email?: string;
  readonly buyer_phone_e164?: string;
}

/**
 * Build the pre-filled WhatsApp message body. The buyer still has to
 * press Send inside WhatsApp — this is just the text that lands in the
 * compose box.
 *
 * Privacy default: buyer email + phone are omitted. They are only
 * appended when `include_buyer_contact === true` (driven by the
 * buyer's explicit second consent).
 */
export function buildWhatsAppMessage(input: BuildWhatsAppMessageInput): string {
  const lines: string[] = [
    'Hello, I would like to enquire about this product.',
    '',
    `Customer: ${input.customer_name}`,
    `Product: ${input.product_name}`,
    `Reference: ${input.product_reference}`,
    `IndoniseaMade enquiry ref: ${input.enquiry_reference}`,
    '',
    `Question: ${input.question}`,
    '',
    `Product link: ${input.product_page_url}`,
  ];
  if (input.include_buyer_contact) {
    lines.push('');
    if (input.buyer_email) lines.push(`Contact email: ${input.buyer_email}`);
    if (input.buyer_phone_e164) lines.push(`Contact phone: ${input.buyer_phone_e164}`);
  }
  return lines.join('\n');
}

/**
 * Build a `wa.me` deep link for a given E.164 destination + message
 * body. Strips the leading '+' from the number (wa.me expects digits
 * only) and URL-encodes the message.
 */
export function buildWaMeUrl(destinationE164: string, message: string): string {
  const digits = destinationE164.replace(/^\+/, '').replace(/[^0-9]/g, '');
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${digits}?text=${encoded}`;
}

// ─────────────────────────────────────────────────────────────────────────
// Env accessors
// ─────────────────────────────────────────────────────────────────────────

/**
 * Admin-default WhatsApp destination. Owner-authorised platform number
 * `+6281392000050`, overridable via the `IM_HQ_DEFAULT_WHATSAPP` env
 * var. Not hardcoded into UI components.
 */
export function getAdminDefaultWhatsAppE164(): string {
  const fromEnv = process.env.IM_HQ_DEFAULT_WHATSAPP;
  if (fromEnv && /^\+[0-9]{6,15}$/.test(fromEnv)) return fromEnv;
  return '+6281392000050';
}

/**
 * Local Direct Trade feature flag. Enabled in development by default
 * (so local testing works without env twiddling). Must be explicitly
 * enabled in staging / production via `IM_LOCAL_WHATSAPP_ENABLED=true`.
 */
export function isLocalWhatsAppRoutingEnabled(): boolean {
  if (process.env.IM_LOCAL_WHATSAPP_ENABLED === 'true') return true;
  if (process.env.IM_LOCAL_WHATSAPP_ENABLED === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}
