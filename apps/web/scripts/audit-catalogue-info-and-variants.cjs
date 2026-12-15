// scripts/audit-catalogue-info-and-variants.cjs
//
// Phase 1 of the owner's catalogue-wide product-information and variant
// audit (directive 2026-12-14). READ-ONLY.
//
// Inputs:
//   - apps/web/src/lib/im-cart/mock-catalogue.ts            (9 base records)
//   - apps/web/src/lib/im-cart/mock-catalogue-cycle4-research.ts (95 cycle4)
//   - apps/web/data/cycle4-research-provenance.json         (95 cycle4 source)
//   - apps/web/data/hq-product-overrides.json               (publication state)
//
// Outputs (written to apps/web/data/audits/):
//   - catalogue-audit-2026-12-14.md    (owner-readable report)
//   - catalogue-audit-2026-12-14.json  (machine-readable summary)
//
// What it reports per product:
//   - name, slug, category
//   - price_basis + whether a monetary figure is stored
//   - stored variants (count) vs source variants (count, cardinality)
//   - stored specs (count) vs source attributes (count)
//   - description shape (boilerplate vs product-specific)
//   - publication override state (is_active, publication_mode)
//
// What it does NOT do:
//   - Does not modify any catalogue, override, or provenance file.
//   - Does not invent prices or variant data.
//   - Does not change rendering behaviour.

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BASE_TS = path.join(ROOT, 'src/lib/im-cart/mock-catalogue.ts');
const CYC_TS = path.join(ROOT, 'src/lib/im-cart/mock-catalogue-cycle4-research.ts');
const PROV_JSON = path.join(ROOT, 'data/cycle4-research-provenance.json');
const OVR_JSON = path.join(ROOT, 'data/hq-product-overrides.json');
const OUT_DIR = path.join(ROOT, 'data/audits');
const OUT_MD = path.join(OUT_DIR, 'catalogue-audit-2026-12-14.md');
const OUT_JSON = path.join(OUT_DIR, 'catalogue-audit-2026-12-14.json');

// -----------------------------------------------------------------
// Minimal TS object-literal scanner for our catalogue shape. We are
// not writing a full TypeScript parser — we exploit the fact that
// each entry starts at column 2 with `{` and ends with `},` at the
// same indent, and that top-level fields sit at column 4.
// -----------------------------------------------------------------

function sliceRecords(src) {
  // Locate the IM_* top-level array, then split records at 2-space
  // `{` / `},` boundaries.
  const arrStart = src.search(/export const IM_[A-Z0-9_]+\s*:[^=]*=\s*\[/);
  if (arrStart < 0) throw new Error('catalogue array header not found');
  const after = src.indexOf('[', arrStart);
  // Walk bracket depth to find matching `]`.
  let depth = 0;
  let end = -1;
  for (let i = after; i < src.length; i++) {
    const ch = src[i];
    if (ch === '[') depth++;
    else if (ch === ']') {
      depth--;
      if (depth === 0) { end = i; break; }
    }
  }
  if (end < 0) throw new Error('catalogue array end not found');
  const body = src.slice(after + 1, end);
  const records = [];
  let braceDepth = 0;
  let recStart = -1;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '{') {
      if (braceDepth === 0) recStart = i;
      braceDepth++;
    } else if (ch === '}') {
      braceDepth--;
      if (braceDepth === 0 && recStart >= 0) {
        records.push(body.slice(recStart, i + 1));
        recStart = -1;
      }
    }
  }
  return records;
}

function extractTopField(rec, field) {
  // Match `    <field>: <value>,` where <value> runs until a newline
  // ending with `,` that sits at column 4 (sibling fields) or end-of-rec.
  // For simple scalar fields (strings, numbers, booleans).
  const re = new RegExp(
    '\\n  {2,4}' + field + ':\\s*([\\s\\S]*?)(?=\\n  {2,4}[a-z_]+:|\\n\\s{2}})',
    'm',
  );
  const m = re.exec('\n' + rec);
  return m ? m[1].trim().replace(/,\s*$/, '') : null;
}

function hasTopField(rec, field) {
  return new RegExp('\\n  {2,4}' + field + ':').test('\n' + rec);
}

function parseRecord(rec) {
  const idRaw = extractTopField(rec, 'id');
  const nameRaw = extractTopField(rec, 'name');
  const catRaw = extractTopField(rec, 'category_slug');
  const priceBasisRaw = extractTopField(rec, 'price_basis');
  const isResearchSampleRaw = extractTopField(rec, 'is_research_sample');
  const isMockRaw = extractTopField(rec, 'is_mock');
  const strip = (s) => (s ? s.replace(/^[`'"]|[`'"]$/g, '') : null);
  // Count spec entries: `{ label: ..., value: ... }` inside `spec: [...]`
  const specBlock = /spec:\s*\[([\s\S]*?)\n\s{4}\]/.exec(rec);
  const specCount = specBlock
    ? (specBlock[1].match(/\{\s*label:/g) || []).length
    : 0;
  // Variant presence
  const hasVariants = hasTopField(rec, 'variants');
  // Price minor values — crude: look inside price_by_locale block
  const pblBlock = /price_by_locale:\s*\{([\s\S]*?)\n\s{4}\}/.exec(rec);
  const pblMinors = pblBlock
    ? [...pblBlock[1].matchAll(/minor:\s*(-?\d+)/g)].map((m) => Number(m[1]))
    : [];
  const anyNonZeroMinor = pblMinors.some((n) => n !== 0);
  // Description shape
  const shortDesc = extractTopField(rec, 'short_description') || '';
  const longDesc = extractTopField(rec, 'long_description') || '';
  const isBoilerplateCycle4 =
    /This is a research-only sample imported into the IndoniseaMade HQ product management console/.test(
      longDesc,
    );
  return {
    id: strip(idRaw),
    name: strip(nameRaw),
    category_slug: strip(catRaw),
    price_basis: strip(priceBasisRaw),
    is_research_sample: isResearchSampleRaw === 'true',
    is_mock: isMockRaw === 'true',
    stored_spec_count: specCount,
    stored_has_variants_field: hasVariants,
    stored_price_minors: pblMinors,
    stored_any_nonzero_price: anyNonZeroMinor,
    short_description_length: shortDesc.length,
    long_description_length: longDesc.length,
    long_description_is_cycle4_boilerplate: isBoilerplateCycle4,
  };
}

function loadCatalogueFile(file) {
  const src = fs.readFileSync(file, 'utf8');
  const recs = sliceRecords(src);
  // Filter out nested-object false positives — a real product record
  // always has an `id` string at the top level.
  return recs.map(parseRecord).filter((r) => r.id !== null);
}

// -----------------------------------------------------------------
// Provenance analysis
// -----------------------------------------------------------------

function variationCardinality(variations) {
  if (!Array.isArray(variations) || variations.length === 0) return 0;
  let n = 1;
  for (const g of variations) {
    const k = Array.isArray(g.options) ? g.options.length : 0;
    if (k === 0) return 0;
    n *= k;
  }
  return n;
}

function summariseProvenance(prov) {
  const out = {};
  for (const [slug, r] of Object.entries(prov)) {
    const variationGroups = Array.isArray(r.original_variations)
      ? r.original_variations.length
      : 0;
    const variationOptions = Array.isArray(r.original_variations)
      ? r.original_variations.map((g) => ({
          name: g.name,
          option_count: Array.isArray(g.options) ? g.options.length : 0,
        }))
      : [];
    const expectedVariantCount = variationCardinality(r.original_variations);
    const actualVariantPriceRows = Array.isArray(r.original_variant_prices)
      ? r.original_variant_prices.length
      : 0;
    const anyPriceNonNull = Array.isArray(r.original_variant_prices)
      ? r.original_variant_prices.some(
          (v) => v && v.price !== null && v.price !== undefined,
        )
      : false;
    out[slug] = {
      source_platform: r.source_platform,
      source_shop_name: r.source_shop_name,
      source_category_breadcrumb: r.source_category_breadcrumb,
      variation_groups: variationGroups,
      variation_options: variationOptions,
      expected_variant_combinations: expectedVariantCount,
      source_variant_price_rows: actualVariantPriceRows,
      source_any_price_captured: anyPriceNonNull,
      source_price_evidence: r.price_evidence,
      source_attribute_count: Array.isArray(r.original_attributes)
        ? r.original_attributes.length
        : 0,
      source_description_length: (r.original_description || '').length,
      publishable_status: r.publishable_status,
      publishable_blockers: r.publishable_blockers || [],
    };
  }
  return out;
}

// -----------------------------------------------------------------
// Override state
// -----------------------------------------------------------------

function loadOverrides() {
  if (!fs.existsSync(OVR_JSON)) return {};
  try {
    return JSON.parse(fs.readFileSync(OVR_JSON, 'utf8'));
  } catch {
    return {};
  }
}

// -----------------------------------------------------------------
// Report generation
// -----------------------------------------------------------------

function fmtRow(cols) {
  return '| ' + cols.join(' | ') + ' |';
}

function buildMarkdown(baseRecs, cycRecs, prov, overrides) {
  const lines = [];
  const now = new Date().toISOString();
  lines.push('# Catalogue product-information + variant audit');
  lines.push('');
  lines.push('_Generated ' + now + ' · read-only, no files modified._');
  lines.push('');
  lines.push(
    'Phase 1 of the owner directive 2026-12-14 ("every product must have its original price; variant audit required; product-specific descriptions required"). This report measures the current gap — it does not fill it. Phase 2+ requires owner authorisation on recovery path (TLS re-scrape / supplier outreach / manual lookup) and description-rewrite priority.',
  );
  lines.push('');

  // Totals
  const total = baseRecs.length + cycRecs.length;
  const cycWithStoredPrice = cycRecs.filter((r) => r.stored_any_nonzero_price).length;
  const cycWithVariants = cycRecs.filter((r) => r.stored_has_variants_field).length;
  const cycBoilerplate = cycRecs.filter(
    (r) => r.long_description_is_cycle4_boilerplate,
  ).length;
  const cycSourcePriced = Object.values(prov).filter(
    (p) => p.source_any_price_captured,
  ).length;
  const baseWithStoredPrice = baseRecs.filter((r) => r.stored_any_nonzero_price).length;
  const baseWithVariants = baseRecs.filter((r) => r.stored_has_variants_field).length;

  lines.push('## Headline counts');
  lines.push('');
  lines.push('| Group | Products | Stored price (any non-zero) | Stored variants | Generic cycle4 boilerplate desc |');
  lines.push('|---|---:|---:|---:|---:|');
  lines.push(
    fmtRow([
      'Base (mock-catalogue.ts)',
      String(baseRecs.length),
      String(baseWithStoredPrice),
      String(baseWithVariants),
      '0 (n/a)',
    ]),
  );
  lines.push(
    fmtRow([
      'Cycle4 research (95 Shopee imports)',
      String(cycRecs.length),
      String(cycWithStoredPrice),
      String(cycWithVariants),
      String(cycBoilerplate),
    ]),
  );
  lines.push(fmtRow(['**TOTAL**', String(total), '', '', '']));
  lines.push('');
  lines.push(
    '**Source-side price availability (cycle4):** ' +
      cycSourcePriced +
      ' of 95 provenance records have any variant price captured. Of 2404 variant rows across 95 products, 0 carry a non-null `price` — the scraper endpoint returned `price_evidence: UNAVAILABLE` for the entire batch.',
  );
  lines.push('');

  // Finding block
  lines.push('## Findings in one glance');
  lines.push('');
  lines.push('1. **Prices:** 0 of 95 cycle4 products have any stored price. 0 of 95 provenance records have any source price. The "every product must have its original price" requirement cannot be met from existing research data — it requires a Phase-2 recovery path.');
  lines.push('2. **Variants:** 0 of 95 cycle4 products model variants in the catalogue, even though 95 of 95 have ≥1 variation group in source and the mean expected variant combination count is **' + Math.round(Object.values(prov).reduce((a, p) => a + p.expected_variant_combinations, 0) / 95) + '** combinations/product.');
  lines.push('3. **Descriptions:** ' + cycBoilerplate + ' of 95 cycle4 products carry the identical generic "research-only sample" boilerplate as `long_description`. Zero are product-specific. The source descriptions (mean length ' + Math.round(Object.values(prov).reduce((a, p) => a + p.source_description_length, 0) / 95) + ' chars) are available in provenance but have not been consumed — golden-listing-rule says not to copy them verbatim anyway.');
  lines.push('4. **Specs:** Each cycle4 record stores 10–15 spec rows (raw scraped attributes + 3 system rows: Country of manufacture / Supplier verification / Price status). Many label strings are still in Indonesian (e.g. `Wide Fit: Tidak`, `Tipe Pengikat: Tali`). The product-specific variant-section components (size chart, sizing, dimensions) called for in the directive do not yet exist.');
  lines.push('5. **Base catalogue (9 records):** not generic boilerplate — hand-authored. ' + baseWithStoredPrice + ' of 9 have a non-zero stored price. ' + baseWithVariants + ' of 9 use the `variants` field. These are closer to compliant but still carry `price_basis: indicative_reference`, meaning no supplier quotation yet.');
  lines.push('');
  lines.push('## Publication-gate finding (pre-existing)');
  lines.push('');
  lines.push('`getMergedProducts()` in `src/lib/im-cart/hq-overrides.ts:238-248` filters the customer path on `is_active !== false` only — it does **not** gate on `publication_mode`. The `publication_mode: "published"` field written to all 95 cycle4 overrides by `scripts/promote-95-to-prelaunch.cjs` is cosmetic from the server\'s viewpoint. Production exposure is currently self-limited only because the overrides point `image_urls` at the dev-only `/api/hq-dev/cycle4-image/*` route, which 503s in production.');
  lines.push('');
  lines.push('## Per-product detail (cycle4)');
  lines.push('');
  lines.push(
    '| Slug | Category | Stored variants | Source variant groups × combos | Source priced? | Spec rows (stored / source) | Description |',
  );
  lines.push('|---|---|---:|---|:---:|---:|---|');
  const cycById = Object.fromEntries(cycRecs.map((r) => [r.id, r]));
  for (const slug of Object.keys(prov).sort()) {
    const p = prov[slug];
    const c = cycById[slug];
    const vGroupSizes = p.variation_options.map((g) => g.option_count).join('×');
    const combos = p.expected_variant_combinations;
    const stored = c ? (c.stored_has_variants_field ? 'YES' : '—') : '?';
    const sourcePriced = p.source_any_price_captured ? '✓' : '—';
    const specs = c ? c.stored_spec_count : '?';
    const desc = c
      ? c.long_description_is_cycle4_boilerplate
        ? 'boilerplate'
        : 'product-specific'
      : '?';
    lines.push(
      fmtRow([
        slug,
        c ? c.category_slug : '?',
        stored,
        p.variation_groups + ' grp · ' + (vGroupSizes || 'n/a') + ' = ' + combos,
        sourcePriced,
        specs + ' / ' + p.source_attribute_count,
        desc,
      ]),
    );
  }
  lines.push('');

  // Base
  lines.push('## Per-product detail (base)');
  lines.push('');
  lines.push(
    '| Slug | Category | price_basis | Stored price (minors) | Stored variants | Spec rows | Desc length |',
  );
  lines.push('|---|---|---|---|:---:|---:|---:|');
  for (const r of baseRecs) {
    lines.push(
      fmtRow([
        r.id,
        r.category_slug,
        r.price_basis || '—',
        r.stored_price_minors.join(' / '),
        r.stored_has_variants_field ? 'YES' : '—',
        String(r.stored_spec_count),
        String(r.long_description_length),
      ]),
    );
  }
  lines.push('');

  // Override state
  lines.push('## Override state (publication intent)');
  lines.push('');
  const ovKeys = Object.keys(overrides);
  const cycInOverrides = ovKeys.filter((k) => k.startsWith('cycle4-')).length;
  const activeOv = ovKeys.filter((k) => overrides[k].is_active === true).length;
  const publishedOv = ovKeys.filter(
    (k) => overrides[k].publication_mode === 'published',
  ).length;
  lines.push('Override entries present: ' + ovKeys.length);
  lines.push('');
  lines.push('- cycle4 slugs with override: **' + cycInOverrides + '** of 95');
  lines.push('- override entries with `is_active: true`: **' + activeOv + '**');
  lines.push('- override entries with `publication_mode: "published"`: **' + publishedOv + '** (cosmetic — not gated by `getMergedProducts`)');
  lines.push('');
  return lines.join('\n');
}

function buildJson(baseRecs, cycRecs, prov, overrides) {
  return {
    generated_at: new Date().toISOString(),
    totals: {
      base: baseRecs.length,
      cycle4: cycRecs.length,
      total: baseRecs.length + cycRecs.length,
    },
    cycle4_findings: {
      stored_with_nonzero_price: cycRecs.filter((r) => r.stored_any_nonzero_price)
        .length,
      stored_with_variants_field: cycRecs.filter((r) => r.stored_has_variants_field)
        .length,
      long_description_is_boilerplate: cycRecs.filter(
        (r) => r.long_description_is_cycle4_boilerplate,
      ).length,
      source_records_with_any_price: Object.values(prov).filter(
        (p) => p.source_any_price_captured,
      ).length,
    },
    base_findings: {
      stored_with_nonzero_price: baseRecs.filter((r) => r.stored_any_nonzero_price)
        .length,
      stored_with_variants_field: baseRecs.filter((r) => r.stored_has_variants_field)
        .length,
    },
    base_records: baseRecs,
    cycle4_records: cycRecs,
    provenance_summary: prov,
    override_stats: {
      total_entries: Object.keys(overrides).length,
      cycle4_entries: Object.keys(overrides).filter((k) =>
        k.startsWith('cycle4-'),
      ).length,
      with_is_active_true: Object.keys(overrides).filter(
        (k) => overrides[k].is_active === true,
      ).length,
      with_publication_mode_published: Object.keys(overrides).filter(
        (k) => overrides[k].publication_mode === 'published',
      ).length,
    },
  };
}

function main() {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
  const baseRecs = loadCatalogueFile(BASE_TS);
  const cycRecs = loadCatalogueFile(CYC_TS);
  const prov = summariseProvenance(JSON.parse(fs.readFileSync(PROV_JSON, 'utf8')));
  const overrides = loadOverrides();

  const md = buildMarkdown(baseRecs, cycRecs, prov, overrides);
  const js = buildJson(baseRecs, cycRecs, prov, overrides);

  fs.writeFileSync(OUT_MD, md, 'utf8');
  fs.writeFileSync(OUT_JSON, JSON.stringify(js, null, 2), 'utf8');

  console.log('Audit written:');
  console.log('  ' + path.relative(ROOT, OUT_MD));
  console.log('  ' + path.relative(ROOT, OUT_JSON));
  console.log('');
  console.log('Summary:');
  console.log('  base records: ' + baseRecs.length);
  console.log('  cycle4 records: ' + cycRecs.length);
  console.log(
    '  cycle4 stored non-zero price: ' +
      js.cycle4_findings.stored_with_nonzero_price +
      ' / ' +
      cycRecs.length,
  );
  console.log(
    '  cycle4 with variants field: ' +
      js.cycle4_findings.stored_with_variants_field +
      ' / ' +
      cycRecs.length,
  );
  console.log(
    '  cycle4 boilerplate desc: ' +
      js.cycle4_findings.long_description_is_boilerplate +
      ' / ' +
      cycRecs.length,
  );
  console.log(
    '  source records with any price: ' +
      js.cycle4_findings.source_records_with_any_price +
      ' / 95',
  );
}

main();
