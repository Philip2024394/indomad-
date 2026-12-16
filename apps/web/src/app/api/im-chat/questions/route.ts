// src/app/api/im-chat/questions/route.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY +
// LOCAL DIRECT TRADE / INTERNATIONAL MANAGED TRADE.
//
// POST /api/im-chat/questions — Create a new guest conversation with
// the first buyer question attached. Returns an unguessable
// { conversation_id, guest_token } pair the client must retain to read
// or append on the thread later.
//
// Dual routing path (owner-sealed 2026-12-15):
//   - Local Direct Trade (LOCAL_WA): buyer is Indonesian (+62), listing
//     is an Indonesian seller with an HQ-approved WhatsApp number, env
//     flag IM_LOCAL_WHATSAPP_ENABLED is on. The enquiry is persisted
//     FIRST (status WHATSAPP_INITIATED), and ONLY IF persistence
//     succeeds do we hand the buyer a `wa.me/...` deep link in the
//     response. The server does not open WhatsApp; the client does.
//   - International Managed Trade (INTERNATIONAL_HQ): the existing
//     guest-first HQ inbox flow. Status OPEN, two-way messages through
//     this API. Default for everything that doesn't fully satisfy the
//     local-direct conditions — safe fallthrough.
//
// Gating:
//   - In development or when IM_CHAT_SUBMIT_ENABLED === 'true', the
//     endpoint is live and persists to the JSON store on disk.
//   - In production without the flag it returns 503 with a short
//     explanation. Real production enablement requires Supabase RLS,
//     rate limiting, CAPTCHA, server-side email dispatch — none of
//     which are approved yet.
//   - LOCAL_WA routing is additionally gated by IM_LOCAL_WHATSAPP_ENABLED;
//     see resolveRouting() + isLocalWhatsAppRoutingEnabled().
//
// Honesty:
//   - The product snapshot stored on the conversation is RE-DERIVED
//     from the server catalogue via getPublicProductById(). The client
//     may send a product_id but we do NOT trust the client-supplied
//     name/image/path; we rewrite them from attested server data.
//   - Routing is resolved from the SERVER-SIDE listing override, never
//     from the client payload. The client cannot force LOCAL_WA.
//   - Hidden / sold-out / non-publicly-visible products return 404 so
//     a guest can't open a chat about a listing that was retracted.
// ─────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';
import { z } from 'zod';

import { createQuestionBodySchema, composeE164 } from '@/lib/im-chat/validation';
import { createConversation } from '@/lib/im-chat/server-store';
import { getPublicProductById, readOverrides } from '@/lib/im-cart/hq-overrides';
import { getFactoryRoutingProjection } from '@/lib/im-factory/hq-overrides';
import {
  effectivePublicationStatus,
  getFactoryById,
  getPublicFactoryName,
} from '@/lib/im-factory/all-factories';
import { resolveListingRoutingAttributes } from '@/lib/im-chat/listing-routing-attributes';
import type { ImChatProductContext } from '@/lib/im-chat/types';
import {
  buildWaMeUrl,
  buildWhatsAppMessage,
  getAdminDefaultWhatsAppE164,
  isLocalWhatsAppRoutingEnabled,
  resolveRouting,
  type ListingRoutingAttributes,
} from '@/lib/im-chat/routing';
import {
  checkRateLimit,
  getCreateEnquiryLimits,
  getProcessRateLimitStore,
  resolveClientKeyFromHeaders,
} from '@/lib/im-chat/rate-limit';
import { notifyHqOfNewEnquiry } from '@/lib/im-chat/notification-dispatcher';

export const runtime = 'nodejs';

function endpointEnabled(): boolean {
  if (process.env.IM_CHAT_SUBMIT_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

/**
 * Build the attested product context from the server-trusted record.
 *
 * Two shapes are accepted:
 *
 *  1) Product-scope enquiry — `productId` matches a publicly-visible
 *     product. Context is derived from the product catalogue; the
 *     caller's optional `factoryId` is carried through as-is (the
 *     product may have been opened from a factory gallery, or from the
 *     main /find-products list).
 *
 *  2) Factory-scope enquiry — `productId === factoryId` and that id
 *     resolves to a published factory record. The buyer pressed
 *     "Ask about this factory" on `/factories/[id]` without picking a
 *     product. The context is synthesised from the factory record so
 *     the existing ImChatProductContext shape (and all downstream HQ /
 *     persistence code) keeps working unchanged.
 *
 * Returning `null` rejects the request (404 at the call site). Hidden
 * / unpublished factory or product records are treated the same as
 * missing — do not open a chat about a listing that was retracted.
 */
function buildProductContextFromServer(
  productId: string,
  factoryId: string | null | undefined,
): ImChatProductContext | null {
  // Case 1 — product-scope.
  const product = getPublicProductById(productId);
  if (product) {
    return {
      product_id: product.id,
      product_name: product.name,
      product_image_url: product.image_urls[0] ?? null,
      product_page_path: `/find-products/${encodeURIComponent(product.id)}`,
      supplier_display_name: product.supplier.display_name,
      variants: [],
      factory_id: factoryId ?? null,
    };
  }

  // Case 2 — factory-scope. Only accept when the client explicitly
  // declared a factory enquiry (factory_id set AND equals product_id).
  if (factoryId && factoryId === productId) {
    const factory = getFactoryById(factoryId);
    if (factory && effectivePublicationStatus(factory) === 'published') {
      // Owner-sealed 2026-12-16 — public pseudonym only. The chat
      // context is round-tripped back to the client in the API response,
      // so the real `factory.name` and `factory.supplier.display_name`
      // must NEVER appear here. Internal routing (HQ inbox, admin logs)
      // can still resolve the real identity server-side from factory.id.
      const pseudonym = getPublicFactoryName(factory);
      return {
        product_id: factory.id,
        product_name: pseudonym,
        product_image_url: factory.image_urls[0] ?? null,
        product_page_path: `/factories/${encodeURIComponent(factory.id)}`,
        supplier_display_name: pseudonym,
        variants: [],
        factory_id: factory.id,
      };
    }
  }

  return null;
}

/**
 * Pull routing attributes off the HQ override for this product. Admin-
 * listed is the default classification (IndoniseaMade is the platform
 * operator); an explicit override may reclassify. For admin-listed, the
 * seller country defaults to 'ID'. Independent sellers and factories
 * must have both country and WhatsApp number set + approved explicitly
 * by HQ before they are routable to Local Direct Trade.
 *
 * Factory inheritance: when a product override sets listing_kind === 'factory'
 * and associated_factory_id, the per-factory projection
 * (`src/lib/im-factory/hq-overrides.ts`) is consulted for any field the
 * product override leaves unset.
 */
function readListingRoutingAttributes(productId: string): ListingRoutingAttributes {
  const overrides = readOverrides();
  return resolveListingRoutingAttributes({
    product_override: overrides[productId],
    factory_projection_for: getFactoryRoutingProjection,
  });
}

export async function POST(req: Request) {
  if (!endpointEnabled()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Chat submission is not enabled in this environment. Please email the IndoniseaMade team directly.',
      },
      { status: 503 },
    );
  }

  // Rate limit before doing anything expensive. Key by client IP
  // (x-forwarded-for first hop, or x-real-ip, or 'unknown' fallback —
  // see resolveClientKeyFromHeaders for the rationale). The limits are
  // env-configurable; defaults are 5 enquiries per IP per 10 minutes.
  const rl = getCreateEnquiryLimits();
  const rlKey = `create:${resolveClientKeyFromHeaders(req.headers)}`;
  const rlDecision = checkRateLimit({
    store: getProcessRateLimitStore(),
    key: rlKey,
    max_requests: rl.max_requests,
    window_seconds: rl.window_seconds,
  });
  if (!rlDecision.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Too many enquiries from this network recently. Please try again shortly.',
        retry_after_seconds: rlDecision.retry_after_seconds,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(rlDecision.retry_after_seconds) },
      },
    );
  }

  let bodyUnknown: unknown;
  try {
    bodyUnknown = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 });
  }

  // Validate shape.
  let parsed: z.infer<typeof createQuestionBodySchema>;
  try {
    parsed = createQuestionBodySchema.parse(bodyUnknown);
  } catch (err) {
    const message =
      err instanceof z.ZodError ? err.issues.map((i) => i.message).join('; ') : 'Invalid payload';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }

  // Re-derive product context from the server catalogue; refuse if the
  // listing is not publicly visible. The caller's `factory_id` is a
  // directory-context hint — the server still looks up the factory
  // independently and only attests the link when the factory is
  // published. For factory-scope enquiries, `product_id` is expected
  // to equal `factory_id` (the factory's slug); see
  // buildProductContextFromServer.
  const trustedProduct = buildProductContextFromServer(
    parsed.product.product_id,
    parsed.product.factory_id ?? null,
  );
  if (!trustedProduct) {
    return NextResponse.json(
      { ok: false, error: 'Product is not available for enquiry.' },
      { status: 404 },
    );
  }
  // Carry buyer-selected variants through from the client payload; the
  // list is capped/trimmed by zod. Variants describe the buyer's
  // intent, not an attested server fact, so forwarding is honest.
  const productWithVariants: ImChatProductContext = {
    ...trustedProduct,
    variants: parsed.product.variants,
  };

  const now = new Date().toISOString();
  const e164 = composeE164(parsed.guest_contact.phone_country_prefix, parsed.guest_contact.phone_national);

  // Resolve routing — SERVER-SIDE, from override + env. The client
  // cannot force LOCAL_WA; the enquiry_reference uses the conversation
  // id once we have it, so we pre-mint it conceptually via a reference-
  // placeholder (we then freeze the final enquiry_reference after the
  // conversation id is minted).
  const listingAttrs = readListingRoutingAttributes(parsed.product.product_id);
  // Preliminary resolution to decide the status at create-time. The
  // enquiry_reference is slotted after we know the conversation id.
  const preliminaryRouting = resolveRouting({
    buyer_phone_country_prefix: parsed.guest_contact.phone_country_prefix,
    listing: listingAttrs,
    enquiry_reference: 'PENDING',
    share_contact_with_seller: parsed.share_contact_with_seller,
    feature_flag_enabled: isLocalWhatsAppRoutingEnabled(),
    admin_default_whatsapp_e164: getAdminDefaultWhatsAppE164(),
  });

  let created;
  try {
    created = createConversation({
      guest_contact: {
        name: parsed.guest_contact.name,
        email: parsed.guest_contact.email,
        phone_country_iso: parsed.guest_contact.phone_country_iso,
        phone_country_prefix: parsed.guest_contact.phone_country_prefix,
        phone_national: parsed.guest_contact.phone_national,
        phone_e164: e164,
        consent_privacy: true,
        consent_at_iso: now,
      },
      product: productWithVariants,
      first_message_body: parsed.message,
      routing:
        preliminaryRouting.kind === 'LOCAL_WA'
          ? { ...preliminaryRouting, enquiry_reference: 'PENDING' }
          : preliminaryRouting,
    });
  } catch (err) {
    // Persistence failure — critical for LOCAL_WA. Do NOT return a
    // wa.me link; tell the client to retry. This is the owner-sealed
    // "if persistence fails, do not open WhatsApp" invariant.
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? `Failed to record your enquiry. Please try again. (${err.message})`
            : 'Failed to record your enquiry. Please try again.',
      },
      { status: 500 },
    );
  }

  // Fire-and-forget HQ email notification for International Managed
  // Trade enquiries. LOCAL_WA is a WhatsApp hand-off — HQ notification
  // not applicable. The dispatcher today is console-only in dev and a
  // null (honest refusal) in prod; see
  // src/lib/im-chat/notification-dispatcher.ts for the honest
  // rationale. We deliberately DO NOT await this in a way that blocks
  // the HTTP response — a buyer must never see a 500 because HQ's
  // mail provider is slow.
  if (preliminaryRouting.kind === 'INTERNATIONAL_HQ') {
    void notifyHqOfNewEnquiry(created.conversation);
  }

  // Now that we have the real conversation id, build the wa.me URL for
  // the client (if LOCAL_WA). The stored routing record keeps
  // enquiry_reference = 'PENDING' — we deliberately do NOT rewrite the
  // conversation row (owner-sealed "freeze the routing decision").
  // Instead, the enquiry_reference the BUYER sees in the WA message
  // body is the conversation id itself, which is already on the row.
  let wa_me_url: string | null = null;
  if (preliminaryRouting.kind === 'LOCAL_WA') {
    const waBody = buildWhatsAppMessage({
      customer_name: parsed.guest_contact.name,
      product_name: trustedProduct.product_name,
      product_reference: trustedProduct.product_id,
      product_page_url: trustedProduct.product_page_path,
      question: parsed.message,
      enquiry_reference: created.id,
      include_buyer_contact: parsed.share_contact_with_seller,
      buyer_email: parsed.guest_contact.email,
      buyer_phone_e164: e164,
    });
    wa_me_url = buildWaMeUrl(preliminaryRouting.whatsapp_destination_e164, waBody);
  }

  return NextResponse.json({
    ok: true,
    conversation_id: created.id,
    guest_token: created.guest_token,
    conversation: created.conversation,
    routing: preliminaryRouting,
    wa_me_url,
  });
}
