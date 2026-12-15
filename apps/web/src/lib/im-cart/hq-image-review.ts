// src/lib/im-cart/hq-image-review.ts
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Image-review persistence layer (dev-only)
// Owner directive 2026-12-14:
//   - Use the original seller images, do not auto-reject by watermark.
//   - HQ administrator decides accept / reject / main / replace per image.
//   - Image rights verification is a SEPARATE field, never auto-derived
//     from an image-quality decision.
//   - Keep originals untouched; restore at any time.
//   - Images are HQ-INTERNAL-ONLY until publication rights are
//     established per supplier.
// ─────────────────────────────────────────────────────────────────────────
//
// This module is parallel to hq-overrides.ts. Overrides carry catalogue
// edits (name, description, price, stock, published image_urls). THIS
// module tracks the HQ administrator's PROPOSED customer gallery, their
// rights decision, and flagged concerns — before any of it is promoted
// into overrides for customer display.
//
// File layout:
//   apps/web/data/cycle4-image-library/           (originals, by python script)
//     <slug>/1.jpg, 2.jpg, ...                    (preserved as fetched)
//     <slug>/replacement-<id>.jpg                 (admin-uploaded replacements)
//     _manifest.json                              (download manifest, per image)
//   apps/web/data/hq-image-review.json            (admin review decisions)
//   apps/web/data/hq-image-review-audit.log.json  (append-only audit log)
//
// Honesty notes:
//   - rights_status NEVER auto-promotes to VERIFIED. The admin sets it
//     by hand, and the API validates against evidence_notes presence
//     for VERIFIED.
//   - Rejecting an image does NOT delete the underlying file. It only
//     marks the image excluded from the proposed customer gallery.
//   - Restore-original means clearing every per-image decision and
//     every replacement for that product. The original files on disk
//     are never modified by the HQ workflow.

import 'server-only';
import fs from 'node:fs';
import path from 'node:path';

export {
  IMAGE_WARNING_VALUES,
  RIGHTS_STATUS_VALUES,
} from './hq-image-review-types';
export { emptyReview };
export type {
  ImImageWarning,
  ImImageRightsStatus,
  ImImageDecision,
  ImImageReplacement,
  ImMainImageRef,
  ImProductImageReview,
  ImImageReviewFile,
  ImImageReviewAuditEntry,
} from './hq-image-review-types';

import type {
  ImImageDecision,
  ImImageReviewAuditEntry,
  ImImageReviewFile,
  ImImageRightsStatus,
  ImProductImageReview,
} from './hq-image-review-types';
import { emptyReview } from './hq-image-review-types';

const DATA_DIR = path.join(process.cwd(), 'apps', 'web', 'data');
const REVIEW_PATH = path.join(DATA_DIR, 'hq-image-review.json');
const AUDIT_PATH = path.join(DATA_DIR, 'hq-image-review-audit.log.json');
const LIBRARY_ROOT = path.join(DATA_DIR, 'cycle4-image-library');

function resolveReviewPath(): string {
  if (fs.existsSync(REVIEW_PATH)) return REVIEW_PATH;
  const alt = path.join(process.cwd(), 'data', 'hq-image-review.json');
  if (fs.existsSync(alt)) return alt;
  return REVIEW_PATH;
}

function resolveAuditPath(): string {
  if (fs.existsSync(AUDIT_PATH)) return AUDIT_PATH;
  const alt = path.join(process.cwd(), 'data', 'hq-image-review-audit.log.json');
  if (fs.existsSync(alt)) return alt;
  return AUDIT_PATH;
}

export function resolveLibraryRoot(): string {
  if (fs.existsSync(LIBRARY_ROOT)) return LIBRARY_ROOT;
  const alt = path.join(process.cwd(), 'data', 'cycle4-image-library');
  return alt;
}

export function readReviewFile(): ImImageReviewFile {
  try {
    const p = resolveReviewPath();
    if (!fs.existsSync(p)) {
      return { schema_version: 1, updated_at: null, products: {} };
    }
    const data = JSON.parse(fs.readFileSync(p, 'utf8')) as ImImageReviewFile;
    if (!data || data.schema_version !== 1 || !data.products) {
      return { schema_version: 1, updated_at: null, products: {} };
    }
    return data;
  } catch (err) {
    console.warn('[hq-image-review] read failed:', err);
    return { schema_version: 1, updated_at: null, products: {} };
  }
}

export function getProductReview(productId: string): ImProductImageReview {
  const all = readReviewFile();
  return all.products[productId] ?? emptyReview();
}

function atomicWrite(p: string, content: string): void {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, content, 'utf8');
  fs.renameSync(tmp, p);
}

export function writeReviewFile(file: ImImageReviewFile): void {
  const p = resolveReviewPath();
  atomicWrite(p, JSON.stringify(file, null, 2) + '\n');
}

export function appendAudit(entries: ImImageReviewAuditEntry[]): void {
  if (!entries.length) return;
  const p = resolveAuditPath();
  let existing: ImImageReviewAuditEntry[] = [];
  try {
    if (fs.existsSync(p)) {
      const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
      if (Array.isArray(parsed)) existing = parsed;
    }
  } catch {
    existing = [];
  }
  atomicWrite(p, JSON.stringify(existing.concat(entries), null, 2) + '\n');
}

/** Patch a product's review. Overwrites provided fields, leaves others
 *  untouched. Writes atomically, appends an audit entry. */
export function patchProductReview(
  productId: string,
  patch: Partial<ImProductImageReview>,
  updatedBy: string,
  action: string,
): ImProductImageReview {
  const file = readReviewFile();
  const prev = file.products[productId] ?? emptyReview();
  const now = new Date().toISOString();

  const next: ImProductImageReview = {
    ...prev,
    ...patch,
    // Shallow merge for decisions so single-image patches don't wipe others.
    decisions: patch.decisions
      ? { ...prev.decisions, ...patch.decisions }
      : prev.decisions,
    // Replacements: if patch supplies, replace; otherwise keep.
    replacements: patch.replacements ?? prev.replacements,
    updated_at: now,
    updated_by: updatedBy,
  };

  file.products[productId] = next;
  file.updated_at = now;
  writeReviewFile(file);

  appendAudit([
    {
      product_id: productId,
      action,
      detail: patch,
      updated_by: updatedBy,
      updated_at: now,
    },
  ]);

  return next;
}

/** Push a single per-image decision for a given idx. */
export function patchImageDecision(
  productId: string,
  idx: number,
  patch: Partial<ImImageDecision>,
  updatedBy: string,
): ImProductImageReview {
  const prev = getProductReview(productId);
  const prevDecision: ImImageDecision = prev.decisions[String(idx)] ?? {
    accepted: false,
    rejected: false,
    warnings: [],
    notes: null,
  };
  const nextDecision: ImImageDecision = {
    ...prevDecision,
    ...patch,
  };
  // Mutual exclusion: accept + reject.
  if (nextDecision.accepted && nextDecision.rejected) {
    throw new Error('Image cannot be both accepted and rejected.');
  }
  return patchProductReview(
    productId,
    { decisions: { [String(idx)]: nextDecision } },
    updatedBy,
    `image-decision idx=${idx}`,
  );
}

/** Restore-original: clear every per-image decision and every
 *  replacement for the product, reset rights status. Original files on
 *  disk are untouched. */
export function restoreProductOriginal(
  productId: string,
  updatedBy: string,
): ImProductImageReview {
  return patchProductReview(
    productId,
    {
      decisions: {},
      replacements: [],
      main: null,
    },
    updatedBy,
    'restore-original',
  );
}

export type ImImageReviewSummary = {
  total: number;
  accepted: number;
  rejected: number;
  replacements: number;
  main_set: boolean;
  rights_status: ImImageRightsStatus;
};

export function summariseReview(
  totalOriginalImages: number,
  review: ImProductImageReview,
): ImImageReviewSummary {
  let accepted = 0;
  let rejected = 0;
  for (const d of Object.values(review.decisions)) {
    if (d.accepted) accepted += 1;
    if (d.rejected) rejected += 1;
  }
  return {
    total: totalOriginalImages,
    accepted,
    rejected,
    replacements: review.replacements.length,
    main_set: review.main !== null,
    rights_status: review.rights_status,
  };
}
