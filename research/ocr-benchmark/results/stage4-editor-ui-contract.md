# Stage 4 — HQ image editor · AI translation panel UI contract (SPEC)

Owner-sealed directive 2026-12-14 (summarised):
- Separately labelled function inside the existing HQ canvas image editor
  (NOT a new tool).
- Detect wording on the image (OCR).
- Translate Indonesian → English.
- Keep correct English unchanged.
- Flag brand badges / packaging wording for human review — never auto-remove.
- Allow editing of the translated text.
- Side-by-side preview of original image + annotated image.
- Save both versions + approval audit.

This document is a SPEC. No code is being written in Stage 4. Implementation
is gated on the owner approving the contract below AND on the related
production-persistence + auth decisions tracked in task #15.

## Where this lives
- UI: new panel inside `apps/web/src/app/hq/products/[productId]/_image-editor.tsx`
  (the existing canvas editor), accessed via a new tab/button labelled
  **"AI Translation (review required)"**.
- API: new dev-only endpoint `POST /api/hq-dev/products/[productId]/images/analyze`
  that takes a public image URL and returns `{ ocr, translation, flagged }`.
- Persistence: a new override field `image_analyses?: ImImageAnalysis[]`
  on `ImProductOverride` (mirrors the existing `image_history` pattern).

## UI contract — 3 panes inside the editor dialog

### Pane A · Original image (unchanged)
- Shows the original JPG byte-exact from disk.
- No overlay. No edits visible here.
- Alt text identical to current editor.

### Pane B · Detected text + draft translation (editable)
Rendered as a scrollable list of **detection boxes**. Each row is
a two-column layout with raw OCR on the left and the EN draft on
the right (resolved 2026-12-14 — raw is ALWAYS visible, never hidden):

```
┌──────────────────────────────────────────────────────────────┐
│  [bbox#3]  confidence: 54%   provider: tesseract.js + argos  │
│                                                              │
│  ┌──────────────────────┐    ┌──────────────────────┐        │
│  │ Detected (id)        │    │ Draft EN             │        │
│  │ [Anti-bakar cerdas]⚠ │    │ [Smart anti-burn]    │        │
│  └──────────────────────┘    └──────────────────────┘        │
│                                                              │
│  [✔ Approve] [✎ Rewrite from scratch] [🗑 Discard]           │
└──────────────────────────────────────────────────────────────┘
```

Zero-confidence variant (resolved 2026-12-14 — no invented draft):

```
┌──────────────────────────────────────────────────────────────┐
│  [bbox#7]  🛑 MANUAL REVIEW REQUIRED — OCR 0% confidence     │
│                                                              │
│  ┌──────────────────────┐    ┌──────────────────────┐        │
│  │ Detected (id)        │    │ Draft EN             │        │
│  │ (type detected text) │    │ (empty — no draft)   │        │
│  └──────────────────────┘    └──────────────────────┘        │
│                                                              │
│  [✔ Approve — disabled until both fields non-empty]          │
└──────────────────────────────────────────────────────────────┘
```

Row components:
- **bbox label** — stable id for audit (`ocr_box_1`, `ocr_box_2`, ...).
- **confidence pill** — red <50, amber 50–70, green ≥70. Visible
  trustworthiness cue; the admin can tell at a glance what to inspect.
- **Detected (id)** — the raw OCR output. Editable. Admin may type in
  text the OCR missed (e.g. three pill-badge bullets Tesseract dropped).
- **Draft EN** — the argos output. Editable. Admin writes the real
  marketing copy here.
- **⚠ Flag marker** — appears when the detected box text contains a
  `BRAND_FLAG_TOKEN` (ISKU, Mall, Shopee, ...). The flag is **advisory
  only** — nothing is removed or hidden. The admin decides what to do.

Row actions:
- **Approve** — locks the row, marks `status: 'approved'` in audit.
- **Rewrite** — clears both fields so the admin authors from scratch.
- **Discard** — marks the row `status: 'discarded'` (kept in audit for
  provenance; not displayed on customer surface).

### Pane C · Annotated preview + save controls

- Shows the original image with coloured overlays over each approved
  bbox labelled with the final EN text.
- **Does NOT render a modified image to disk automatically.**
- "Save translation" button:
  1. Writes an append-only audit entry per detection box (see Stage 5).
  2. Stores the admin-approved `translated_boxes` as metadata against
     the image's URL in the product override.
  3. **Does not touch the image file.** Original JPG stays byte-exact
     on disk (same rule as current image editor).

## What the UI must NEVER do

- Never auto-remove brand badges / packaging text from the image.
- Never publish a draft translation as finalised copy.
- Never silently fix "confidence" by showing false optimism — if the
  argos output is garbage, the confidence pill must be red and the
  Draft-EN field must be empty-able.
- Never overwrite the original image.
- Never make a network call to an external vision/translation API
  without a dev-mode gate + per-call owner-reviewed cost log.

## Honesty invariants preserved
- Original JPG preservation (existing image-editor rule).
- "Restore original" still works — already landed in Task #13.
- Brand-flag detection is best-effort; false negatives possible
  (see Stage 3). Admin responsible for final judgement.
- `audit.log.json` records everything that was shown + approved +
  edited. Timestamps + updated_by on every mutation.

## What is deliberately NOT in this spec
- Auto-apply of translated text onto a generated image (e.g. redraw
  the image with English overlays burnt in). Out of scope — that's a
  publication decision, not a translation decision.
- Rich-text / markdown formatting on translated copy. One-line plain
  text per bbox. Formatting lives on the product detail page, not on
  pixels.
- Non-ID source languages. This is id→en only.
- Production deployment — remains hard-blocked on Workstream A auth +
  Supabase project + §44 v1.5 Activation.

## Design decisions — RESOLVED by owner 2026-12-14

1. **Vision upgrade is pluggable, never compulsory.** The system is
   designed with an **adapter boundary** between the editor and the
   underlying OCR/translation engine:
   ```ts
   interface ImImageAnalysisProvider {
     ocr(imageUrl: string): Promise<ImOcrResult>;
     translateIdToEn(text: string): Promise<ImTranslationResult>;
   }
   ```
   Default implementation: `TesseractArgosProvider` (free, offline,
   installed per Option (a)). An alternative `VisionModelProvider` can
   be added later by implementing the same interface — plugged in via
   config, never required at runtime. Paid vision APIs are NEVER a
   hard dependency of the feature.

2. **Raw OCR text is shown ALONGSIDE the EN translation — always.**
   Replaces the earlier "hover tooltip" default. Each detection row
   now renders a two-column layout:
   - **Left column**: Indonesian text as detected by OCR (editable).
   - **Right column**: English draft translation (editable).
   - Administrators can compare them directly and type over either.

3. **Zero-confidence detections require manual review — no invented
   translation.** When `confidence === 0` or OCR returned empty:
   - Row shows a **red "MANUAL REVIEW REQUIRED" banner** across the top.
   - EN draft field is **empty** (not filled with argos output on
     a garbage input, which would invent a translation).
   - ID field placeholder: `"Type the detected text manually"`.
   - Row cannot be `approved` until admin has typed something in both
     ID and EN fields.

## Open items still gated on Task #15

- Production OCR engine choice (POC default = Tesseract.js).
- Production translation engine choice (POC default = argos).
- HQ auth binding for `updated_by` (currently `'hq-dev-ui'`).
- Persistent storage for `image_analyses` (currently dev-only JSON).

No implementation until production persistence + auth decisions are
documented in Task #15.
