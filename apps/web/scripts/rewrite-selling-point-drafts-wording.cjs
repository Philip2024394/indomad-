// scripts/rewrite-selling-point-drafts-wording.cjs
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — SELLING-POINT WORDING CLEAN-UP.
//
// Re-wording pass for existing `selling_points_draft` entries. Uses the
// central English display-name map at
//   apps/web/data/im-display-name-map.json
// to replace awkward Indonesian / slug-shaped phrasings
// (e.g. "72 varian options", "clothing mens") with natural English.
//
// Honesty invariants (enforced by this script):
//   - Source values on each product are NEVER mutated. The sealed
//     `category_slug` lives on the mock catalogue and is not touched.
//     The attested `variants.label` / `variants_matrix.axes[].label_*`
//     fields on each override are not touched. Only the English prose
//     of a pending bullet is rewritten.
//   - Only `status: 'pending'` drafts are considered. Approved,
//     rejected, or edited drafts keep their text verbatim — HQ verdict
//     is final.
//   - Public `selling_points` is not touched.
//   - When an axis label is in the `variant_axis_manual_review` list
//     (e.g. "adidas" recorded as a variant axis) OR has no mapping,
//     we flag it as needing manual translation rather than inventing
//     a word for it. The bullet falls back to the neutral noun
//     "variant" so it still reads naturally while the admin reviews.
//   - When a category label can't be mapped back to a known slug,
//     we title-case it and record it in the residual report.
// ─────────────────────────────────────────────────────────────────────────
//
// Invocation (NO dev server required — pure file transformation):
//   node apps/web/scripts/rewrite-selling-point-drafts-wording.cjs
//
// Writes:
//   - apps/web/data/hq-product-overrides.json        (mutated bullets)
//   - apps/web/data/hq-product-audit.log.json        (appended entries)
//   - apps/web/data/im-display-name-residuals.json   (residual report)

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OVERRIDES_PATH = path.join(ROOT, 'data', 'hq-product-overrides.json');
const AUDIT_PATH = path.join(ROOT, 'data', 'hq-product-audit.log.json');
const MAP_PATH = path.join(ROOT, 'data', 'im-display-name-map.json');
const RESIDUAL_PATH = path.join(ROOT, 'data', 'im-display-name-residuals.json');

// ──────────────────────────────────────────────────────────────────────
// IO helpers (atomic writes so an interrupted run leaves no half-written
// JSON on disk).
// ──────────────────────────────────────────────────────────────────────
function readJson(p, fallback) {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return fallback;
  }
}
function writeJsonAtomic(p, data) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, p);
}

// ──────────────────────────────────────────────────────────────────────
// Display-name map accessors (mirrors the TS module at
// apps/web/src/lib/im-cart/display-name-map.ts — both consume the same
// JSON source of truth).
// ──────────────────────────────────────────────────────────────────────
const MAP = readJson(MAP_PATH, null);
if (!MAP || !MAP.variant_axes || !MAP.category_slugs) {
  console.error(`[rewrite] display-name map missing or malformed at ${MAP_PATH}`);
  process.exit(1);
}

function translateVariantAxis(label) {
  if (!label) return null;
  const key = String(label).trim().toLowerCase();
  if (!key) return null;
  if (MAP.variant_axis_manual_review && MAP.variant_axis_manual_review[key]) return null;
  return MAP.variant_axes[key] || null;
}
function isVariantAxisManualReview(label) {
  if (!label) return false;
  const key = String(label).trim().toLowerCase();
  if (!key) return false;
  return Boolean(MAP.variant_axis_manual_review && MAP.variant_axis_manual_review[key]);
}
function translateCategorySlug(slug) {
  if (!slug) return null;
  const key = String(slug).trim().toLowerCase();
  return MAP.category_slugs[key] || null;
}

// ──────────────────────────────────────────────────────────────────────
// Per-bullet rewriters. Each parses the known generator output shape
// out of the bullet text, re-derives the attested label/slug, looks it
// up in the new map, and returns `{ text, residual }` — or `null` if
// the bullet shape doesn't match.
// ──────────────────────────────────────────────────────────────────────

/**
 * Old generator shape:
 *   `Offered in <N> <axis-label-lowercased> options as listed on the product page.`
 * The <axis-label-lowercased> is the attested axis label (from
 * `variants.label` or `variants_matrix.axes[0].label_customer/source`)
 * lowercased by the generator before interpolation.
 */
function rewriteVariantsBullet(bullet) {
  if (!bullet || typeof bullet.text !== 'string') return null;
  const m = bullet.text.match(
    /^Offered in (\d+) (.+?) options as listed on the product page\.$/,
  );
  if (!m) return null;
  const count = m[1];
  const srcLabel = m[2];
  const residual = [];
  let englishAxis = translateVariantAxis(srcLabel);
  if (!englishAxis) {
    if (isVariantAxisManualReview(srcLabel)) {
      residual.push({ kind: 'variant_axis_manual_review', label: srcLabel });
    } else {
      residual.push({ kind: 'variant_axis_unmapped', label: srcLabel });
    }
    englishAxis = 'variant';
  }
  const text = `Offered in ${count} ${englishAxis} options as listed on the product page.`;
  return { text, residual };
}

/**
 * Old generator shape:
 *   `Listed as a <category-label> on the IndoniseaMade catalogue.`
 * where <category-label> was either a value from the old CATEGORY_DISPLAY
 * map (e.g. "furniture piece") or the raw slug with hyphens replaced
 * by spaces (e.g. "clothing mens"). We slugify the embedded phrase and
 * look it up in the new map; if that misses we also try the phrase's
 * exact lowercased form so the old CATEGORY_DISPLAY values like
 * "furniture-piece" match.
 */
function rewriteCategoryBullet(bullet) {
  if (!bullet || typeof bullet.text !== 'string') return null;
  const m = bullet.text.match(
    /^Listed as an? (.+?) on the IndoniseaMade catalogue\.$/,
  );
  if (!m) return null;
  const phrase = m[1].trim();
  const hyphenSlug = phrase.toLowerCase().replace(/\s+/g, '-');
  const residual = [];
  let english = translateCategorySlug(hyphenSlug);
  if (!english) {
    // Also try the phrase lower-cased with no transformation, in case
    // it was already a display value that happens to match a key in
    // the new map (defensive — unlikely to hit).
    english = translateCategorySlug(phrase.toLowerCase());
  }
  if (!english) {
    residual.push({ kind: 'category_label_unmapped', label: phrase });
    english = phrase
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  const article = /^[AEIOU]/i.test(english) ? 'an' : 'a';
  const text = `Listed as ${article} ${english} on the IndoniseaMade catalogue.`;
  return { text, residual };
}

const REWRITERS = [rewriteVariantsBullet, rewriteCategoryBullet];

// ──────────────────────────────────────────────────────────────────────
// Main.
// ──────────────────────────────────────────────────────────────────────
function main() {
  const now = new Date().toISOString();
  const updatedBy = 'rewrite-selling-point-drafts-wording-2026-12-15';

  const overrides = readJson(OVERRIDES_PATH, null);
  if (!overrides || typeof overrides !== 'object') {
    console.error(`[rewrite] overrides missing at ${OVERRIDES_PATH}`);
    process.exit(1);
  }

  const auditEntries = [];
  const stats = {
    products_scanned: 0,
    products_with_drafts: 0,
    products_mutated: 0,
    bullets_scanned_pending: 0,
    bullets_rewritten: 0,
    bullets_preserved_non_pending: 0,
    bullets_unchanged: 0,
  };
  // Dedupe residual labels so the report is concise.
  const residuals = {
    variant_axis_manual_review: new Map(),
    variant_axis_unmapped: new Map(),
    category_label_unmapped: new Map(),
  };
  function noteResidual(product_id, r) {
    const bucket = residuals[r.kind];
    if (!bucket) return;
    const key = r.label;
    const prev = bucket.get(key);
    if (prev) prev.product_ids.add(product_id);
    else bucket.set(key, { label: r.label, product_ids: new Set([product_id]) });
  }

  for (const [productId, ov] of Object.entries(overrides)) {
    stats.products_scanned += 1;
    if (!ov || !Array.isArray(ov.selling_points_draft) || ov.selling_points_draft.length === 0) {
      continue;
    }
    stats.products_with_drafts += 1;

    let anyChanged = false;
    const beforeSnapshot = JSON.parse(JSON.stringify(ov.selling_points_draft));
    const nextDrafts = ov.selling_points_draft.map((bullet) => {
      // Preserve non-pending drafts verbatim — HQ verdict is final.
      if (!bullet || bullet.status !== 'pending') {
        stats.bullets_preserved_non_pending += 1;
        return bullet;
      }
      stats.bullets_scanned_pending += 1;
      for (const rewriter of REWRITERS) {
        const result = rewriter(bullet);
        if (!result) continue;
        for (const r of result.residual || []) noteResidual(productId, r);
        if (result.text !== bullet.text) {
          stats.bullets_rewritten += 1;
          anyChanged = true;
          return { ...bullet, text: result.text };
        }
        // Shape matched but text happens to already be fine.
        stats.bullets_unchanged += 1;
        return bullet;
      }
      stats.bullets_unchanged += 1;
      return bullet;
    });

    if (anyChanged) {
      stats.products_mutated += 1;
      overrides[productId] = {
        ...ov,
        selling_points_draft: nextDrafts,
        updated_by: updatedBy,
        updated_at: now,
      };
      auditEntries.push({
        product_id: productId,
        field_path: 'selling_points_draft',
        before: beforeSnapshot,
        after: nextDrafts,
        updated_by: updatedBy,
        updated_at: now,
        note: 'Wording clean-up using im-display-name-map — no source values mutated.',
      });
    }
  }

  writeJsonAtomic(OVERRIDES_PATH, overrides);
  if (auditEntries.length) {
    const existing = readJson(AUDIT_PATH, []);
    const next = Array.isArray(existing) ? existing.concat(auditEntries) : auditEntries;
    writeJsonAtomic(AUDIT_PATH, next);
  }

  // ─── Report ────────────────────────────────────────────────────────
  console.log('');
  console.log('[rewrite-selling-point-drafts-wording] DONE');
  console.log(`  Products scanned:                     ${stats.products_scanned}`);
  console.log(`  Products with selling_points_draft:   ${stats.products_with_drafts}`);
  console.log(`  Products mutated:                     ${stats.products_mutated}`);
  console.log(`  Pending bullets scanned:              ${stats.bullets_scanned_pending}`);
  console.log(`  Bullets rewritten:                    ${stats.bullets_rewritten}`);
  console.log(`  Pending bullets unchanged:            ${stats.bullets_unchanged}`);
  console.log(`  Non-pending bullets preserved:        ${stats.bullets_preserved_non_pending}`);
  console.log(`  Audit entries appended:               ${auditEntries.length}`);
  console.log('');
  console.log('[rewrite-selling-point-drafts-wording] Residuals needing manual translation:');
  const residualReport = {};
  for (const [kind, bucket] of Object.entries(residuals)) {
    const rows = Array.from(bucket.values()).map((r) => ({
      label: r.label,
      product_count: r.product_ids.size,
      example_product_ids: Array.from(r.product_ids).slice(0, 3),
    }));
    residualReport[kind] = rows;
    console.log(`  ${kind}: ${rows.length}`);
    for (const row of rows) {
      console.log(
        `    - "${row.label}"  (× ${row.product_count}; e.g. ${row.example_product_ids.join(', ')})`,
      );
    }
  }
  writeJsonAtomic(RESIDUAL_PATH, {
    generated_at: now,
    generated_by: updatedBy,
    stats,
    residuals: residualReport,
  });
  console.log('');
  console.log(`  Structured residual report: ${path.relative(ROOT, RESIDUAL_PATH)}`);
}

try {
  main();
} catch (err) {
  console.error('[rewrite-selling-point-drafts-wording] FAILED:', err);
  process.exit(1);
}
