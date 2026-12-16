// src/app/api/im-chat/checkout/route.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-16 — CHECKOUT-TO-CHAT HANDOFF.
//
// POST /api/im-chat/checkout — Opens a new conversation seeded with a
// cart snapshot as the first buyer message. Returns an unguessable
// { conversation_id, guest_token } pair the browser must retain to read
// or append on the thread later.
//
// Why this is separate from /api/im-chat/questions:
//   - /questions is PRODUCT-scope — the first message asks about ONE
//     publicly-visible product. Server re-derives the product context
//     from the catalogue so nothing can be fabricated.
//   - /checkout is CART-scope — the enquiry spans many products across
//     possibly many suppliers. No single product_id is attested; the
//     product context is synthesised. We rely on:
//       (a) rate-limiting (shared with /questions via the same store);
//       (b) the schema that caps array length + body size;
//       (c) the server building the first-message body itself from the
//           validated payload rather than trusting a client-prepared
//           blob.
//
// Routing:
//   - Always INTERNATIONAL_HQ. A cart may mix suppliers; LOCAL_WA was
//     designed around a single listing's HQ-approved WhatsApp number and
//     cannot address a mixed-supplier bundle honestly.
//
// Gating:
//   - Dev + IM_CHAT_SUBMIT_ENABLED === 'true'. 503 otherwise.
// ─────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';
import { z } from 'zod';

import { checkoutBodySchema } from '@/lib/im-chat/validation';
import { composeE164 } from '@/lib/im-chat/validation';
import { createConversation, getConversationForGuest } from '@/lib/im-chat/server-store';
import type {
  ImChatCartLineSnapshot,
  ImChatProductContext,
  ImChatRouting,
} from '@/lib/im-chat/types';
import { buildCheckoutSummary } from '@/lib/im-cart/build-checkout-summary';
import {
  checkRateLimit,
  getCreateEnquiryLimits,
  getProcessRateLimitStore,
  resolveClientKeyFromHeaders,
} from '@/lib/im-chat/rate-limit';
import { notifyHqOfNewEnquiry } from '@/lib/im-chat/notification-dispatcher';
import { buildCheckoutSessionSetCookie } from '@/lib/im-chat/checkout-session-cookie';
import {
  lookupCheckoutIdempotency,
  recordCheckoutIdempotency,
} from '@/lib/im-chat/checkout-idempotency';
import crypto from 'node:crypto';

export const runtime = 'nodejs';

function endpointEnabled(): boolean {
  if (process.env.IM_CHAT_SUBMIT_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

/**
 * Build the synthetic product context for a cart enquiry. `product_id`
 * is a fresh unguessable `checkout_*` slug so the record keys cleanly
 * in the HQ inbox alongside product-scope conversations. The HQ
 * conversation page treats it as any other conversation — no special
 * UI branch is required for v1.
 */
function buildCheckoutProductContext(
  items: ReadonlyArray<{ supplier_display_name?: string | null; image_url?: string | null }>,
): ImChatProductContext {
  const checkoutId = `checkout_${crypto.randomBytes(12).toString('base64url')}`;
  const uniqueSuppliers = new Set(
    items
      .map((i) => (i.supplier_display_name ?? '').trim())
      .filter((s) => s.length > 0),
  );
  const supplierSummary =
    uniqueSuppliers.size === 0
      ? 'Supplier pending'
      : uniqueSuppliers.size === 1
        ? Array.from(uniqueSuppliers)[0]!
        : `Multiple suppliers (${uniqueSuppliers.size})`;
  const firstImage = items.find((i) => (i.image_url ?? '').trim().length > 0)?.image_url ?? null;
  return {
    product_id: checkoutId,
    product_name: `Shopping cart checkout (${items.length} ${
      items.length === 1 ? 'item' : 'items'
    })`,
    product_image_url: firstImage,
    product_page_path: '/checkout',
    supplier_display_name: supplierSummary,
    variants: [],
    factory_id: null,
  };
}

export async function POST(req: Request) {
  if (!endpointEnabled()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Checkout chat is not enabled in this environment. Please email the IndoniseaMade team directly.',
      },
      { status: 503 },
    );
  }

  // Rate-limit on the same per-IP window the single-product endpoint
  // uses. A buyer who already submitted 5 enquiries in the window can't
  // bypass that limit by routing through /checkout instead.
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

  let parsed: z.infer<typeof checkoutBodySchema>;
  try {
    parsed = checkoutBodySchema.parse(bodyUnknown);
  } catch (err) {
    const message =
      err instanceof z.ZodError
        ? err.issues.map((i) => i.message).join('; ')
        : 'Invalid payload';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }

  // Idempotency replay (owner review 2026-12-16). If the client is
  // retrying with a key we've already accepted, return the SAME
  // identity pair rather than minting a second conversation. The
  // conversation projection is re-read live so the response always
  // reflects the current thread state (messages appended since the
  // first accept are included). Set-Cookie is re-emitted so a client
  // that lost the cookie — or never received it because the first
  // response was dropped — gets it on the retry.
  if (parsed.idempotency_key) {
    const prior = lookupCheckoutIdempotency(parsed.idempotency_key);
    if (prior) {
      const refreshed = getConversationForGuest(prior.conversation_id, prior.guest_token);
      if (refreshed) {
        const headers = new Headers();
        headers.append(
          'Set-Cookie',
          buildCheckoutSessionSetCookie({
            conversation_id: prior.conversation_id,
            guest_token: prior.guest_token,
          }),
        );
        return NextResponse.json(
          {
            ok: true,
            conversation_id: prior.conversation_id,
            guest_token: prior.guest_token,
            conversation: refreshed,
            idempotent_replay: true,
          },
          { headers },
        );
      }
      // Entry found but conversation gone — fall through and mint a
      // fresh one. Shouldn't happen in production but is safe.
    }
  }

  const now = new Date().toISOString();
  const e164 = composeE164(
    parsed.guest_contact.phone_country_prefix,
    parsed.guest_contact.phone_national,
  );

  // Build the first-message body from the validated items. The item
  // records here are stuffed into the ImCartItem shape the pure
  // summariser expects; only the fields it reads are populated. The
  // pure-function guarantee means snapshot-tests pin the exact text.
  const firstMessageBody = buildCheckoutSummary({
    items: parsed.items.map((it) => ({
      key: `${it.id}-${Math.random()}`,
      kind: 'product' as const,
      id: it.id,
      supplier_id: '',
      supplier_slug: '',
      supplier_display_name: it.supplier_display_name ?? '',
      name: it.name,
      price_minor: it.price_minor,
      currency: it.currency,
      image_url: it.image_url ?? null,
      quantity: it.quantity,
      variants: it.variants,
      added_at: 0,
    })),
    buyer: {
      name: parsed.guest_contact.name,
      email: parsed.guest_contact.email,
      phone_e164: e164,
    },
    notes: parsed.notes ?? null,
  });

  // Routing: cart enquiries always go through HQ. LOCAL_WA was designed
  // around a single listing's HQ-approved WhatsApp number; it cannot
  // address a mixed-supplier bundle honestly. Owner review 2026-12-16:
  // we use a dedicated `cart_enquiry` reason rather than reusing a
  // `wa_*` code so reporting + filtering don't conflate a mixed-cart
  // routing with a WhatsApp opt-out.
  const routing: ImChatRouting = {
    kind: 'INTERNATIONAL_HQ',
    reason: 'cart_enquiry',
  };

  const product = buildCheckoutProductContext(parsed.items);

  // Durable structured cart snapshot (owner review 2026-12-16). Kept as
  // a top-level field on the conversation record so HQ can read the
  // cart as a table rather than parsing it back out of the first
  // message body. Field-set is deliberately minimal — only what HQ
  // needs to render a line (id/name/supplier/money/qty/variants/image).
  const cartSnapshot: ReadonlyArray<ImChatCartLineSnapshot> = parsed.items.map((it) => ({
    id: it.id,
    name: it.name,
    supplier_display_name: it.supplier_display_name ?? null,
    price_minor: it.price_minor,
    currency: it.currency,
    quantity: it.quantity,
    variants: it.variants,
    image_url: it.image_url ?? null,
  }));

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
      product,
      first_message_body: firstMessageBody,
      routing,
      cart_snapshot: cartSnapshot,
      cart_notes: parsed.notes ?? null,
    });
  } catch (err) {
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

  // Record the idempotency entry BEFORE returning so a client retry
  // mid-flight sees the first result. The entry is keyed on the
  // client's idempotency_key — absent that, we don't record (and a
  // retry simply creates a second conversation, same as prior
  // behaviour).
  if (parsed.idempotency_key) {
    recordCheckoutIdempotency(parsed.idempotency_key, created.id, created.guest_token);
  }

  // Fire-and-forget HQ email notification (console-only in dev;
  // disabled in prod by design — see notification-dispatcher.ts).
  void notifyHqOfNewEnquiry(created.conversation);

  // Install the HttpOnly session cookie so a page refresh (or the
  // client's useSyncExternalStore losing React state on navigation)
  // can recover the conversation without storing a bearer token in
  // localStorage. The guest_token is still returned in the JSON body
  // for the SAME response — the current client reads it from the
  // body to initialise its first poll; future clients can drop the
  // body field once we're confident every active deployment reads
  // the cookie via /active.
  const headers = new Headers();
  headers.append(
    'Set-Cookie',
    buildCheckoutSessionSetCookie({
      conversation_id: created.id,
      guest_token: created.guest_token,
    }),
  );

  return NextResponse.json(
    {
      ok: true,
      conversation_id: created.id,
      guest_token: created.guest_token,
      conversation: created.conversation,
    },
    { headers },
  );
}
