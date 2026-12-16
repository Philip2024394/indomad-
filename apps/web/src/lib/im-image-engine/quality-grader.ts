// src/lib/im-image-engine/quality-grader.ts
//
// ─────────────────────────────────────────────────────────────────────────
// 6-axis automatic quality grader (owner-sealed mandate addition B,
// 2026-12-15). Pure functions over RGBA pixel buffers; no DOM, no model
// dependency, no network. Safe to run in Node scripts, Next route handlers,
// and inside the browser via Canvas.getImageData().
// ─────────────────────────────────────────────────────────────────────────
//
// The grader converts a processed image's raw pixel data into an
// ImQualityGrade. It is deliberately conservative: it would rather flag a
// version for `review_required` than wave through a borderline cut-out.
//
// Axes implemented:
//
//   1. resolution              — min(sourceW, sourceH). Thresholded at
//                                 2000 / 1200 / 800 / 400 / 200 px.
//   2. edge_quality            — alpha-edge halo & jaggedness. Counts the
//                                 share of boundary pixels whose alpha
//                                 falls in the ambiguous mid-band (40..215).
//   3. subject_completeness    — connected-components over the alpha
//                                 mask; a healthy subject is one dominant
//                                 component. Many small islands signals a
//                                 segmentation that lost handles / cables.
//   4. background_cleanliness  — on white-bg output, the share of frame-
//                                 edge pixels that are NOT near-white.
//                                 On transparent output, the share of
//                                 non-subject pixels that are not fully
//                                 transparent.
//   5. blur_pixelation         — Laplacian variance over the subject
//                                 bounding box, normalised against the
//                                 bbox's short edge.
//   6. product_visibility      — subject bbox area ÷ frame area, scaled
//                                 so ≈30 %+ coverage is "good", <10 % is
//                                 "poor". Clipping to frame edges also
//                                 lowers the score.
//
// Every axis returns a 0..1 score + an optional `notes` string filled only
// when the score dips low enough to be worth explaining in the HQ UI.
//
// The overall rollup is NOT a pure average — it's a small decision table:
//   • if resolution.score < 0.3 → overall becomes at most `low`
//   • if any axis score < 0.25 → overall becomes `review_required`
//   • if average ≥ 0.80 and resolution ≥ 0.70 → `high`
//   • if average ≥ 0.60 → `medium`
//   • else → `low`
// This keeps the grader honest about the resolution ceiling (§4 + §C of
// the mandate — presentation quality cannot upgrade source quality).

import {
  IM_IMAGE_GRADER_VERSION,
  IM_IMAGE_ENGINE_THUMBNAIL_WARNING_PX,
  type ImGradeAxis,
  type ImGradeOverall,
  type ImImageBasis,
  type ImPixelDimensions,
  type ImQualityGrade,
} from './types';
import { nowIso } from './audit';

// ─────────────────────────────────────────────────────────────────────────
// Input types
// ─────────────────────────────────────────────────────────────────────────

/**
 * Raw RGBA pixel buffer — 4 bytes per pixel, row-major, origin top-left.
 * This matches the layout returned by:
 *   • Browser: `CanvasRenderingContext2D.getImageData(…).data`
 *   • Node: `sharp(buffer).raw().toBuffer({ resolveWithObject: true })`
 *          with channels: 4.
 */
export interface ImRgbaBuffer {
  readonly data: Uint8ClampedArray | Uint8Array;
  readonly width: number;
  readonly height: number;
}

export interface ImGraderInput {
  /** The PROCESSED pixels being graded (transparent or white basis). */
  readonly processed: ImRgbaBuffer;
  /** The processed image's basis — determines whether we grade against
   *  alpha (transparent) or against near-white frame edges (white). */
  readonly basis: Extract<ImImageBasis, 'background_removed' | 'edited' | 'white_background' | 'original'>;
  /** Source resolution of the ORIGINAL file — the grader does not infer
   *  this from the processed canvas, because a letterboxed 1200×900
   *  framing of a 200×200 source still has a 200×200 source ceiling. */
  readonly source_dimensions: ImPixelDimensions;
}

// ─────────────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────────────

/**
 * Grade a processed image. Pure function — no side effects.
 */
export function gradeImage(input: ImGraderInput): ImQualityGrade {
  const resolution = gradeResolution(input.source_dimensions);
  const subjectMask = buildSubjectMask(input);
  const edge_quality = gradeEdgeQuality(input.processed, subjectMask, input.basis);
  const subject_completeness = gradeSubjectCompleteness(subjectMask);
  const background_cleanliness = gradeBackgroundCleanliness(input.processed, subjectMask, input.basis);
  const blur_pixelation = gradeBlurPixelation(input.processed, subjectMask);
  const product_visibility = gradeProductVisibility(input.processed, subjectMask);

  const axes: ReadonlyArray<ImGradeAxis> = [
    resolution,
    edge_quality,
    subject_completeness,
    background_cleanliness,
    blur_pixelation,
    product_visibility,
  ];

  const overall = rollupOverall(axes, resolution);

  return {
    overall,
    resolution,
    edge_quality,
    subject_completeness,
    background_cleanliness,
    blur_pixelation,
    product_visibility,
    graded_at: nowIso(),
    grader_version: IM_IMAGE_GRADER_VERSION,
  };
}

// ─────────────────────────────────────────────────────────────────────────
// Overall rollup
// ─────────────────────────────────────────────────────────────────────────

export function rollupOverall(
  axes: ReadonlyArray<ImGradeAxis>,
  resolution: ImGradeAxis,
): ImGradeOverall {
  const mean = axes.reduce((s, a) => s + a.score, 0) / axes.length;
  const minScore = Math.min(...axes.map((a) => a.score));

  if (minScore < 0.25) return 'review_required';
  if (resolution.score < 0.3) {
    // Mandate §C: presentation never upgrades source. Clamp to `low` even
    // if every other axis is beautiful — a 150px thumbnail cannot be
    // approved as high-quality photography.
    return 'low';
  }
  if (mean >= 0.8 && resolution.score >= 0.7) return 'high';
  if (mean >= 0.6) return 'medium';
  return 'low';
}

// ─────────────────────────────────────────────────────────────────────────
// Axis 1 — resolution
// ─────────────────────────────────────────────────────────────────────────

export function gradeResolution(dims: ImPixelDimensions): ImGradeAxis {
  const shortEdge = Math.min(dims.width, dims.height);
  let score: number;
  let notes: string | undefined;
  if (shortEdge >= 2000) score = 1.0;
  else if (shortEdge >= 1200) score = 0.85;
  else if (shortEdge >= 800) score = 0.65;
  else if (shortEdge >= 400) score = 0.4;
  else if (shortEdge >= 200) score = 0.2;
  else score = 0.05;

  if (shortEdge < IM_IMAGE_ENGINE_THUMBNAIL_WARNING_PX) {
    notes = `Source is thumbnail-grade (${dims.width}×${dims.height}). Request a higher-resolution supplier image.`;
  } else if (shortEdge < 800) {
    notes = `Source resolution ${dims.width}×${dims.height} is below the 800 px recommended floor.`;
  }

  return { score, notes };
}

// ─────────────────────────────────────────────────────────────────────────
// Subject mask — foundation for the remaining 5 axes
// ─────────────────────────────────────────────────────────────────────────

/** 0/1 mask the size of the processed canvas. 1 = subject pixel, 0 = bg.
 *  Built from alpha for transparent/edited bases, or from "not near-white"
 *  for white-background basis, or from a conservative central-region
 *  fallback when the basis is `original`. */
export interface ImSubjectMask {
  readonly data: Uint8Array;
  readonly width: number;
  readonly height: number;
  readonly subject_pixel_count: number;
  readonly bbox: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
}

export function buildSubjectMask(input: ImGraderInput): ImSubjectMask {
  const { processed, basis } = input;
  const { data, width, height } = processed;
  const mask = new Uint8Array(width * height);
  let count = 0;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let isSubject = false;
      if (basis === 'background_removed' || basis === 'edited') {
        isSubject = (data[i + 3] ?? 0) >= 128;
      } else if (basis === 'white_background') {
        // "Not near-white" with modest tolerance. 240/255 ≈ 94 % — residual
        // supplier shadow still counts as subject, deliberate.
        const r = data[i] ?? 0;
        const g = data[i + 1] ?? 0;
        const b = data[i + 2] ?? 0;
        isSubject = !(r >= 240 && g >= 240 && b >= 240);
      } else {
        // Original basis has no reliable segmentation; treat all
        // sufficiently-opaque pixels as subject so visibility / blur still
        // produce useful signal. Resolution / background_cleanliness
        // dominate the grade in this case anyway.
        isSubject = (data[i + 3] ?? 0) >= 128;
      }
      if (isSubject) {
        mask[y * width + x] = 1;
        count++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  const bbox = count > 0
    ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
    : { x: 0, y: 0, w: 0, h: 0 };

  return { data: mask, width, height, subject_pixel_count: count, bbox };
}

// ─────────────────────────────────────────────────────────────────────────
// Axis 2 — edge quality
// ─────────────────────────────────────────────────────────────────────────

export function gradeEdgeQuality(
  processed: ImRgbaBuffer,
  mask: ImSubjectMask,
  basis: ImGraderInput['basis'],
): ImGradeAxis {
  if (mask.subject_pixel_count === 0) {
    return { score: 0, notes: 'No subject detected.' };
  }
  // We only have a meaningful alpha edge on transparent outputs.
  if (basis !== 'background_removed' && basis !== 'edited') {
    return { score: 0.75 }; // white-bg / original don't carry alpha edge info
  }

  const { data } = processed;
  const { width, height } = mask;
  let boundaryPixels = 0;
  let ambiguousAlpha = 0;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const self = mask.data[y * width + x];
      // A boundary is where a subject pixel sits next to a non-subject pixel.
      let isBoundary = false;
      if (self === 1) {
        if (
          mask.data[y * width + (x - 1)] === 0 ||
          mask.data[y * width + (x + 1)] === 0 ||
          mask.data[(y - 1) * width + x] === 0 ||
          mask.data[(y + 1) * width + x] === 0
        ) {
          isBoundary = true;
        }
      }
      if (!isBoundary) continue;
      boundaryPixels++;
      const alpha = data[(y * width + x) * 4 + 3] ?? 0;
      if (alpha > 40 && alpha < 215) ambiguousAlpha++;
    }
  }

  if (boundaryPixels === 0) {
    return { score: 0.5, notes: 'Could not locate a clear subject boundary.' };
  }
  const ambiguousRatio = ambiguousAlpha / boundaryPixels;
  // 0 % ambiguous → crisp edge (score 1). ≥ 25 % ambiguous → halo-riddled (score 0).
  const score = Math.max(0, Math.min(1, 1 - ambiguousRatio / 0.25));
  const notes = score < 0.5
    ? `Edge contains ${(ambiguousRatio * 100).toFixed(1)}% ambiguous-alpha pixels — likely halo or soft cutout.`
    : undefined;
  return { score, notes };
}

// ─────────────────────────────────────────────────────────────────────────
// Axis 3 — subject completeness (connected components)
// ─────────────────────────────────────────────────────────────────────────

export function gradeSubjectCompleteness(mask: ImSubjectMask): ImGradeAxis {
  if (mask.subject_pixel_count === 0) {
    return { score: 0, notes: 'No subject pixels.' };
  }
  // Iterative 4-connected flood-fill component labelling.
  const { data, width, height } = mask;
  const visited = new Uint8Array(width * height);
  const sizes: number[] = [];
  const stack = new Int32Array(width * height); // enough for any component
  let stackTop = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (data[idx] !== 1 || visited[idx]) continue;
      // BFS/DFS flood-fill
      stackTop = 0;
      stack[stackTop++] = idx;
      visited[idx] = 1;
      let size = 0;
      while (stackTop > 0) {
        const cur = stack[--stackTop] ?? 0;
        size++;
        const cx = cur % width;
        const cy = (cur - cx) / width;
        if (cx > 0) {
          const n = cur - 1;
          if (data[n] === 1 && !visited[n]) { visited[n] = 1; stack[stackTop++] = n; }
        }
        if (cx < width - 1) {
          const n = cur + 1;
          if (data[n] === 1 && !visited[n]) { visited[n] = 1; stack[stackTop++] = n; }
        }
        if (cy > 0) {
          const n = cur - width;
          if (data[n] === 1 && !visited[n]) { visited[n] = 1; stack[stackTop++] = n; }
        }
        if (cy < height - 1) {
          const n = cur + width;
          if (data[n] === 1 && !visited[n]) { visited[n] = 1; stack[stackTop++] = n; }
        }
      }
      sizes.push(size);
    }
  }

  sizes.sort((a, b) => b - a);
  const dominant = sizes[0] ?? 0;
  const dominantShare = dominant / mask.subject_pixel_count;
  // Count "notable" islands — anything ≥ 2 % the size of the dominant one.
  const islandThreshold = dominant * 0.02;
  const islands = sizes.filter((s) => s >= islandThreshold).length;

  let score: number;
  if (dominantShare >= 0.95 && islands <= 2) score = 1.0;
  else if (dominantShare >= 0.85) score = 0.75;
  else if (dominantShare >= 0.6) score = 0.5;
  else score = 0.25;

  // Legitimate multi-part products (e.g. a drill kit with multiple bits)
  // may legitimately have several islands. The notes line surfaces this
  // for an HQ reviewer rather than silently dropping the score.
  const notes = islands >= 4
    ? `Segmentation produced ${islands} subject islands — handles / cables / accessories may be missing, or this is a multi-part product (HQ review).`
    : undefined;

  return { score, notes };
}

// ─────────────────────────────────────────────────────────────────────────
// Axis 4 — background cleanliness
// ─────────────────────────────────────────────────────────────────────────

export function gradeBackgroundCleanliness(
  processed: ImRgbaBuffer,
  mask: ImSubjectMask,
  basis: ImGraderInput['basis'],
): ImGradeAxis {
  const { data, width, height } = processed;
  // For transparent bases: non-subject pixels should be alpha=0.
  if (basis === 'background_removed' || basis === 'edited') {
    let nonSubject = 0;
    let bleed = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (mask.data[y * width + x] === 1) continue;
        nonSubject++;
        if ((data[(y * width + x) * 4 + 3] ?? 0) > 10) bleed++;
      }
    }
    if (nonSubject === 0) return { score: 1.0 };
    const bleedRatio = bleed / nonSubject;
    const score = Math.max(0, Math.min(1, 1 - bleedRatio / 0.1));
    const notes = score < 0.6
      ? `Background contains ${(bleedRatio * 100).toFixed(1)}% partially-opaque residue.`
      : undefined;
    return { score, notes };
  }
  // For white-background outputs: frame-edge pixels should be near-white.
  if (basis === 'white_background') {
    let edgeSamples = 0;
    let notWhite = 0;
    const sample = (x: number, y: number) => {
      const i = (y * width + x) * 4;
      edgeSamples++;
      const r = data[i] ?? 0;
      const g = data[i + 1] ?? 0;
      const b = data[i + 2] ?? 0;
      if (!(r >= 235 && g >= 235 && b >= 235)) notWhite++;
    };
    for (let x = 0; x < width; x++) {
      sample(x, 0);
      sample(x, height - 1);
    }
    for (let y = 1; y < height - 1; y++) {
      sample(0, y);
      sample(width - 1, y);
    }
    if (edgeSamples === 0) return { score: 1.0 };
    const notWhiteRatio = notWhite / edgeSamples;
    const score = Math.max(0, Math.min(1, 1 - notWhiteRatio / 0.15));
    const notes = score < 0.6
      ? `Frame edge is ${(notWhiteRatio * 100).toFixed(1)}% non-white — residual background bleed or subject clipped to edge.`
      : undefined;
    return { score, notes };
  }
  // Original basis — no background cleanup to grade.
  return { score: 0.5, notes: 'No background processing performed — not applicable.' };
}

// ─────────────────────────────────────────────────────────────────────────
// Axis 5 — blur / pixelation (Laplacian variance over bbox)
// ─────────────────────────────────────────────────────────────────────────

export function gradeBlurPixelation(
  processed: ImRgbaBuffer,
  mask: ImSubjectMask,
): ImGradeAxis {
  if (mask.subject_pixel_count === 0 || mask.bbox.w < 4 || mask.bbox.h < 4) {
    return { score: 0, notes: 'Subject too small to assess sharpness.' };
  }
  const { data, width } = processed;
  const { x: bx, y: by, w: bw, h: bh } = mask.bbox;
  let n = 0;
  let sum = 0;
  let sumSq = 0;
  // 4-neighbour Laplacian: L = -4c + N + S + E + W, operating on luminance.
  for (let y = by + 1; y < by + bh - 1; y++) {
    for (let x = bx + 1; x < bx + bw - 1; x++) {
      const i = (y * width + x) * 4;
      // Only measure on subject pixels — background has no inherent detail.
      if (mask.data[y * width + x] !== 1) continue;
      const lum = (p: number) => 0.299 * (data[p] ?? 0) + 0.587 * (data[p + 1] ?? 0) + 0.114 * (data[p + 2] ?? 0);
      const c = lum(i);
      const north = lum(((y - 1) * width + x) * 4);
      const south = lum(((y + 1) * width + x) * 4);
      const east = lum((y * width + (x + 1)) * 4);
      const west = lum((y * width + (x - 1)) * 4);
      const l = -4 * c + north + south + east + west;
      n++;
      sum += l;
      sumSq += l * l;
    }
  }
  if (n < 32) return { score: 0.2, notes: 'Too few subject pixels to assess sharpness.' };
  const mean = sum / n;
  const variance = Math.max(0, sumSq / n - mean * mean);
  // Normalise: variance ≥ 500 is typically a crisp photograph, 50 a soft
  // one, < 20 is upscaled-thumbnail territory.
  const score = Math.max(0, Math.min(1, variance / 500));
  const notes = score < 0.3
    ? `Laplacian variance ${variance.toFixed(1)} — subject appears blurred or upscaled.`
    : undefined;
  return { score, notes };
}

// ─────────────────────────────────────────────────────────────────────────
// Axis 6 — product visibility
// ─────────────────────────────────────────────────────────────────────────

export function gradeProductVisibility(
  processed: ImRgbaBuffer,
  mask: ImSubjectMask,
): ImGradeAxis {
  if (mask.subject_pixel_count === 0) {
    return { score: 0, notes: 'No subject detected.' };
  }
  const { width, height } = processed;
  const frameArea = width * height;
  const bboxArea = mask.bbox.w * mask.bbox.h;
  const coverage = bboxArea / frameArea;

  // Coverage score: 30 %+ is good, 10 % is poor.
  let score: number;
  if (coverage >= 0.3) score = 1.0;
  else if (coverage >= 0.2) score = 0.8;
  else if (coverage >= 0.1) score = 0.55;
  else if (coverage >= 0.05) score = 0.3;
  else score = 0.1;

  // Clipping penalty: subject touching a frame edge costs 0.15 per edge.
  let clippedEdges = 0;
  if (mask.bbox.x === 0) clippedEdges++;
  if (mask.bbox.y === 0) clippedEdges++;
  if (mask.bbox.x + mask.bbox.w >= width) clippedEdges++;
  if (mask.bbox.y + mask.bbox.h >= height) clippedEdges++;
  score = Math.max(0, score - 0.15 * clippedEdges);

  const notes =
    coverage < 0.1
      ? `Subject occupies only ${(coverage * 100).toFixed(1)}% of the frame — consider resizing or re-cropping.`
      : clippedEdges > 0
        ? `Subject touches ${clippedEdges} frame edge(s) — consider recomposing.`
        : undefined;
  return { score, notes };
}
