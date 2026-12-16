// src/lib/im-image-engine/types.ts
//
// ─────────────────────────────────────────────────────────────────────────
// IndoniseaMade Central Image Processing Engine — type system
// Owner-sealed mandate 2026-12-15 (12 sections + 3 additions).
// ─────────────────────────────────────────────────────────────────────────
//
// This module is the SINGLE source of truth for the data model that every
// surface of the application shares when consuming processed product
// photography. The engine is:
//
//   1. Non-destructive          — originals NEVER overwritten.
//   2. Append-only              — each edit cycle writes a new ImProcessedVersion.
//   3. Dual-output              — every processed version carries both a
//                                 transparent PNG/WebP and a white-bg WebP.
//   4. Graded                   — every version has a 6-axis quality grade;
//                                 "bg removal succeeded" is NOT equivalent
//                                 to "approved for listing".
//   5. Honest about provenance  — image_basis is surfaced to listing UI so
//                                 a viewer always knows whether they are
//                                 looking at supplier photography, an auto
//                                 cut-out, an admin edit, or a placeholder.
//   6. Source-vs-presentation   — four distinct dimensions are tracked
//                                 (source / processed / display / subject-
//                                 bbox). Small supplier thumbnails CANNOT
//                                 become genuine high-res photography via
//                                 the engine. Resolution is a grade axis.
//
// The types here are pure data — no runtime, no DOM, no Node. They are safe
// to import from server components, route handlers, scripts, and tests.

// ─────────────────────────────────────────────────────────────────────────
// Primitive aliases
// ─────────────────────────────────────────────────────────────────────────

/**
 * Unique id for a processed image group. One group holds the original + its
 * version history. Stable for the lifetime of the product record.
 *
 * Convention: `img_<product-slug>_<ordinal>`  (e.g. `img_wisanka-floor-01_0`).
 */
export type ImProcessedImageId = string;

/**
 * Unique id for a single version within a processed image group.
 *
 * Convention: `v<N>` where N is a 1-based positive integer. The numbering
 * matches the on-disk `v{N}/` directory under the storage root.
 */
export type ImProcessedVersionId = string;

/** ISO 8601 timestamp with timezone (always UTC when written by the engine). */
export type ImIsoTimestamp = string;

/** Pixel dimensions. Both must be positive integers; the engine never
 *  stores fractional or zero dimensions. */
export interface ImPixelDimensions {
  readonly width: number;
  readonly height: number;
}

// ─────────────────────────────────────────────────────────────────────────
// image_basis — honesty label surfaced on every consumer of this type
// ─────────────────────────────────────────────────────────────────────────

/**
 * What kind of artefact this image actually is.
 *
 * - `original`               Unmodified supplier/photographer photography.
 * - `background_removed`     Automatic segmentation output (transparent
 *                            and/or white background). Subject pixels are
 *                            from the original; background is machine
 *                            inferred.
 * - `edited`                 Admin made manual edits in the HQ editor
 *                            beyond bg-removal (reposition / resize inside
 *                            frame / crop / rotate). Original pixels
 *                            preserved per-operation; composition changed.
 * - `white_background`       Dual-output white version of a bg-removed
 *                            image. Marketplace-listing default.
 * - `placeholder`            Engine- or app-supplied stand-in. Never
 *                            claimed as supplier photography.
 *
 * Every listing surface MUST display this label (or a localised equivalent)
 * when a non-original artefact is shown, per the honesty rule.
 */
export type ImImageBasis =
  | 'original'
  | 'background_removed'
  | 'edited'
  | 'white_background'
  | 'placeholder';

// ─────────────────────────────────────────────────────────────────────────
// Quality grading — 6 axes, pure data
// ─────────────────────────────────────────────────────────────────────────

/**
 * A single grade axis. Score is a 0..1 float where 1.0 is "excellent" and
 * 0.0 is "unacceptable". `notes` is a short human-readable reason — the
 * grader fills it when the score is low so HQ reviewers see WHY an image
 * flagged, not just a number.
 */
export interface ImGradeAxis {
  readonly score: number;
  readonly notes?: string;
}

/**
 * Overall rollup of the 6 axes. NOT a blind average — the grader may bump
 * any version to `review_required` whenever an axis is critically weak,
 * regardless of the mean.
 */
export type ImGradeOverall = 'high' | 'medium' | 'low' | 'review_required';

/**
 * Full 6-axis grade for a single ImProcessedVersion.
 *
 *   resolution              True pixel resolution of the SOURCE (not the
 *                           display canvas). A 100 × 100 thumbnail cannot
 *                           score above low on this axis — however prettily
 *                           it is presented.
 *   edge_quality            How clean the alpha edge is after bg-removal.
 *                           Measures halos / jaggies / background bleed.
 *   subject_completeness    Whether handles, cords, attachments, labels,
 *                           reflective parts, thin strands survived the
 *                           segmentation.
 *   background_cleanliness  How cleanly the background was removed —
 *                           residual clutter, shadows, partial fills.
 *   blur_pixelation         Focus & sharpness. Laplacian-variance style
 *                           metric; up-scaled thumbnails score low.
 *   product_visibility      Whether the subject is prominently positioned
 *                           (centred, fills ≥ ~30 % of canvas, not clipped).
 */
export interface ImQualityGrade {
  readonly overall: ImGradeOverall;
  readonly resolution: ImGradeAxis;
  readonly edge_quality: ImGradeAxis;
  readonly subject_completeness: ImGradeAxis;
  readonly background_cleanliness: ImGradeAxis;
  readonly blur_pixelation: ImGradeAxis;
  readonly product_visibility: ImGradeAxis;
  /** When the grader ran. Allows re-grading when the heuristic improves. */
  readonly graded_at: ImIsoTimestamp;
  /** Semver / tag of the grader implementation that produced this grade. */
  readonly grader_version: string;
}

// ─────────────────────────────────────────────────────────────────────────
// Edit operations — append-only audit trail
// ─────────────────────────────────────────────────────────────────────────

/**
 * A single operation in a version's edit history. NEVER mutated after
 * writing; a new op is appended for every admin action. The pipeline also
 * writes ops for automatic steps (bg_remove, grade) so the full life of a
 * version is recoverable from its audit trail.
 */
export interface ImEditOp {
  readonly op:
    | 'ingest'
    | 'bg_remove'
    | 'white_fill'
    | 'reposition'
    | 'resize_in_frame'
    | 'rotate'
    | 'crop'
    | 'restore_original'
    | 'watermark_inpaint'
    | 'grade'
    | 'approve'
    | 'reject';
  /** Admin user id, scripted job id, or 'engine' for automatic steps. */
  readonly by: string;
  readonly at: ImIsoTimestamp;
  /** Op-specific parameters. The keys are op-dependent; the engine accepts
   *  any JSON-serialisable record so the audit stays append-only. */
  readonly params?: Readonly<Record<string, unknown>>;
  /** Model identifier when the op used an ML model (e.g. `rembg@2.0.50+birefnet`,
   *  `@imgly/background-removal@1.5.1`, `iopaint@1.0.0+lama`). */
  readonly model_used?: string;
  /** Short reason, especially useful for `reject` / `restore_original`. */
  readonly note?: string;
}

// ─────────────────────────────────────────────────────────────────────────
// A single version
// ─────────────────────────────────────────────────────────────────────────

/**
 * Four-dimensional size tracking per §4 of the mandate.
 *
 *   source_dimensions      Raw pixel dims of the input file (never changes
 *                          across the life of the group — "what did the
 *                          supplier actually give us").
 *   processed_dimensions   Canvas / output dims for THIS version. May be
 *                          larger than source only via letterbox framing;
 *                          the engine never claims interpolated upscale
 *                          is genuine resolution.
 *   subject_bbox           Tight bounding box of the subject pixels within
 *                          the processed canvas. Drives "the product is
 *                          500 × 600 px even though the canvas is 1200 × 900".
 *   display_dimensions     Hint for listing UI — recommended render box.
 *                          Advisory, not authoritative; grids may use any
 *                          size they like.
 */
export interface ImVersionDimensions {
  readonly source_dimensions: ImPixelDimensions;
  readonly processed_dimensions: ImPixelDimensions;
  readonly subject_bbox: ImPixelDimensions;
  readonly display_dimensions?: ImPixelDimensions;
}

/** URL triple produced by the dual-output pipeline. `transparent` and
 *  `white` are produced TOGETHER — the engine never writes one without the
 *  other for a processed version. `preview` is a small JPEG used for cards
 *  and lightbox thumbnails; it is generated from the white version. */
export interface ImVersionUrls {
  /** Transparent PNG/WebP. Required for `background_removed` basis. */
  readonly transparent?: string;
  /** White-bg WebP. Required for `white_background` and most downstream
   *  marketplace listing render paths. */
  readonly white?: string;
  /** Low-weight JPEG preview for cards. Always written by the pipeline. */
  readonly preview: string;
}

/**
 * One row in the version history of a processed image group.
 */
export interface ImProcessedVersion {
  readonly id: ImProcessedVersionId;
  readonly created_at: ImIsoTimestamp;
  /** Admin id or script tag that created the version. */
  readonly created_by: string;
  readonly basis: ImImageBasis;
  /** Model identifier at the moment of creation. Kept for reproducibility
   *  — the same source file processed six months later by a newer model
   *  will carry a different value here. */
  readonly model?: string;
  readonly urls: ImVersionUrls;
  readonly dimensions: ImVersionDimensions;
  readonly confidence: ImQualityGrade;
  /** When an admin (or `engine` on auto-approve rules) marked this version
   *  as the approved-for-listing output for the group. Absent when the
   *  version is still pending review. */
  readonly approved_by?: string;
  readonly approved_at?: ImIsoTimestamp;
  readonly edit_history: ReadonlyArray<ImEditOp>;
}

// ─────────────────────────────────────────────────────────────────────────
// The original artefact
// ─────────────────────────────────────────────────────────────────────────

/**
 * The untouched supplier/photographer artefact. The engine stores a
 * verbatim copy under `public/factory-images/<slug>/<file>` (or its
 * production bucket equivalent). This record is written ONCE at ingest
 * and never mutated.
 */
export interface ImOriginalImage {
  /** URL (relative or absolute) to the original file. */
  readonly url: string;
  readonly dimensions: ImPixelDimensions;
  /** Byte size of the original file. Useful for distinguishing a 12 KB
   *  thumbnail from a 4 MB photograph without re-reading the file. */
  readonly size_bytes: number;
  /** MIME content type (e.g. `image/jpeg`, `image/png`, `image/webp`). */
  readonly format: string;
  /** Free-form provenance — where the file came from (supplier Excel row,
   *  seller upload, scrape with rights-clearance ref, etc.). */
  readonly source_note?: string;
  /** Hex sha256 of the file contents. Used for idempotency — re-ingesting
   *  the same file for the same slug is a no-op. */
  readonly sha256?: string;
  readonly ingested_at: ImIsoTimestamp;
  readonly ingested_by: string;
}

// ─────────────────────────────────────────────────────────────────────────
// The processed image group — top-level record
// ─────────────────────────────────────────────────────────────────────────

/**
 * Complete processed-image record for one product image slot. A product
 * with ten photos holds ten of these; each one has its own original and
 * its own version history.
 *
 * Non-breaking integration: products may carry `images_v2?: readonly
 * ImProcessedImage[]` ALONGSIDE the legacy `image_urls: readonly string[]`.
 * `getApprovedImageUrls(product)` is the one helper every listing consumer
 * should call to get the right URLs regardless of which schema is in use.
 */
export interface ImProcessedImage {
  readonly id: ImProcessedImageId;
  readonly original: ImOriginalImage;
  readonly versions: ReadonlyArray<ImProcessedVersion>;
  /** The version id currently approved for public display. Absent when no
   *  version has been approved yet (the original is used as fallback via
   *  the derivation helper). */
  readonly approved_version_id?: ImProcessedVersionId;
  /** Free-form admin-authored caption used by SEO + accessibility. */
  readonly caption?: string;
}

// ─────────────────────────────────────────────────────────────────────────
// Pipeline-level types — used by the HTTP routes + batch runner
// ─────────────────────────────────────────────────────────────────────────

export type ImPipelineStage =
  | 'ingest'
  | 'archive_original'
  | 'extract_metadata'
  | 'detect_subject'
  | 'remove_background'
  | 'validate_quality'
  | 'generate_white'
  | 'hq_review'
  | 'approve';

export interface ImPipelineRequest {
  /** Product slug (matches the `id` on ImMockProduct). */
  readonly product_slug: string;
  /** Original input url — on disk under public/factory-images/… at the
   *  moment the job is accepted. */
  readonly source_url: string;
  /** Explicit image slot index (0-based). Determines the output directory. */
  readonly slot_index: number;
  /** Admin id that initiated the request. 'engine' for scripted batches. */
  readonly initiated_by: string;
  /** Model override. When absent the pipeline picks its default per-stage. */
  readonly model_override?: string;
  /** When true, the pipeline may auto-approve the resulting version when
   *  all 6 grade axes score `high`. When false, approval is manual. */
  readonly allow_auto_approve?: boolean;
}

export interface ImPipelineResult {
  readonly ok: boolean;
  readonly product_slug: string;
  readonly slot_index: number;
  readonly image_id: ImProcessedImageId;
  readonly version?: ImProcessedVersion;
  readonly stages_completed: ReadonlyArray<ImPipelineStage>;
  readonly failed_stage?: ImPipelineStage;
  readonly error?: string;
  /** Flagged when the quality grader sent the version to HQ review. */
  readonly sent_to_hq_review: boolean;
}

// ─────────────────────────────────────────────────────────────────────────
// Sanity constants — kept here so the storage/pipeline layers import ONE
// copy. Never hard-coded elsewhere.
// ─────────────────────────────────────────────────────────────────────────

/** Minimum source resolution below which the grader warns the admin that
 *  the supplier image is thumbnail-grade. 300 px short-edge is a
 *  deliberately permissive floor — it does NOT mean 300 px is "high res". */
export const IM_IMAGE_ENGINE_THUMBNAIL_WARNING_PX = 300;

/** The grader's semver tag at build time. Bumped whenever the grading
 *  heuristic changes so that older grades remain comparable. */
export const IM_IMAGE_GRADER_VERSION = '0.1.0';
