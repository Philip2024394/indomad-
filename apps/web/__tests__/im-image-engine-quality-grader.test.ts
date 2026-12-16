import { describe, it, expect } from 'vitest';
import {
  gradeImage,
  gradeResolution,
  gradeProductVisibility,
  gradeSubjectCompleteness,
  gradeBackgroundCleanliness,
  buildSubjectMask,
  rollupOverall,
  type ImRgbaBuffer,
} from '@/lib/im-image-engine';

// ─────────────────────────────────────────────────────────────────────────
// Test fixtures — synthetic RGBA buffers built by hand so the grader runs
// against deterministic input without any DOM / sharp dependency.
// ─────────────────────────────────────────────────────────────────────────

function makeBuffer(width: number, height: number, fill: (x: number, y: number) => [number, number, number, number]): ImRgbaBuffer {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const [r, g, b, a] = fill(x, y);
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = a;
    }
  }
  return { data, width, height };
}

/** 200×200 canvas with a centred 100×100 opaque dark subject — simulates a
 *  clean bg-removed product occupying ~25 % of the frame. */
function cleanTransparentSubject(): ImRgbaBuffer {
  return makeBuffer(200, 200, (x, y) => {
    const inSubject = x >= 50 && x < 150 && y >= 50 && y < 150;
    if (inSubject) {
      // Introduce intra-subject variation so Laplacian has something to
      // measure — a flat fill would legitimately score low on blur.
      const v = 40 + ((x * 7 + y * 11) % 40);
      return [v, v, v, 255];
    }
    return [0, 0, 0, 0];
  });
}

/** 200×200 canvas with white bg and a centred 120×120 dark subject. */
function cleanWhiteBgSubject(): ImRgbaBuffer {
  return makeBuffer(200, 200, (x, y) => {
    const inSubject = x >= 40 && x < 160 && y >= 40 && y < 160;
    if (inSubject) {
      const v = 40 + ((x * 7 + y * 11) % 40);
      return [v, v, v, 255];
    }
    return [255, 255, 255, 255];
  });
}

// ─────────────────────────────────────────────────────────────────────────
// gradeResolution
// ─────────────────────────────────────────────────────────────────────────

describe('gradeResolution', () => {
  it('awards a perfect score for 2000+ px short edge', () => {
    const g = gradeResolution({ width: 2400, height: 2000 });
    expect(g.score).toBe(1.0);
    expect(g.notes).toBeUndefined();
  });

  it('flags thumbnail-grade sources (<300 px short edge) with explanatory notes', () => {
    const g = gradeResolution({ width: 200, height: 150 });
    expect(g.score).toBeLessThanOrEqual(0.2);
    expect(g.notes).toBeDefined();
    expect(g.notes!.toLowerCase()).toContain('thumbnail');
  });

  it('gives sub-floor notes even when short edge is 299 px', () => {
    const g = gradeResolution({ width: 600, height: 299 });
    expect(g.notes).toBeDefined();
    expect(g.notes!.toLowerCase()).toContain('thumbnail');
  });

  it('rewards mid-tier sources (800–1199) at 0.65', () => {
    const g = gradeResolution({ width: 1000, height: 900 });
    expect(g.score).toBe(0.65);
  });
});

// ─────────────────────────────────────────────────────────────────────────
// buildSubjectMask
// ─────────────────────────────────────────────────────────────────────────

describe('buildSubjectMask', () => {
  it('identifies alpha-opaque pixels as subject on transparent basis', () => {
    const buf = cleanTransparentSubject();
    const mask = buildSubjectMask({
      processed: buf,
      basis: 'background_removed',
      source_dimensions: { width: 200, height: 200 },
    });
    expect(mask.subject_pixel_count).toBe(100 * 100);
    expect(mask.bbox).toEqual({ x: 50, y: 50, w: 100, h: 100 });
  });

  it('identifies non-near-white pixels as subject on white basis', () => {
    const buf = cleanWhiteBgSubject();
    const mask = buildSubjectMask({
      processed: buf,
      basis: 'white_background',
      source_dimensions: { width: 200, height: 200 },
    });
    expect(mask.subject_pixel_count).toBe(120 * 120);
    expect(mask.bbox).toEqual({ x: 40, y: 40, w: 120, h: 120 });
  });

  it('returns zero-size bbox when there is no subject', () => {
    const buf = makeBuffer(100, 100, () => [255, 255, 255, 255]);
    const mask = buildSubjectMask({
      processed: buf,
      basis: 'white_background',
      source_dimensions: { width: 100, height: 100 },
    });
    expect(mask.subject_pixel_count).toBe(0);
    expect(mask.bbox).toEqual({ x: 0, y: 0, w: 0, h: 0 });
  });
});

// ─────────────────────────────────────────────────────────────────────────
// gradeProductVisibility
// ─────────────────────────────────────────────────────────────────────────

describe('gradeProductVisibility', () => {
  it('awards a perfect score for 30%+ coverage with no edge clipping', () => {
    const buf = cleanWhiteBgSubject(); // 120² / 200² = 36 %
    const mask = buildSubjectMask({
      processed: buf,
      basis: 'white_background',
      source_dimensions: { width: 200, height: 200 },
    });
    const g = gradeProductVisibility(buf, mask);
    expect(g.score).toBe(1.0);
    expect(g.notes).toBeUndefined();
  });

  it('warns when subject occupies less than 10% of the frame', () => {
    // 20×20 subject in 200×200 canvas = 1 %
    const buf = makeBuffer(200, 200, (x, y) => {
      const inSubject = x >= 90 && x < 110 && y >= 90 && y < 110;
      return inSubject ? [20, 20, 20, 255] : [255, 255, 255, 255];
    });
    const mask = buildSubjectMask({
      processed: buf,
      basis: 'white_background',
      source_dimensions: { width: 200, height: 200 },
    });
    const g = gradeProductVisibility(buf, mask);
    expect(g.score).toBeLessThanOrEqual(0.3);
    expect(g.notes).toBeDefined();
    expect(g.notes!.toLowerCase()).toContain('of the frame');
  });

  it('penalises subjects clipped to a frame edge', () => {
    // 120×120 subject hugging top-left corner.
    const buf = makeBuffer(200, 200, (x, y) => {
      const inSubject = x < 120 && y < 120;
      return inSubject ? [20, 20, 20, 255] : [255, 255, 255, 255];
    });
    const mask = buildSubjectMask({
      processed: buf,
      basis: 'white_background',
      source_dimensions: { width: 200, height: 200 },
    });
    const g = gradeProductVisibility(buf, mask);
    // Full coverage would be 1.0; two clipped edges deduct 0.30.
    expect(g.score).toBeCloseTo(0.7, 5);
    expect(g.notes).toBeDefined();
    expect(g.notes!.toLowerCase()).toContain('edge');
  });
});

// ─────────────────────────────────────────────────────────────────────────
// gradeSubjectCompleteness
// ─────────────────────────────────────────────────────────────────────────

describe('gradeSubjectCompleteness', () => {
  it('treats a single contiguous subject as complete', () => {
    const buf = cleanTransparentSubject();
    const mask = buildSubjectMask({
      processed: buf,
      basis: 'background_removed',
      source_dimensions: { width: 200, height: 200 },
    });
    const g = gradeSubjectCompleteness(mask);
    expect(g.score).toBe(1.0);
    expect(g.notes).toBeUndefined();
  });

  it('drops the score when a large island accompanies the dominant subject', () => {
    // Main 100×100 + a second 40×40 island — ~14 % of subject pixels live
    // outside the dominant component, so dominantShare ≈ 0.86.
    const buf = makeBuffer(200, 200, (x, y) => {
      const inMain = x >= 50 && x < 150 && y >= 50 && y < 150;
      const inIsland = x >= 10 && x < 50 && y >= 10 && y < 50;
      if (inMain || inIsland) return [20, 20, 20, 255];
      return [0, 0, 0, 0];
    });
    const mask = buildSubjectMask({
      processed: buf,
      basis: 'background_removed',
      source_dimensions: { width: 200, height: 200 },
    });
    const g = gradeSubjectCompleteness(mask);
    expect(g.score).toBeLessThan(1.0);
    expect(g.score).toBeGreaterThanOrEqual(0.5);
  });

  it('returns a zero score when no subject pixels are present', () => {
    const mask = buildSubjectMask({
      processed: makeBuffer(50, 50, () => [0, 0, 0, 0]),
      basis: 'background_removed',
      source_dimensions: { width: 50, height: 50 },
    });
    const g = gradeSubjectCompleteness(mask);
    expect(g.score).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────
// gradeBackgroundCleanliness
// ─────────────────────────────────────────────────────────────────────────

describe('gradeBackgroundCleanliness', () => {
  it('rewards a fully transparent background on transparent basis', () => {
    const buf = cleanTransparentSubject();
    const mask = buildSubjectMask({
      processed: buf,
      basis: 'background_removed',
      source_dimensions: { width: 200, height: 200 },
    });
    const g = gradeBackgroundCleanliness(buf, mask, 'background_removed');
    expect(g.score).toBe(1.0);
  });

  it('penalises partially-opaque residue on transparent basis', () => {
    // Centered subject + a 20 % semi-opaque bg fill — halo everywhere.
    const buf = makeBuffer(100, 100, (x, y) => {
      const inSubject = x >= 40 && x < 60 && y >= 40 && y < 60;
      if (inSubject) return [20, 20, 20, 255];
      return [120, 120, 120, 60]; // partial alpha
    });
    const mask = buildSubjectMask({
      processed: buf,
      basis: 'background_removed',
      source_dimensions: { width: 100, height: 100 },
    });
    const g = gradeBackgroundCleanliness(buf, mask, 'background_removed');
    expect(g.score).toBeLessThan(0.3);
    expect(g.notes).toBeDefined();
  });

  it('rewards a clean white frame edge on white-background basis', () => {
    const buf = cleanWhiteBgSubject();
    const mask = buildSubjectMask({
      processed: buf,
      basis: 'white_background',
      source_dimensions: { width: 200, height: 200 },
    });
    const g = gradeBackgroundCleanliness(buf, mask, 'white_background');
    expect(g.score).toBe(1.0);
  });
});

// ─────────────────────────────────────────────────────────────────────────
// gradeImage + rollupOverall — honesty rules
// ─────────────────────────────────────────────────────────────────────────

describe('gradeImage rollup', () => {
  it('caps overall at `low` when the source is thumbnail-grade, even if every other axis is strong', () => {
    // Beautiful cut-out against 100×100 source — resolution score is 0.05.
    // Mandate §C: presentation never upgrades source quality.
    const buf = cleanTransparentSubject();
    const grade = gradeImage({
      processed: buf,
      basis: 'background_removed',
      source_dimensions: { width: 100, height: 100 },
    });
    expect(grade.resolution.score).toBeLessThan(0.3);
    // Overall must be either `low` or `review_required` — NEVER high/medium.
    expect(['low', 'review_required']).toContain(grade.overall);
  });

  it('routes an image with any axis below 0.25 to review_required', () => {
    const axes = [
      { score: 0.9 },
      { score: 0.9 },
      { score: 0.2 }, // tripwire
      { score: 0.9 },
      { score: 0.8 },
      { score: 0.8 },
    ];
    expect(rollupOverall(axes, { score: 0.9 })).toBe('review_required');
  });

  it('awards `high` only when mean >= 0.8 AND resolution >= 0.7', () => {
    const axes = [
      { score: 0.9 }, // resolution
      { score: 0.9 },
      { score: 0.9 },
      { score: 0.8 },
      { score: 0.8 },
      { score: 0.8 },
    ];
    expect(rollupOverall(axes, axes[0]!)).toBe('high');
  });

  it('prevents `high` on mediocre resolution (0.65) even with a high mean', () => {
    const axes = [
      { score: 0.65 }, // resolution — just below 0.7 ceiling
      { score: 1.0 },
      { score: 1.0 },
      { score: 1.0 },
      { score: 1.0 },
      { score: 1.0 },
    ];
    expect(rollupOverall(axes, axes[0]!)).toBe('medium');
  });
});
