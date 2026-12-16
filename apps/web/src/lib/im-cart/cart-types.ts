// src/lib/im-cart/cart-types.ts
//
// Cart type layer for IndoniseaMade — ported from the x-rated
// NEX cart (nexapp/src/lib/nex-native/cart-types.ts) on 2026-12-12.
//
// Storage key renamed `im_cart_v1` so it never collides with a NEX
// localStorage key on the same browser. All downstream semantics are
// preserved so a future merge or shared-domain switch can diff cleanly.

export const IM_CART_STORAGE_KEY = 'im_cart_v1';

/** Structured delivery address stored under its own localStorage key
 *  so buyers only type it once across multiple enquiry sends. */
export const IM_DELIVERY_ADDRESS_STORAGE_KEY = 'im_delivery_address_v1';

export interface ImDeliveryAddress {
  recipient_name: string;
  phone: string;
  street: string;
  street_2: string;
  city: string;
  region: string;
  postal_code: string;
  country: string;
  notes: string;
}

export const IM_DELIVERY_ADDRESS_EMPTY: ImDeliveryAddress = {
  recipient_name: '',
  phone: '',
  street: '',
  street_2: '',
  city: '',
  region: '',
  postal_code: '',
  country: '',
  notes: '',
};

export function isDeliveryAddressComplete(a: ImDeliveryAddress): boolean {
  return !!(
    a.recipient_name.trim() &&
    a.phone.trim() &&
    a.street.trim() &&
    a.city.trim()
  );
}

export interface ImCartItem {
  /** Stable per-item key for React lists. */
  key: string;
  kind: 'product';
  /** Product id (slug or UUID). */
  id: string;
  /** Supplier / shop identifiers — frozen at add-time. */
  supplier_id: string;
  supplier_slug: string;
  supplier_display_name: string;
  name: string;
  /** Price in minor units (pence for GBP, rupiah has no minor unit so
   *  this stores the whole-rupiah value cast as minor-unit). */
  price_minor: number;
  /** ISO-4217 code (GBP · IDR · USD · EUR …). */
  currency: string;
  image_url: string | null;
  quantity: number;
  /** Human-readable variant labels — empty array when no variants. */
  variants: string[];
  /** Short description frozen at add-time so the enquiry page can show
   *  a one-line blurb without a server round-trip. */
  description?: string | null;
  /** Original supplier product URL (e.g. the source Shopee listing)
   *  frozen at add-time. Optional so existing stored carts and mock
   *  entries without a URL remain valid — the WhatsApp message omits
   *  the "Supplier product URL" line when this is missing rather than
   *  rendering an empty one. Populated by the next-phase product
   *  upload. Never fabricated. */
  supplier_url?: string | null;
  /** Owner spec 2026-12-15 user add-on — weight-based 1-Box shipping.
   *  Positive integer (grams). Frozen at add-time. Optional so existing
   *  stored carts remain valid; lines without a weight contribute 0g to
   *  the shipping calculator, and the UI surfaces a notice when any
   *  line is missing a weight so the buyer is never quietly undercharged. */
  weight_grams?: number | null;
  /** Freight Data Foundation Gate 1 (2026-12-15, owner-sealed) —
   *  measurement provenance frozen at add-time so the cart can honestly
   *  surface declared / estimated / verified status to the buyer, and
   *  so the shipping calculator can refuse to use product-only
   *  measurements for freight. Legacy lines with weight_grams but null
   *  basis/scope render as UNCONFIRMED (derived UI state, never stored
   *  as an enum). See hq-overrides.ts for the authoritative vocabulary. */
  weight_basis?: 'supplier_declared' | 'researcher_estimated' | 'physically_verified' | null;
  weight_scope?: 'product_only' | 'packed_shipping' | null;
  dim_basis?: 'supplier_declared' | 'researcher_estimated' | 'physically_verified' | null;
  dim_scope?: 'product_only' | 'packed_shipping' | null;
  added_at: number;
}

/** Payload submitted when the buyer sends the cart as a sourcing
 *  enquiry — no checkout, no payment capture, no stock reservation. */
export interface ImCartEnquiryPayload {
  supplier_id: string;
  supplier_slug: string | null;
  supplier_display_name: string;
  currency: string;
  buyer_notes: string | null;
  delivery_address: ImDeliveryAddress | null;
  items: Array<{
    id: string;
    name: string;
    price_minor: number;
    currency: string;
    quantity: number;
    variants: string[];
    image_url: string | null;
  }>;
}
