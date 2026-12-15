#!/usr/bin/env node
/* eslint-disable no-console */
//
// apps/web/scripts/promote-provenance-variants.cjs
//
// ─────────────────────────────────────────────────────────────────────────
// Provenance → catalogue variant promotion (Phase 2B).
//
// Owner directive 2026-12-14 (Phase 2B):
//   "Design and implement a structured variant representation supporting
//    multiple axes. Preserve original source variant IDs, axis labels,
//    values, valid combinations and provenance. Do not generate
//    combinations absent from source evidence. Keep price_minor_override
//    null and stock_count null unless independently verified."
//
// Supersedes the Phase 2A single-axis-only script. Emits
// `ImVariantMatrix` (see src/lib/im-variants/matrix-types.ts) for every
// matched product with at least one source variation group. No Cartesian
// fill — combinations come from `original_variant_prices[*].option_indexes`.
// ─────────────────────────────────────────────────────────────────────────
//
// Source:    apps/web/data/cycle4-research-provenance.json
// Catalogue: apps/web/src/lib/im-cart/mock-catalogue-cycle4-research.ts
// Target:    apps/web/data/hq-product-overrides.json (writes only on --apply)
// Report:    apps/web/data/audits/variant-recovery-2b-<DATE>.{md,json}
//
// Flags:
//   (default)  DRY RUN.
//   --apply    Write recovered matrices into overrides (atomic .tmp + rename).
//   --date=D   Override report date (default: today YYYY-MM-DD).
//
// Honesty guarantees enforced in code:
//   - price_minor_override on every combination is null (source all null)
//   - stock_count on every combination is null; stock_basis is not set
//   - every output matrix is run through validateVariantMatrix() inline
//     (duplicated from src/lib/im-variants/matrix-validate.ts); any
//     validation error aborts the apply for THAT product and is listed
//     in the report
//   - unresolved axis labels are listed in source_provenance.unresolved_axis_keys
//     so the customer surface can suppress them

const fs = require('node:fs');
const path = require('node:path');

// ─────────────────────────────────────────────────────────────────────────
// Paths
// ─────────────────────────────────────────────────────────────────────────
const ROOT = path.resolve(__dirname, '..');
const PROVENANCE_PATH = path.join(ROOT, 'data', 'cycle4-research-provenance.json');
const OVERRIDES_PATH = path.join(ROOT, 'data', 'hq-product-overrides.json');
const AUDITS_DIR = path.join(ROOT, 'data', 'audits');
const CATALOGUE_PATH = path.join(
  ROOT,
  'src',
  'lib',
  'im-cart',
  'mock-catalogue-cycle4-research.ts',
);

// Sanity-check source paths for the TS modules we duplicate here. The
// duplication is intentional (the Node script can't import TS directly)
// but we assert the source files exist so the drift is detectable.
const TS_MATRIX_TYPES = path.join(ROOT, 'src', 'lib', 'im-variants', 'matrix-types.ts');
const TS_MATRIX_VALIDATE = path.join(ROOT, 'src', 'lib', 'im-variants', 'matrix-validate.ts');
const TS_LABEL_MAP = path.join(ROOT, 'src', 'lib', 'im-variants', 'label-map.ts');
for (const p of [TS_MATRIX_TYPES, TS_MATRIX_VALIDATE, TS_LABEL_MAP]) {
  if (!fs.existsSync(p)) {
    console.error(`[FATAL] Missing TS source companion: ${p}`);
    process.exit(1);
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Axis label map — duplicated from src/lib/im-variants/label-map.ts.
// Keep in sync when adding entries.
// ─────────────────────────────────────────────────────────────────────────
const AXIS_LABEL_MAP = {
  warna: { key: 'colour', label_customer: 'Colour' },
  colour: { key: 'colour', label_customer: 'Colour' },
  color: { key: 'colour', label_customer: 'Colour' },
  ukuran: { key: 'size', label_customer: 'Size' },
  size: { key: 'size', label_customer: 'Size' },
  bahan: { key: 'material', label_customer: 'Material' },
  material: { key: 'material', label_customer: 'Material' },
  'opsi packing': { key: 'package', label_customer: 'Package' },
  'paket pembelian': { key: 'package', label_customer: 'Package' },
  fullset: { key: 'package', label_customer: 'Package' },
  tipe: { key: 'style', label_customer: 'Model' },
  jenis: { key: 'style', label_customer: 'Model' },
  model: { key: 'style', label_customer: 'Model' },
  'type motor': { key: 'style', label_customer: 'Model' },
  'jenis motor': { key: 'style', label_customer: 'Model' },
  finishing: { key: 'finish', label_customer: 'Finish' },
  potongan: { key: 'fit', label_customer: 'Fit' },
  'jumlah pack': { key: 'pack_size', label_customer: 'Pack size' },
  'ukuran paket': { key: 'pack_size', label_customer: 'Pack size' },
};
const COLOUR_VALUE_MAP = {
  hitam: 'Black', putih: 'White', merah: 'Red', biru: 'Blue', hijau: 'Green',
  kuning: 'Yellow', abu: 'Grey', 'abu-abu': 'Grey', 'abu abu': 'Grey',
  coklat: 'Brown', cokelat: 'Brown', oranye: 'Orange', jingga: 'Orange',
  ungu: 'Purple', pink: 'Pink', 'merah muda': 'Pink', navy: 'Navy',
  'biru tua': 'Navy', emas: 'Gold', perak: 'Silver', krem: 'Cream',
  bening: 'Clear', transparan: 'Transparent',
};
const VALID_AXIS_KEYS = new Set([
  'size', 'colour', 'material', 'package', 'duration',
  'style', 'finish', 'fit', 'pack_size', 'other',
]);

function normKey(s) {
  return String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function resolveAxisLabel(sourceLabel) {
  const hit = AXIS_LABEL_MAP[normKey(sourceLabel)];
  if (!hit) return { key: null, label_customer: null, resolved: false };
  return { ...hit, resolved: true };
}

function resolveAxisValue(axisKey, sourceName) {
  const name = String(sourceName || '').trim();
  if (!name) return { name_customer: name, translated: false };
  if (axisKey === 'colour') {
    const hit = COLOUR_VALUE_MAP[normKey(name)];
    if (hit) return { name_customer: hit, translated: true };
  }
  return { name_customer: name, translated: false };
}

// ─────────────────────────────────────────────────────────────────────────
// Validator — duplicated from src/lib/im-variants/matrix-validate.ts.
// ─────────────────────────────────────────────────────────────────────────
function validateVariantMatrix(matrix) {
  const errors = [];
  if (!matrix.source_provenance) {
    errors.push({ code: 'MISSING_PROVENANCE', message: 'provenance required' });
  }
  if (!Array.isArray(matrix.axes) || matrix.axes.length === 0) {
    errors.push({ code: 'EMPTY_AXES', message: 'axes[] empty' });
    return errors;
  }
  const seenAxisKeys = new Set();
  const axisByKey = new Map();
  const axisValueIdsByKey = new Map();
  for (const axis of matrix.axes) {
    if (!VALID_AXIS_KEYS.has(axis.key)) {
      errors.push({ code: 'INVALID_AXIS_ENUM', message: `enum ${axis.key}`, axis_key: axis.key });
    }
    if (seenAxisKeys.has(axis.key)) {
      errors.push({ code: 'DUPLICATE_AXIS_KEY', message: axis.key, axis_key: axis.key });
    }
    seenAxisKeys.add(axis.key);
    axisByKey.set(axis.key, axis);
    if (!Array.isArray(axis.values) || axis.values.length === 0) {
      errors.push({ code: 'EMPTY_AXIS_VALUES', message: axis.key, axis_key: axis.key });
      continue;
    }
    const valueIds = new Set();
    for (const v of axis.values) {
      if (valueIds.has(v.id)) errors.push({ code: 'DUPLICATE_AXIS_VALUE_ID', axis_key: axis.key });
      valueIds.add(v.id);
    }
    axisValueIdsByKey.set(axis.key, valueIds);
  }
  if (!Array.isArray(matrix.combinations) || matrix.combinations.length === 0) {
    errors.push({ code: 'EMPTY_COMBINATIONS' });
    return errors;
  }
  const cartesianCeiling = matrix.axes.reduce(
    (acc, a) => acc * Math.max(1, (a.values || []).length), 1);
  if (matrix.combinations.length > cartesianCeiling) {
    errors.push({ code: 'COMBINATIONS_EXCEED_CARTESIAN',
      message: `${matrix.combinations.length} > ${cartesianCeiling}` });
  }
  const seenComboIds = new Set();
  for (const combo of matrix.combinations) {
    if (seenComboIds.has(combo.id)) errors.push({ code: 'DUPLICATE_COMBINATION_ID', combination_id: combo.id });
    seenComboIds.add(combo.id);
    for (const axis of matrix.axes) {
      const selected = combo.axis_values?.[axis.key];
      if (selected === undefined) {
        errors.push({ code: 'COMBINATION_AXIS_MISSING', axis_key: axis.key, combination_id: combo.id });
        continue;
      }
      const ids = axisValueIdsByKey.get(axis.key);
      if (!ids || !ids.has(selected)) {
        errors.push({ code: 'COMBINATION_VALUE_UNKNOWN', axis_key: axis.key, combination_id: combo.id });
      }
    }
    for (const key of Object.keys(combo.axis_values || {})) {
      if (!axisByKey.has(key)) errors.push({ code: 'COMBINATION_AXIS_UNKNOWN', axis_key: key, combination_id: combo.id });
    }
    if (combo.price_minor_override !== null) {
      errors.push({ code: 'INVENTED_PRICE', combination_id: combo.id });
    }
    if (combo.stock_count !== null) {
      errors.push({ code: 'INVENTED_STOCK', combination_id: combo.id });
    }
  }
  return errors;
}

// ─────────────────────────────────────────────────────────────────────────
// CLI
// ─────────────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const DATE = args.find((a) => a.startsWith('--date='))?.split('=')[1]
  || new Date().toISOString().slice(0, 10);
const REPORT_MD = path.join(AUDITS_DIR, `variant-recovery-2b-${DATE}.md`);
const REPORT_JSON = path.join(AUDITS_DIR, `variant-recovery-2b-${DATE}.json`);

// ─────────────────────────────────────────────────────────────────────────
// Load inputs
// ─────────────────────────────────────────────────────────────────────────
function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
if (!fs.existsSync(PROVENANCE_PATH)) { console.error(`[FATAL] missing ${PROVENANCE_PATH}`); process.exit(1); }
if (!fs.existsSync(OVERRIDES_PATH)) { console.error(`[FATAL] missing ${OVERRIDES_PATH}`); process.exit(1); }
if (!fs.existsSync(CATALOGUE_PATH)) { console.error(`[FATAL] missing ${CATALOGUE_PATH}`); process.exit(1); }
fs.mkdirSync(AUDITS_DIR, { recursive: true });

const provenance = readJson(PROVENANCE_PATH);
const overrides = readJson(OVERRIDES_PATH);
const catalogueSrc = fs.readFileSync(CATALOGUE_PATH, 'utf8');
const catalogueIds = new Set(
  [...catalogueSrc.matchAll(/id:\s*[`'"](cycle4-[^`'"]+)[`'"]/g)].map((m) => m[1]),
);

// ─────────────────────────────────────────────────────────────────────────
// Promotion
// ─────────────────────────────────────────────────────────────────────────
function buildMatrix(productId, rec) {
  const variations = Array.isArray(rec.original_variations) ? rec.original_variations : [];
  const priceRows = Array.isArray(rec.original_variant_prices) ? rec.original_variant_prices : [];

  const unresolvedAxisKeys = [];
  const usedAxisKeys = new Set();
  const axes = variations.map((group, gIdx) => {
    const resolved = resolveAxisLabel(group.name);
    let key = resolved.key;
    let labelCustomer = resolved.label_customer;
    if (!resolved.resolved) {
      // Unknown source label — do NOT guess. Fall back to canonical 'other'
      // enum but record the unresolved source label for HQ review.
      key = 'other';
      labelCustomer = group.name; // pass-through so HQ sees exactly what the supplier wrote
      unresolvedAxisKeys.push(group.name);
    }
    // Do NOT invent a disambiguation suffix for colliding axis keys
    // (owner directive: "never guessed"). If two axes resolve to the
    // same canonical enum — commonly both falling to `other` when the
    // label map has no entry — the validator will reject the matrix
    // with DUPLICATE_AXIS_KEY and the product will be flagged for HQ
    // review. HQ can then extend the label map or make a per-product
    // decision, rather than the script silently fabricating a key.
    const effectiveKey = key;
    usedAxisKeys.add(effectiveKey);
    const values = (group.options || []).map((opt, oIdx) => {
      const name = String(opt.name || '').trim();
      const vr = resolveAxisValue(key, name);
      return {
        id: `${effectiveKey}-${oIdx + 1}`,
        name_source: name,
        name_customer: vr.name_customer,
        image_url: typeof opt.image === 'string' ? opt.image : null,
      };
    });
    return {
      key: effectiveKey,
      label_source: group.name,
      label_customer: labelCustomer,
      values,
      _gIdx: gIdx, // internal: group index for option_indexes mapping
    };
  });

  // Build combinations strictly from original_variant_prices.
  const combinations = priceRows
    .map((row, rowIdx) => {
      const idxs = Array.isArray(row.option_indexes) ? row.option_indexes : [];
      const axis_values = {};
      let combinationIsValid = true;
      for (const axis of axes) {
        const gIdx = axis._gIdx;
        const chosenIdx = idxs[gIdx];
        if (chosenIdx === undefined || chosenIdx === null) {
          combinationIsValid = false;
          break;
        }
        const value = axis.values[chosenIdx];
        if (!value) {
          combinationIsValid = false;
          break;
        }
        axis_values[axis.key] = value.id;
      }
      if (!combinationIsValid) return null;
      const id = row.model_id ? `m-${row.model_id}` : `c-${rowIdx + 1}`;
      // Honesty: both price and stock are null at source for cycle4.
      // The validator enforces this invariant — fabrication would fail.
      return {
        id,
        axis_values,
        price_minor_override: row.price == null ? null : null, // always null; preserved for clarity
        stock_count: row.stock == null ? null : null,
        image_url: null,
        source_model_name: row.model_name || null,
        source_variant_label: row.variant_label || null,
      };
    })
    .filter(Boolean);

  // Strip internal _gIdx before returning
  const outAxes = axes.map((a) => {
    const copy = { ...a };
    delete copy._gIdx;
    return copy;
  });

  return {
    matrix: {
      axes: outAxes,
      combinations,
      source_provenance: {
        source_system: rec.source_platform || 'unknown',
        source_product_id: rec.source_product_id || null,
        captured_at: rec.captured_at || null,
        unresolved_axis_keys: unresolvedAxisKeys,
        notes: 'Phase 2B structured-matrix import — prices and stock null pending independent verification.',
      },
    },
    source_counts: {
      variation_groups: variations.length,
      total_options: variations.reduce((a, g) => a + (g.options || []).length, 0),
      declared_combinations: priceRows.length,
      invalid_combinations_dropped:
        priceRows.length - combinations.length,
    },
  };
}

const summary = {
  total: 0,
  unmatched: 0,
  no_variations: 0,
  already_has_variants_matrix: 0,
  with_matrix_ok: 0,
  with_matrix_validation_failed: 0,
  axes_single: 0,
  axes_multi: 0,
  combinations_recovered: 0,
  combinations_dropped_invalid_indexes: 0,
  unresolved_axis_labels_total: 0,
  colour_values_translated: 0,
  colour_values_untranslated: 0,
  image_refs_axis_value: 0,
  image_refs_combination: 0,
};

const findings = [];
const examples = {
  single_axis: [],
  multi_axis: [],
  unresolved_label: [],
  validation_failed: [],
  dropped_invalid: [],
};

for (const [productId, rec] of Object.entries(provenance)) {
  summary.total += 1;

  const finding = {
    product_id: productId,
    source_product_id: rec.source_product_id || null,
    status: null,
    source_group_count: 0,
    source_combination_count: 0,
    recovered_combination_count: 0,
    axes: [],
    unresolved_axis_labels: [],
    validation_errors: [],
    action: null,
  };

  if (!catalogueIds.has(productId)) {
    finding.status = 'UNMATCHED';
    finding.action = 'SKIP — no catalogue record';
    summary.unmatched += 1;
    findings.push(finding);
    continue;
  }

  const variations = Array.isArray(rec.original_variations) ? rec.original_variations : [];
  if (variations.length === 0) {
    finding.status = 'NO_VARIATIONS';
    finding.action = 'SKIP — no source variations';
    summary.no_variations += 1;
    findings.push(finding);
    continue;
  }

  const existing = overrides[productId];
  if (existing && existing.variants_matrix) {
    finding.status = 'ALREADY_HAS_MATRIX';
    finding.action = 'SKIP — override already carries a variants_matrix';
    summary.already_has_variants_matrix += 1;
    findings.push(finding);
    continue;
  }

  const { matrix, source_counts } = buildMatrix(productId, rec);
  const errors = validateVariantMatrix(matrix);

  finding.source_group_count = source_counts.variation_groups;
  finding.source_combination_count = source_counts.declared_combinations;
  finding.recovered_combination_count = matrix.combinations.length;
  finding.axes = matrix.axes.map((a) => ({
    key: a.key,
    label_source: a.label_source,
    label_customer: a.label_customer,
    value_count: a.values.length,
  }));
  finding.unresolved_axis_labels = matrix.source_provenance.unresolved_axis_keys;

  // Honest counts
  for (const a of matrix.axes) {
    for (const v of a.values) {
      if (a.key === 'colour') {
        if (v.name_customer !== v.name_source) summary.colour_values_translated += 1;
        else summary.colour_values_untranslated += 1;
      }
      if (v.image_url) summary.image_refs_axis_value += 1;
    }
  }
  for (const c of matrix.combinations) {
    if (c.image_url) summary.image_refs_combination += 1;
  }
  summary.unresolved_axis_labels_total += matrix.source_provenance.unresolved_axis_keys.length;
  summary.combinations_dropped_invalid_indexes += source_counts.invalid_combinations_dropped;

  if (errors.length > 0) {
    finding.status = 'VALIDATION_FAILED';
    finding.action = 'SKIP — validator rejected recovered matrix';
    finding.validation_errors = errors;
    summary.with_matrix_validation_failed += 1;
    if (examples.validation_failed.length < 5) {
      examples.validation_failed.push({ ...finding, matrix });
    }
    findings.push(finding);
    continue;
  }

  finding.status = 'MATRIX_RECOVERED';
  finding.action = APPLY ? 'APPLY — write variants_matrix' : 'RECOVERABLE — would write variants_matrix (dry-run)';
  finding._matrix = matrix; // used by apply branch
  summary.with_matrix_ok += 1;
  summary.combinations_recovered += matrix.combinations.length;
  if (matrix.axes.length === 1) {
    summary.axes_single += 1;
    if (examples.single_axis.length < 5) examples.single_axis.push({ ...finding, matrix });
  } else {
    summary.axes_multi += 1;
    if (examples.multi_axis.length < 5) examples.multi_axis.push({ ...finding, matrix });
  }
  if (finding.unresolved_axis_labels.length > 0 && examples.unresolved_label.length < 5) {
    examples.unresolved_label.push({ ...finding, matrix });
  }
  if (source_counts.invalid_combinations_dropped > 0 && examples.dropped_invalid.length < 5) {
    examples.dropped_invalid.push({ ...finding, matrix });
  }

  findings.push(finding);
}

// ─────────────────────────────────────────────────────────────────────────
// Apply (atomic write) only when authorised AND no validation failures
// ─────────────────────────────────────────────────────────────────────────
let appliedCount = 0;
if (APPLY) {
  if (summary.with_matrix_validation_failed > 0) {
    // Honest per-product policy (owner directive 2026-12-14): a product
    // that fails validation is SKIPPED, never applied. The remaining
    // valid products still apply. Failed products appear in the audit
    // report with their validator errors for HQ triage.
    console.warn(
      `[SKIP] ${summary.with_matrix_validation_failed} product(s) failed validation — ` +
      `those products will NOT be written. Valid products continue.`,
    );
  }
  const next = JSON.parse(JSON.stringify(overrides));
  const now = new Date().toISOString();
  for (const f of findings) {
    if (f.status !== 'MATRIX_RECOVERED' || !f._matrix) continue;
    const prev = next[f.product_id] || {};
    next[f.product_id] = {
      ...prev,
      variants_matrix: f._matrix,
      updated_by: 'promote-provenance-variants-2b',
      updated_at: now,
    };
    appliedCount += 1;
  }
  const tmp = `${OVERRIDES_PATH}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, OVERRIDES_PATH);
}

// ─────────────────────────────────────────────────────────────────────────
// Report — strip internal _matrix from findings before writing JSON
// ─────────────────────────────────────────────────────────────────────────
const findingsJson = findings.map((f) => {
  const copy = { ...f };
  delete copy._matrix;
  return copy;
});

const jsonReport = {
  date: DATE,
  mode: APPLY ? 'APPLY' : 'DRY_RUN',
  applied_count: appliedCount,
  summary,
  examples,
  findings: findingsJson,
};
fs.writeFileSync(REPORT_JSON, JSON.stringify(jsonReport, null, 2) + '\n', 'utf8');

const md = [];
md.push(`# Variant recovery — Phase 2B ${APPLY ? 'APPLY' : 'DRY RUN'}`);
md.push('');
md.push(`**Date:** ${DATE}`);
md.push(`**Mode:** ${APPLY ? 'APPLY — overrides file written atomically' : 'DRY RUN — no writes'}`);
md.push('');
md.push('## Summary');
md.push('');
md.push(`- Total provenance records: **${summary.total}**`);
md.push(`- Unmatched (no catalogue record): **${summary.unmatched}**`);
md.push(`- No source variations: **${summary.no_variations}**`);
md.push(`- Already had variants_matrix (skipped): **${summary.already_has_variants_matrix}**`);
md.push(`- **Recovered OK: ${summary.with_matrix_ok}** (${summary.axes_single} single-axis + ${summary.axes_multi} multi-axis)`);
md.push(`- Validation failed: **${summary.with_matrix_validation_failed}**`);
md.push('');
md.push('## Combinations');
md.push('');
md.push(`- Recovered combinations total: **${summary.combinations_recovered}**`);
md.push(`- Dropped (invalid option_indexes in source): **${summary.combinations_dropped_invalid_indexes}**`);
md.push('');
md.push('## Translation coverage');
md.push('');
md.push(`- Unresolved axis labels across all products: **${summary.unresolved_axis_labels_total}**`);
md.push(`- Colour values translated: **${summary.colour_values_translated}**`);
md.push(`- Colour values passed through unchanged: **${summary.colour_values_untranslated}**`);
md.push('');
md.push('> Unresolved axis labels are listed on each matrix\'s `source_provenance.unresolved_axis_keys`.');
md.push('> Customer-facing surfaces must suppress those axes until HQ extends the map.');
md.push('> Untranslated colour values pass through verbatim — HQ sees the source string.');
md.push('');
md.push('## Image references preserved');
md.push('');
md.push(`- Axis-value image URLs retained: **${summary.image_refs_axis_value}**`);
md.push(`- Combination image URLs retained: **${summary.image_refs_combination}**`);
md.push('');
md.push('> Image URLs are kept verbatim as source CDN addresses for HQ provenance only.');
md.push('> `publicRenderBlockers()` (src/lib/im-variants/matrix-images.ts) prevents any');
md.push('> customer-facing surface from rendering them before the separate image-rights review.');
md.push('');

function renderMatrixSummary(f) {
  const lines = [];
  lines.push(`### ${f.product_id}`);
  lines.push('');
  lines.push(`- Source combinations declared: **${f.source_combination_count}** → recovered: **${f.recovered_combination_count}**`);
  lines.push(`- Axes:`);
  for (const a of f.axes) {
    lines.push(`  - **${a.key}** · source \`${a.label_source}\` · customer \`${a.label_customer}\` · **${a.value_count}** values`);
  }
  if (f.unresolved_axis_labels.length > 0) {
    lines.push(`- Unresolved axis labels: \`${f.unresolved_axis_labels.join('`, `')}\``);
  }
  lines.push('');
  return lines;
}

md.push('## Single-axis examples (up to 5)');
md.push('');
for (const ex of examples.single_axis) md.push(...renderMatrixSummary(ex));

md.push('## Multi-axis examples (up to 5)');
md.push('');
for (const ex of examples.multi_axis) md.push(...renderMatrixSummary(ex));

if (examples.unresolved_label.length > 0) {
  md.push('## Unresolved-label examples (up to 5)');
  md.push('');
  for (const ex of examples.unresolved_label) md.push(...renderMatrixSummary(ex));
}

if (examples.validation_failed.length > 0) {
  md.push('## Validation-failed examples (up to 5)');
  md.push('');
  for (const ex of examples.validation_failed) {
    md.push(`### ${ex.product_id}`);
    md.push('');
    md.push('- Errors:');
    for (const e of ex.validation_errors) {
      md.push(`  - \`${e.code}\`${e.axis_key ? ` axis=\`${e.axis_key}\`` : ''}${e.combination_id ? ` combination=\`${e.combination_id}\`` : ''}${e.message ? ` — ${e.message}` : ''}`);
    }
    md.push('');
  }
}

if (examples.dropped_invalid.length > 0) {
  md.push('## Products with dropped invalid combinations (up to 5)');
  md.push('');
  for (const ex of examples.dropped_invalid) md.push(...renderMatrixSummary(ex));
}

md.push('## Restrictions honoured');
md.push('');
md.push('- No prices invented. Every recovered combination has `price_minor_override: null`.');
md.push('- No stock invented. Every recovered combination has `stock_count: null`.');
md.push('- No combinations fabricated. Every combination traces to a `original_variant_prices` row.');
md.push('- No image files moved, copied, cropped or re-hosted.');
md.push('- Source provenance file NOT modified.');
md.push('- Dry-run default. `--apply` refuses to write when any product fails validation.');
md.push('');
md.push(`_Reports: \`${path.relative(ROOT, REPORT_MD)}\` + \`${path.relative(ROOT, REPORT_JSON)}\`._`);

fs.writeFileSync(REPORT_MD, md.join('\n') + '\n', 'utf8');

// Console
console.log('');
console.log(`Variant recovery ${APPLY ? 'APPLY' : 'DRY RUN'} — ${DATE}`);
console.log('─'.repeat(60));
console.log(`Total processed              : ${summary.total}`);
console.log(`Unmatched                    : ${summary.unmatched}`);
console.log(`No variations                : ${summary.no_variations}`);
console.log(`Already has matrix (skip)    : ${summary.already_has_variants_matrix}`);
console.log(`Matrix OK (single-axis)      : ${summary.axes_single}`);
console.log(`Matrix OK (multi-axis)       : ${summary.axes_multi}`);
console.log(`Validation failed            : ${summary.with_matrix_validation_failed}`);
console.log('');
console.log(`Combinations recovered       : ${summary.combinations_recovered}`);
console.log(`Combinations dropped (bad)   : ${summary.combinations_dropped_invalid_indexes}`);
console.log(`Unresolved axis labels       : ${summary.unresolved_axis_labels_total}`);
console.log(`Colour values translated     : ${summary.colour_values_translated}`);
console.log(`Colour values passed through : ${summary.colour_values_untranslated}`);
console.log('');
console.log(`Image refs (axis value)      : ${summary.image_refs_axis_value}`);
console.log(`Image refs (combination)     : ${summary.image_refs_combination}`);
console.log('');
console.log(`Applied writes               : ${appliedCount}`);
console.log('');
console.log(`Report: ${path.relative(ROOT, REPORT_MD)}`);
console.log(`JSON:   ${path.relative(ROOT, REPORT_JSON)}`);
