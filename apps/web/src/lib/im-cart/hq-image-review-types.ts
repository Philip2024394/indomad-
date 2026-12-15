// src/lib/im-cart/hq-image-review-types.ts
//
// Client-safe types + constants for the HQ image-review workflow.
// This file has NO node:fs / node:path imports so it can be imported
// from a client component without pulling the persistence layer into
// the browser bundle.
//
// The server-side persistence module (hq-image-review.ts) re-exports
// everything here, so server code can keep importing from a single
// place.

/** Non-blocking warnings surfaced from the sample classification work or
 *  from admin review. Warnings NEVER prevent internal HQ display. */
export type ImImageWarning =
  | 'WATERMARK'
  | 'SELLER_BRANDING'
  | 'PROMOTIONAL_OVERLAY'
  | 'UNCLEAR';

export const IMAGE_WARNING_VALUES: readonly ImImageWarning[] = [
  'WATERMARK',
  'SELLER_BRANDING',
  'PROMOTIONAL_OVERLAY',
  'UNCLEAR',
];

/** Rights-verification status, kept SEPARATE from image-quality
 *  decisions. VERIFIED requires administrator evidence notes. */
export type ImImageRightsStatus =
  | 'UNVERIFIED'
  | 'EVIDENCE_PENDING'
  | 'VERIFIED';

export const RIGHTS_STATUS_VALUES: readonly ImImageRightsStatus[] = [
  'UNVERIFIED',
  'EVIDENCE_PENDING',
  'VERIFIED',
];

/** Per-image decision. `null` fields mean "undecided". */
export type ImImageDecision = {
  accepted: boolean;
  rejected: boolean;
  warnings: ImImageWarning[];
  notes: string | null;
};

/** An admin-uploaded replacement photograph. Original files are never
 *  overwritten; replacements live alongside them under
 *  cycle4-image-library/<slug>/replacement-<id>.jpg. */
export type ImImageReplacement = {
  id: string;
  stored_path_relative: string;
  replaces_idx: number | null;
  mime: 'image/jpeg' | 'image/png';
  bytes: number;
  uploaded_at: string;
  uploaded_by: string;
  notes: string | null;
};

/** Which image is the main (hero) for the proposed customer gallery. */
export type ImMainImageRef =
  | { kind: 'original'; idx: number }
  | { kind: 'replacement'; id: string }
  | null;

export type ImProductImageReview = {
  decisions: Record<string, ImImageDecision>;
  replacements: ImImageReplacement[];
  main: ImMainImageRef;
  rights_status: ImImageRightsStatus;
  rights_evidence_notes: string | null;
  counterfeit_flag: boolean;
  counterfeit_notes: string | null;
  spec_concerns: string | null;
  brand_identity_concerns: string | null;
  updated_at: string | null;
  updated_by: string | null;
};

export type ImImageReviewFile = {
  schema_version: 1;
  updated_at: string | null;
  products: Record<string, ImProductImageReview>;
};

export type ImImageReviewAuditEntry = {
  product_id: string;
  action: string;
  detail: unknown;
  updated_by: string;
  updated_at: string;
};

export function emptyReview(): ImProductImageReview {
  return {
    decisions: {},
    replacements: [],
    main: null,
    rights_status: 'UNVERIFIED',
    rights_evidence_notes: null,
    counterfeit_flag: false,
    counterfeit_notes: null,
    spec_concerns: null,
    brand_identity_concerns: null,
    updated_at: null,
    updated_by: null,
  };
}
