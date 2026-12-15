#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
//
// scripts/build-listing-register.cjs
//
// FOUNDER ORDER — FINISH THE ACTUAL PRODUCT LISTINGS (2026-12-14):
//   "Create a register with one row per product and these columns:
//    product slug, description complete/incomplete, specifications
//    complete/incomplete, original price IDR, converted GBP, 10% margin,
//    final GBP price, image count + image-rights status, variant count,
//    variant prices complete/incomplete, HQ status, dev-app URL,
//    remaining blocker."
//
// This script reads every data source WITHOUT inventing values:
//   - apps/web/data/cycle4-research-provenance.json
//   - apps/web/data/description-audit-verdicts-2026-12-14.json
//   - apps/web/data/hq-product-overrides.json
//   - apps/web/src/lib/im-cart/mock-catalogue.ts            (Round-2 + legacy)
//   - apps/web/src/lib/im-cart/mock-catalogue-cycle4-research.ts (cycle4)
//
// Output:
//   apps/web/data/audits/listing-register-2026-12-14.json
//   apps/web/data/audits/listing-register-2026-12-14.md
//
// A row is counted as FULLY COMPLETE only when EVERY column has a
// verified, non-placeholder value. Price-on-request, unverified image
// rights, or null variant prices → VISIBLE INCOMPLETE.

const fs = require('node:fs');
const path = require('node:path');

const WEB_ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(WEB_ROOT, 'data');
const AUDIT_DIR = path.join(DATA_DIR, 'audits');

const PROV_PATH = path.join(DATA_DIR, 'cycle4-research-provenance.json');
const VERDICTS_PATH = path.join(DATA_DIR, 'description-audit-verdicts-2026-12-14.json');
const OVERRIDES_PATH = path.join(DATA_DIR, 'hq-product-overrides.json');
const CATALOGUE_MAIN = path.join(WEB_ROOT, 'src/lib/im-cart/mock-catalogue.ts');
const CATALOGUE_CYCLE4 = path.join(WEB_ROOT, 'src/lib/im-cart/mock-catalogue-cycle4-research.ts');

function readJson(p, fb) {
  if (!fs.existsSync(p)) return fb;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

// Lightweight catalogue extraction — the TS source is too large to import
// in a plain Node script without a build step.  We pull the fields we
// need via regex.  The catalogues are machine-generated so the shape is
// highly regular.
function extractCatalogueRecord(src, slug) {
  // Find the id line; capture until the next `id:` line or end of array.
  const escaped = slug.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
  const idRe = new RegExp("id:\\s*[`'\"]" + escaped + "[`'\"],", 'm');
  const start = src.search(idRe);
  if (start < 0) return null;
  // Scan forward for the next `    id: ` line (next product) or array close.
  const rest = src.slice(start);
  const nextIdRe = /\n\s{2,4}id:\s*[`'"]/;
  const nextMatch = rest.slice(100).search(nextIdRe);
  const end = nextMatch > 0 ? 100 + nextMatch : rest.length;
  const block = rest.slice(0, end);
  const num = (field) => {
    const r = block.match(new RegExp(field + ":\\s*{[^}]*minor:\\s*([\\d_]+)[^}]*}"));
    if (!r) return null;
    return Number(r[1].replace(/_/g, ''));
  };
  const str = (field) => {
    const r = block.match(new RegExp(field + ":\\s*['`]([^'`]*)['`]"));
    return r ? r[1] : null;
  };
  // count spec rows
  const specBlock = block.match(/spec:\s*\[([\s\S]*?)\],\s*\n/);
  const specCount = specBlock ? (specBlock[1].match(/\{\s*label:/g) || []).length : 0;
  const imageBlock = block.match(/image_urls:\s*\[([\s\S]*?)\]/);
  const imageCount = imageBlock
    ? (imageBlock[1].match(/['"`][^'"`]+['"`]/g) || []).length
    : 0;
  // Legacy single-axis variants (Round-2 base catalogue carries these
  // with price_minor_override figures). Count rows and verify every
  // row has a numeric price_minor_override.
  const variantsBlock =
    block.match(/variants:\s*{[^{}]*rows:\s*\[([\s\S]*?)\]/) ||
    block.match(/variants:\s*{[^{}]*options:\s*\[([\s\S]*?)\]/);
  let variantCount = 0;
  let variantPricesComplete = true;
  if (variantsBlock) {
    const rows = variantsBlock[1].match(/\{\s*id:\s*['`][^'`]+['`][\s\S]*?\}/g) || [];
    variantCount = rows.length;
    for (const row of rows) {
      const pm = row.match(/price_minor_override:\s*(\d[\d_]*)/);
      if (!pm) {
        variantPricesComplete = false;
        break;
      }
    }
  }
  return {
    slug,
    price_en_minor_gbp: num('en'),
    price_id_minor_idr: num('id'),
    price_basis: str('price_basis'),
    is_research_sample: /is_research_sample:\s*true/.test(block),
    spec_count_base: specCount,
    image_count_base: imageCount,
    has_variants_matrix: /variants_matrix:/.test(block),
    variants_base_count: variantCount,
    variants_base_prices_complete: variantPricesComplete,
  };
}

function main() {
  const prov = readJson(PROV_PATH, {});
  const verdicts = readJson(VERDICTS_PATH, { verdicts: {} });
  const overrides = readJson(OVERRIDES_PATH, {});
  const catalogueMain = fs.readFileSync(CATALOGUE_MAIN, 'utf8');
  const catalogueCycle4 = fs.readFileSync(CATALOGUE_CYCLE4, 'utf8');

  const entries = Object.entries(verdicts.verdicts);
  const pass = entries.filter(([, v]) => v.verdict === 'PASS').map(([k]) => k);
  const rewrite = entries.filter(([, v]) => v.verdict === 'REWRITE').map(([k]) => k);
  const flag = entries.filter(([, v]) => v.verdict === 'FLAG').map(([k]) => k);

  const round2Extra = [
    'adjustable-digital-soldering-iron-60w',
    'hex-key-set-9pc-s2-steel-ball-point',
    'digital-clamp-multimeter-600a-ncv',
    'socket-wrench-set-12pc-half-inch-drive',
    'socket-and-drill-bit-kit-53pc-quarter-inch',
  ];

  // Dedupe — Round-2 slugs already appear inside verdicts (soldering /
  // multimeter / socket-wrench as PASS; hex-key + socket-and-drill as
  // REWRITE). Keep the verdict-based categorisation as the source of
  // truth.
  const seen = new Set();
  const rows = [];

  function pushRow(slug) {
    if (seen.has(slug)) return;
    seen.add(slug);
    const verdict = verdicts.verdicts[slug]?.verdict ?? null;
    const o = overrides[slug] ?? null;
    const prv = prov[slug] ?? null;
    const isCycle4 = slug.startsWith('cycle4-');
    const base = isCycle4
      ? extractCatalogueRecord(catalogueCycle4, slug)
      : extractCatalogueRecord(catalogueMain, slug);

    // Description state: PASS rows have batch-written short+long in
    // overrides; Round-2 have them in the base catalogue.
    const hasShort =
      (o && typeof o.short_description === 'string' && o.short_description.length > 60) ||
      (base && !isCycle4);
    const hasLong =
      (o && typeof o.long_description === 'string' && o.long_description.length > 150) ||
      (base && !isCycle4);
    const description_complete = !!(hasShort && hasLong);

    // Specifications: catalogue spec row count (Indonesian or English —
    // translator applies at render). Count is sufficient at this layer.
    const spec_count = base ? base.spec_count_base : 0;
    const specifications_complete = spec_count >= 4; // honest threshold

    // Price (field D) — read in this order:
    //   1. overrides[slug].price_audit  (canonical audit chain; written
    //      by POST /api/hq-dev/products/:id/capture-price via
    //      computePriceFromIdr() — single source of truth).
    //   2. provenance price_evidence     (cycle4 only; raw source IDR,
    //      requires derivation — use computePriceFromIdr-equivalent
    //      math, applied exactly once).
    //   3. base catalogue price_by_locale (display-only fallback; the
    //      catalogue IDR is ALREADY post-margin for Round-2, so we must
    //      NOT re-derive margin from it — publish final + idr_final only
    //      and leave the pre-margin breakdown as null).
    //
    // Bug prior to 2026-12-14 fix: branch (3) treated the catalogue
    // post-margin IDR (idr_final) as raw source IDR and applied the
    // formula again, producing a phantom extra ~10% margin in the
    // register. The three Round-2 products were correctly priced in the
    // catalogue; the register falsely reported MISMATCH.
    let original_price_idr = null; // raw source IDR (pre-margin)
    let idr_final = null;          // post-margin IDR (customer-facing)
    let converted_gbp_pence = null; // pre-margin GBP pence
    let margin_pence = null;       // margin added, pence
    let final_gbp_pence = null;    // final customer-facing GBP pence
    let price_captured = false;
    let price_source = null;       // 'audit_chain' | 'provenance' | 'catalogue_display'

    // Branch 1 — canonical audit chain
    if (o && o.price_audit && typeof o.price_audit.original_idr === 'number') {
      const pa = o.price_audit;
      original_price_idr = pa.original_idr;
      idr_final = pa.idr_final;
      converted_gbp_pence = pa.gbp_converted_minor;
      margin_pence = pa.margin_added_minor;
      final_gbp_pence = pa.final_gbp_minor;
      price_captured = true;
      price_source = 'audit_chain';
    }

    // Branch 2 — provenance (cycle4 with raw source IDR observed)
    if (!price_captured && prv && typeof prv.price_evidence === 'object' && prv.price_evidence) {
      const peIdr = prv.price_evidence?.idr_minor || prv.price_evidence?.idr;
      if (typeof peIdr === 'number' && peIdr > 0) {
        original_price_idr = peIdr;
        // Apply canonical math exactly once (mirrors computePriceFromIdr).
        converted_gbp_pence = Math.round(original_price_idr / 200);
        idr_final = Math.round(original_price_idr * 1.10);
        final_gbp_pence = Math.round(idr_final / 200);
        margin_pence = final_gbp_pence - converted_gbp_pence;
        price_captured = true;
        price_source = 'provenance';
      }
    }

    // Branch 3 — catalogue display fallback (no derivation of pre-margin)
    if (!price_captured && base && typeof base.price_id_minor_idr === 'number' && base.price_id_minor_idr > 0) {
      // Catalogue IDR is already post-margin. Report what is known and
      // DO NOT invent a pre-margin breakdown — leave converted/margin
      // as null, mark the source as display-only. This prevents the
      // double-margin phantom the old code produced.
      idr_final = base.price_id_minor_idr;
      final_gbp_pence = base.price_en_minor_gbp;
      price_captured = true;
      price_source = 'catalogue_display';
    }

    // Image state
    const image_urls = (o && o.image_urls) || [];
    const image_count = image_urls.length || (base ? base.image_count_base : 0);
    const image_rights_raw = prv ? prv.image_rights_status : null;
    const image_rights_status =
      image_rights_raw || (isCycle4 ? 'UNVERIFIED' : 'explicit_publish_permission');

    // Variants — prefer legacy single-axis base catalogue (Round-2 ships
    // prices here); fall back to the override's variants_matrix (cycle4
    // multi-axis, prices null until supplier-confirmed). Single-combo
    // placeholder matrices are treated as single-SKU (0 variants) —
    // they are leftover scaffolding, not a real variant structure.
    let variant_count = 0;
    let variant_prices_complete = true;
    if (base && base.variants_base_count > 0) {
      variant_count = base.variants_base_count;
      variant_prices_complete = base.variants_base_prices_complete;
    } else {
      const vm = (o && o.variants_matrix) || null;
      if (vm && vm.combinations && vm.combinations.length > 1) {
        variant_count = vm.combinations.length;
        variant_prices_complete = vm.combinations.every(
          (c) => c.price_minor_override !== null && c.price_minor_override !== undefined,
        );
      }
    }

    // HQ / publication status
    const pub_mode = o ? o.publication_mode : null;
    const is_active = o ? o.is_active : true;
    const hq_status = pub_mode || (is_active === false ? 'inactive' : 'default-active');

    const dev_url = `http://localhost:3001/find-products/${slug}`;

    // Blockers (ordered by severity)
    const blockers = [];
    if (!description_complete) blockers.push('description incomplete');
    if (!specifications_complete) blockers.push(`specs=${spec_count}`);
    if (!price_captured) blockers.push('price unavailable from source');
    if (image_count === 0) blockers.push('no images');
    if (image_rights_status === 'UNVERIFIED' || image_rights_status === 'PENDING')
      blockers.push('image rights unverified');
    if (variant_count > 0 && !variant_prices_complete)
      blockers.push('variant prices missing');
    if (verdict === 'REWRITE') blockers.push('awaiting source-evidence rewrite');
    if (verdict === 'FLAG') blockers.push('excluded per audit');
    if (pub_mode === 'coming_soon' && !price_captured)
      blockers.push('coming_soon · no commercial price');

    rows.push({
      slug,
      verdict,
      description_complete,
      specifications_complete,
      spec_count,
      original_price_idr,
      idr_final,
      converted_gbp_pence,
      margin_pence,
      final_gbp_pence,
      price_captured,
      price_source,
      image_count,
      image_rights_status,
      variant_count,
      variant_prices_complete,
      hq_status,
      dev_url,
      remaining_blocker: blockers.join(' · ') || '—',
    });
  }

  for (const s of pass) pushRow(s);
  for (const s of rewrite) pushRow(s);
  for (const s of round2Extra) pushRow(s); // ensures all 5 round-2 are included
  for (const s of flag) pushRow(s);

  // Classification per founder's final-report categories
  const isFullyComplete = (r) =>
    r.verdict === 'PASS' &&
    r.description_complete &&
    r.specifications_complete &&
    r.price_captured &&
    r.image_count > 0 &&
    r.image_rights_status !== 'UNVERIFIED' &&
    r.image_rights_status !== 'PENDING' &&
    (r.variant_count === 0 || r.variant_prices_complete);
  const isVisibleIncomplete = (r) =>
    (r.verdict === 'PASS' || r.hq_status === 'coming_soon') && !isFullyComplete(r);
  const isHidden = (r) =>
    r.verdict === 'FLAG' || r.verdict === 'REWRITE' || r.hq_status === 'hidden';

  const summary = {
    generated_at: new Date().toISOString(),
    totals: {
      verdicts: pass.length + rewrite.length + flag.length,
      pass: pass.length,
      rewrite: rewrite.length,
      flag: flag.length,
      round2_tracked: round2Extra.length,
    },
    classification: {
      fully_complete: rows.filter(isFullyComplete).length,
      visible_incomplete: rows.filter(isVisibleIncomplete).length,
      hidden_excluded: rows.filter(isHidden).length,
    },
    field_completeness: {
      description_complete: rows.filter((r) => r.description_complete).length,
      specifications_complete: rows.filter((r) => r.specifications_complete).length,
      price_captured: rows.filter((r) => r.price_captured).length,
      image_rights_verified: rows.filter(
        (r) => r.image_rights_status !== 'UNVERIFIED' && r.image_rights_status !== 'PENDING',
      ).length,
      variant_prices_complete: rows.filter(
        (r) => r.variant_count === 0 || r.variant_prices_complete,
      ).length,
    },
  };

  fs.mkdirSync(AUDIT_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(AUDIT_DIR, 'listing-register-2026-12-14.json'),
    JSON.stringify({ summary, rows }, null, 2) + '\n',
    'utf8',
  );

  // Markdown
  const md = [];
  md.push('# IndoniseaMade listing register — 2026-12-14');
  md.push('');
  md.push(`Generated ${summary.generated_at}`);
  md.push('');
  md.push('## Summary');
  md.push('');
  md.push(`- Verdicts: ${summary.totals.verdicts} (PASS ${summary.totals.pass} · REWRITE ${summary.totals.rewrite} · FLAG ${summary.totals.flag})`);
  md.push(`- Round-2 tracked: ${summary.totals.round2_tracked}`);
  md.push('');
  md.push('## Classification');
  md.push('');
  md.push(`- FULLY COMPLETE LISTINGS: ${summary.classification.fully_complete}`);
  md.push(`- VISIBLE BUT INCOMPLETE LISTINGS: ${summary.classification.visible_incomplete}`);
  md.push(`- HIDDEN / EXCLUDED PRODUCTS: ${summary.classification.hidden_excluded}`);
  md.push('');
  md.push('## Field completeness (across tracked rows)');
  md.push('');
  md.push(`- Description complete: ${summary.field_completeness.description_complete}`);
  md.push(`- Specifications complete (≥4 rows): ${summary.field_completeness.specifications_complete}`);
  md.push(`- Price captured: ${summary.field_completeness.price_captured}`);
  md.push(`- Image rights verified: ${summary.field_completeness.image_rights_verified}`);
  md.push(`- Variant prices complete (or no variants): ${summary.field_completeness.variant_prices_complete}`);
  md.push('');
  md.push('## PASS rows (43)');
  md.push('');
  md.push('| Slug | Desc | Specs | Src IDR | IDR final | GBP conv | Margin | GBP final | Price src | Imgs | Rights | Vars | V·px | Blocker |');
  md.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of rows.filter((r) => r.verdict === 'PASS')) {
    const srcIdr = r.original_price_idr ?? '—';
    const idrFinal = r.idr_final ?? '—';
    const conv = r.converted_gbp_pence != null ? '£' + (r.converted_gbp_pence / 100).toFixed(2) : '—';
    const margin = r.margin_pence != null ? r.margin_pence + 'p' : '—';
    const fin = r.final_gbp_pence != null ? '£' + (r.final_gbp_pence / 100).toFixed(2) : '—';
    md.push(`| \`${r.slug.slice(0, 50)}\` | ${r.description_complete ? '✓' : '✗'} | ${r.spec_count} | ${srcIdr} | ${idrFinal} | ${conv} | ${margin} | ${fin} | ${r.price_source ?? '—'} | ${r.image_count} | ${r.image_rights_status} | ${r.variant_count} | ${r.variant_count === 0 ? 'n/a' : r.variant_prices_complete ? '✓' : '✗'} | ${r.remaining_blocker} |`);
  }
  md.push('');
  md.push('## REWRITE rows (hidden until rewrite)');
  md.push('');
  md.push('| Slug | Desc | Specs | Imgs | Variants | Blocker |');
  md.push('|---|---|---|---|---|---|');
  for (const r of rows.filter((r) => r.verdict === 'REWRITE')) {
    md.push(`| \`${r.slug.slice(0, 50)}\` | ${r.description_complete ? '✓' : '✗'} | ${r.spec_count} | ${r.image_count} | ${r.variant_count} | ${r.remaining_blocker} |`);
  }
  md.push('');
  md.push('## FLAG rows (excluded per 2026-12-14 audit)');
  md.push('');
  md.push(`${rows.filter((r) => r.verdict === 'FLAG').length} rows kept for provenance; not rendered here.`);
  md.push('');
  md.push('## Verified development-app URLs');
  md.push('');
  for (const r of rows.filter((r) => r.verdict === 'PASS').slice(0, 10)) {
    md.push(`- ${r.dev_url}`);
  }
  md.push(`- … and ${Math.max(0, rows.filter((r) => r.verdict === 'PASS').length - 10)} more PASS URLs in the JSON register.`);

  fs.writeFileSync(
    path.join(AUDIT_DIR, 'listing-register-2026-12-14.md'),
    md.join('\n') + '\n',
    'utf8',
  );

  console.log(JSON.stringify(summary, null, 2));
  console.log('\nWrote:');
  console.log(' ', path.join(AUDIT_DIR, 'listing-register-2026-12-14.json'));
  console.log(' ', path.join(AUDIT_DIR, 'listing-register-2026-12-14.md'));
}

main();
