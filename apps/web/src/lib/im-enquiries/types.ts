/**
 * Enquiry records — demo scaffold only.
 *
 * ⚠️ localStorage-only. Models the shape of the Supabase
 * `buyer_listing_enquiry` + `enquiry_message` rows so the UX journey
 * can be exercised end-to-end on localhost before the real pipeline
 * is wired.
 *
 * Rules applied:
 * - Enquiry is created by the buyer on checkout. Status starts at
 *   SUBMITTED (no auto-accept; seller must action it).
 * - The seller sees it in /account/seller/enquiries.
 * - The buyer sees it in /account/buyer/enquiries.
 * - Both can add reply messages (demo-mode only; real system needs a
 *   seller inbox + email dispatch + rate limiting).
 *
 * `listing_id` may reference a mock product id, a seller-draft id,
 * or be null for non-listing enquiries. `seller_account_id` is null
 * for enquiries on mock catalogue entries (no real seller account
 * exists for admin-seeded mocks).
 */

export type ImEnquiryStatus =
  | 'SUBMITTED'    // Buyer sent it; awaiting seller action
  | 'IN_REPLY'     // Seller has replied at least once
  | 'CLOSED';      // Explicitly closed (buyer or seller)

export interface ImEnquiryItemSnapshot {
  readonly listing_id: string;
  readonly name: string;
  readonly price_minor: number;
  readonly currency: string;
  readonly quantity: number;
  readonly variants: ReadonlyArray<string>;
  readonly image_url: string | null;
}

export interface ImEnquiryMessage {
  readonly id: string;
  readonly author_kind: 'buyer' | 'seller';
  readonly author_account_id: string | null;
  readonly author_name: string;
  readonly body: string;
  readonly created_at_iso: string;
}

export interface ImEnquiry {
  readonly id: string;
  /** Buyer who opened the enquiry. Null when the buyer sent as a guest
   *  (checkout can be completed without an account in the demo). */
  readonly buyer_account_id: string | null;
  readonly buyer_name: string;
  readonly buyer_email: string;
  readonly buyer_phone_e164: string;
  /** Seller account id — null when the enquiry targets a mock catalogue
   *  entry (admin-seeded mocks have no real seller). */
  readonly seller_account_id: string | null;
  readonly seller_display_name: string;
  readonly items: ReadonlyArray<ImEnquiryItemSnapshot>;
  readonly notes: string | null;
  readonly delivery_address: {
    readonly street: string;
    readonly city: string;
    readonly region: string;
    readonly postal: string;
    readonly country: string;
  } | null;
  readonly messages: ReadonlyArray<ImEnquiryMessage>;
  readonly status: ImEnquiryStatus;
  readonly created_at_iso: string;
  readonly updated_at_iso: string;
}

export interface CreateEnquiryInput {
  readonly buyer_account_id: string | null;
  readonly buyer_name: string;
  readonly buyer_email: string;
  readonly buyer_phone_e164: string;
  readonly seller_account_id: string | null;
  readonly seller_display_name: string;
  readonly items: ReadonlyArray<ImEnquiryItemSnapshot>;
  readonly notes: string | null;
  readonly delivery_address: ImEnquiry['delivery_address'];
}
