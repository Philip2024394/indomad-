// src/lib/im-chat/types.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — GUEST-FIRST CUSTOMER JOURNEY.
// Live two-way chat types for the product-page "Ask Seller a Question"
// flow. These types model the SERVER-PERSISTED record (one JSON file
// on disk in dev; a Supabase row in production). Separate from
// `im-enquiries/types.ts` (which models the WhatsApp-dispatched cart-
// enquiry flow and stays localStorage-only).
//
// Identity model:
//   - A guest conversation is identified by `id` (unguessable UUID) and
//     requires a matching `guest_token` (unguessable, stored client-
//     side in localStorage + an httpOnly cookie) to append messages or
//     read the thread. HQ staff auth comes from the existing hq-dev
//     gate (NODE_ENV !== 'production' OR HQ_DEV_API_ENABLED=true) —
//     consistent with other dev-only HQ routes.
//   - A returning guest who recognises their email + phone sees their
//     prior conversations listed client-side; the SERVER never blindly
//     returns conversations by email alone (that would be an
//     enumeration oracle). The client holds the token for each
//     conversation and asks for each by id.
//   - Guests do NOT create accounts. The optional `buyer_account_id`
//     field is kept null and reserved for the eventual Supabase auth
//     switch; no code path treats it as required.
// ─────────────────────────────────────────────────────────────────────────

/** Message author — HQ staff reply is `hq`, buyer is `buyer`. */
export type ImChatAuthorKind = 'buyer' | 'hq';

/**
 * Conversation lifecycle.
 *
 * - `OPEN` — International Managed Trade: buyer created the thread,
 *   HQ has not yet replied.
 * - `HQ_REPLIED` — HQ has replied at least once.
 * - `CLOSED` — HQ has marked the thread closed.
 * - `WHATSAPP_INITIATED` — Local Direct Trade: HQ record created and
 *   `wa.me/...` link was handed to the buyer. Opening the link does NOT
 *   prove the message was sent. Only HQ may mark these resolved.
 * - `RESOLVED` — HQ has manually marked a WHATSAPP_INITIATED enquiry
 *   as completed off-platform. Transition is explicit; no auto-advance.
 */
export type ImChatStatus =
  | 'OPEN'
  | 'HQ_REPLIED'
  | 'CLOSED'
  | 'WHATSAPP_INITIATED'
  | 'RESOLVED';

/**
 * One row of status-change history. Routing stays frozen on the
 * conversation record; the status audit lives here. Owner directive
 * 2026-12-15: "preserve routing history + record a resolution audit
 * entry" — this field is append-only.
 */
export interface ImChatStatusChange {
  readonly from: ImChatStatus;
  readonly to: ImChatStatus;
  readonly changed_at_iso: string;
  readonly changed_by: string;
  readonly note?: string;
}

/** Classification of a listing for routing purposes. */
export type ImListingKind = 'admin_listed' | 'independent_seller' | 'factory';

/**
 * Frozen routing decision for a conversation. Computed once at submit
 * time from the (buyer prefix) + (listing) + (env flag) tuple and
 * written onto the conversation record. Later listing edits do NOT
 * rewrite historical routing — this is the audit-safe copy.
 */
export type ImChatRouting =
  | {
      readonly kind: 'LOCAL_WA';
      /** E.164 destination the buyer was handed. */
      readonly whatsapp_destination_e164: string;
      /** What kind of listing was being viewed when routing was frozen. */
      readonly listing_kind: ImListingKind;
      /** Enquiry reference included in the WhatsApp message body. */
      readonly enquiry_reference: string;
      /** Whether the buyer consented to share their email/phone with the seller. */
      readonly share_contact_with_seller: boolean;
    }
  | {
      readonly kind: 'INTERNATIONAL_HQ';
      /** Reason the routing went through HQ (useful for diagnostics).
       *  The `cart_enquiry` variant is minted by the checkout flow
       *  (owner-sealed 2026-12-16) — a mixed-supplier shopping cart has
       *  no single HQ-approved WhatsApp destination, so the enquiry is
       *  always HQ-managed. It is NOT a WhatsApp opt-out and MUST NOT
       *  be filtered together with `wa_*` reasons in reporting. */
      readonly reason:
        | 'buyer_not_indonesian'
        | 'seller_not_indonesian'
        | 'seller_country_unverified'
        | 'wa_disabled_on_listing'
        | 'wa_number_missing'
        | 'wa_number_not_hq_approved'
        | 'feature_flag_disabled'
        | 'cart_enquiry';
    };

export interface ImChatMessage {
  readonly id: string;
  readonly author_kind: ImChatAuthorKind;
  readonly author_name: string;
  readonly body: string;
  readonly created_at_iso: string;
}

/**
 * One cart line, captured at checkout handoff. Owner review 2026-12-16:
 * the cart must remain attached to the enquiry as a durable structured
 * record — not just embedded in the first-message text — so HQ can
 * render it as a table, filter by item, and keep the ground truth of
 * what the buyer was looking at when they clicked Proceed.
 *
 * Money is `price_minor` + `currency` only. There is NO server-side
 * subtotal field: subtotals are a per-currency derivation (never a
 * single collapsed total across currencies — same rule the summary
 * text follows).
 */
export interface ImChatCartLineSnapshot {
  readonly id: string;
  readonly name: string;
  readonly supplier_display_name: string | null;
  readonly price_minor: number;
  readonly currency: string;
  readonly quantity: number;
  readonly variants: ReadonlyArray<string>;
  readonly image_url: string | null;
}

/**
 * Attested product snapshot captured at conversation birth. A conversation
 * is attached to exactly ONE product — asking about another product opens
 * a new conversation. HQ sees the snapshot as it looked when the question
 * was asked, even if the live listing changes afterwards.
 *
 * 2026-12-15 Factory Directory completion directive:
 *   `factory_id` captures the directory identity the enquiry came from.
 *   For a product enquiry raised INSIDE a factory gallery, this is the
 *   factory profile the buyer was browsing. For a factory-scope enquiry
 *   ("ask about this factory"), `factory_id` equals the slug set on the
 *   synthetic product (product_id === factory_id). Optional + nullable
 *   so pre-2026-12-15 product-page enquiries (no factory context) keep
 *   working unchanged — existing records that pre-date this field will
 *   simply read `factory_id === undefined` and render without the
 *   factory column in HQ.
 */
export interface ImChatProductContext {
  readonly product_id: string;
  readonly product_name: string;
  readonly product_image_url: string | null;
  readonly product_page_path: string;
  readonly supplier_display_name: string;
  readonly variants: ReadonlyArray<string>;
  readonly factory_id?: string | null;
}

/**
 * Guest contact. Collected ONCE per guest session (reused across
 * conversations the same browser opens). Email + phone together act as
 * the de facto identity key until Supabase auth is wired.
 */
export interface ImChatGuestContact {
  readonly name: string;
  readonly email: string;
  readonly phone_country_iso: string;
  readonly phone_country_prefix: string;
  readonly phone_national: string;
  readonly phone_e164: string;
  /** Required: buyer ticked the privacy consent before first submit. */
  readonly consent_privacy: true;
  readonly consent_at_iso: string;
}

export interface ImChatConversation {
  readonly id: string;
  /**
   * Opaque unguessable token the guest must present to read/append
   * messages. Minted on creation; never leaves the server except in
   * the `POST /api/im-chat/questions` response for the owner. HQ API
   * routes do not return it in listings.
   */
  readonly guest_token: string;
  readonly guest_contact: ImChatGuestContact;
  readonly product: ImChatProductContext;
  /**
   * Structured cart snapshot — populated for cart-scope enquiries
   * (POST /api/im-chat/checkout). Undefined for product-scope
   * enquiries (POST /api/im-chat/questions) whose intent is captured
   * in `product` alone. Owner review 2026-12-16: the cart lines are
   * attached as data, not only as rendered text in the first message,
   * so HQ can read them as a table and the record stays intelligible
   * when the first message is edited or wraps badly.
   */
  readonly cart_snapshot?: ReadonlyArray<ImChatCartLineSnapshot>;
  /**
   * Free-form buyer note captured at checkout. Optional; undefined
   * when the buyer did not fill the "Note to supplier" field. Kept
   * structured (not folded into the first message) so HQ can search
   * on it and the record remains honest when the first message
   * body is reflowed or truncated in UI.
   */
  readonly cart_notes?: string | null;
  readonly messages: ReadonlyArray<ImChatMessage>;
  readonly status: ImChatStatus;
  readonly created_at_iso: string;
  readonly updated_at_iso: string;
  /**
   * Frozen routing decision for this conversation. Computed once when
   * the conversation is created and never rewritten.
   */
  readonly routing: ImChatRouting;
  /**
   * Append-only status transition history. Empty on a newly-minted
   * record; rows are added when HQ changes the status (e.g. resolving
   * a WHATSAPP_INITIATED enquiry).
   */
  readonly status_history?: ReadonlyArray<ImChatStatusChange>;
  /**
   * Null unless the eventual Supabase-auth flip populates it. The
   * guest-first journey never requires an account; this is forward
   * compatibility only.
   */
  readonly buyer_account_id: string | null;
}

/** Shape returned to the guest (never leaks tokens from HQ side). */
export interface ImChatConversationForGuest {
  readonly id: string;
  readonly product: ImChatProductContext;
  readonly cart_snapshot?: ReadonlyArray<ImChatCartLineSnapshot>;
  readonly cart_notes?: string | null;
  readonly guest_contact: ImChatGuestContact;
  readonly messages: ReadonlyArray<ImChatMessage>;
  readonly status: ImChatStatus;
  readonly created_at_iso: string;
  readonly updated_at_iso: string;
  readonly routing: ImChatRouting;
  readonly status_history?: ReadonlyArray<ImChatStatusChange>;
}

/** Shape returned to HQ (list view + detail view; no guest_token). */
export interface ImChatConversationForHQ {
  readonly id: string;
  readonly product: ImChatProductContext;
  readonly cart_snapshot?: ReadonlyArray<ImChatCartLineSnapshot>;
  readonly cart_notes?: string | null;
  readonly guest_contact: ImChatGuestContact;
  readonly messages: ReadonlyArray<ImChatMessage>;
  readonly status: ImChatStatus;
  readonly created_at_iso: string;
  readonly updated_at_iso: string;
  readonly routing: ImChatRouting;
  readonly buyer_account_id: string | null;
  readonly status_history?: ReadonlyArray<ImChatStatusChange>;
}
