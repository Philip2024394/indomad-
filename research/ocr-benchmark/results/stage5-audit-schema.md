# Stage 5 — OCR + translation audit schema

Owner directive 2026-12-14: "Record original text, translated text, user edits
and timestamps."

This spec extends the existing `apps/web/data/hq-product-audit.log.json`
append-only log. It does NOT replace it. A new entry kind
`image_analysis` is added alongside the existing product-field audit
rows.

## New TypeScript types (to live in `apps/web/src/lib/im-cart/hq-overrides.ts`)

```ts
/** One OCR-detected text box with its machine translation and
 *  the admin's approved edit (if any). All strings trimmed. */
export type ImImageOcrBox = {
  box_id: string;              // 'ocr_box_1', 'ocr_box_2', ...
  bbox: { x0: number; y0: number; x1: number; y1: number };
  confidence: number;          // 0–100 (Tesseract mean word confidence)
  ocr_source: 'tesseract.js' | 'vision_model';
  translation_source: 'argos' | 'vision_model' | 'human';
  detected_id: string;         // raw OCR output as shown to admin
  draft_en: string;            // machine-draft EN (may be empty)
  approved_en: string | null;  // human-approved EN — null if unapproved
  status: 'pending' | 'approved' | 'discarded';
  brand_flag_tokens: string[]; // matched BRAND_FLAG_TOKENS, not removed
};

/** A single image's analysis bundle. Attached to an image URL in the
 *  product override. */
export type ImImageAnalysis = {
  image_url: string;           // same URL that appears in image_urls
  original_image_url: string;  // for restore chain (same as image_history)
  analyzed_at: string;         // ISO
  analyzed_by: string;
  boxes: ImImageOcrBox[];
  approval_status: 'in_review' | 'approved' | 'rejected';
  approved_at: string | null;
  approved_by: string | null;
};
```

## New override field

```ts
export type ImProductOverride = {
  // ... existing fields
  image_analyses?: ImImageAnalysis[];
  // ...
};
```

## New audit entry shape

Extends the existing `ImProductAuditEntry` discriminant:

```ts
export type ImProductAuditEntry =
  | { // existing field-change entry
      kind?: undefined;
      product_id: string;
      field_path: string;
      before: unknown;
      after: unknown;
      updated_by: string;
      updated_at: string;
    }
  | { // NEW — one row per OCR box event
      kind: 'image_analysis';
      product_id: string;
      image_url: string;
      box_id: string;
      event:
        | 'ocr_detected'
        | 'translation_drafted'
        | 'admin_edited'
        | 'approved'
        | 'discarded'
        | 'flag_raised';
      before: {
        detected_id?: string;
        draft_en?: string;
        approved_en?: string | null;
        status?: string;
      } | null;
      after: {
        detected_id?: string;
        draft_en?: string;
        approved_en?: string | null;
        status?: string;
      } | null;
      brand_flag_tokens?: string[];
      updated_by: string;
      updated_at: string;
    };
```

## Event taxonomy

| Event | Written when |
|---|---|
| `ocr_detected` | OCR run completes; one entry per detected box. `before: null`. |
| `translation_drafted` | argos (or vision model) returns a draft EN. |
| `admin_edited` | Admin types in Detected-id or Draft-EN field (debounced on blur). Captures both before+after. |
| `flag_raised` | Any `BRAND_FLAG_TOKEN` matched on detected or edited text. Includes list of tokens. |
| `approved` | Admin clicks "Approve" on a box. `after.status = 'approved'`. |
| `discarded` | Admin clicks "Discard" on a box. `after.status = 'discarded'`. |

## Privacy / data-handling notes

- No PII expected in product-image OCR output. If a detected box
  contains what looks like PII (phone, address, email), the editor
  shows a hard red warning; admin must explicitly confirm before
  approval. (Separate from brand flags — different rule.)
- Audit log is append-only. Edits never overwrite prior rows.
- All rows carry `updated_by` — bound to HQ-auth identity once
  Workstream A lands. Until then: hardcoded `'hq-dev-ui'` + the
  `x-hq-dev-user` header value (same convention as current audit).

## Example audit row (single OCR box event)

```json
{
  "kind": "image_analysis",
  "product_id": "digital-clamp-multimeter-600a-ncv",
  "image_url": "/product-images/digital-clamp-multimeter-600a-ncv/1.jpg",
  "box_id": "ocr_box_4",
  "event": "admin_edited",
  "before": {
    "detected_id": "",
    "draft_en": "",
    "status": "pending"
  },
  "after": {
    "detected_id": "Anti-bakar cerdas",
    "draft_en": "Smart anti-burn",
    "status": "pending"
  },
  "brand_flag_tokens": [],
  "updated_by": "hq-dev-ui",
  "updated_at": "2026-12-14T03:14:22.000Z"
}
```

## Implementation gate

Audit schema is DESIGN ONLY. No types will be added to
`hq-overrides.ts` and no entries will be written until:
- Stage 4 editor-UI contract is approved by the owner.
- Production persistence decision is made (task #15).
- Auth boundary is clear (Workstream A).
