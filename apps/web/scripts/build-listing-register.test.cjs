#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
//
// scripts/build-listing-register.test.cjs
//
// Regression tests for the listing-register generator, specifically the
// pricing-breakdown bug fixed on 2026-12-14.
//
// What the bug was
// ----------------
// The generator had a fallback branch that read the catalogue
// `price_by_locale.id.minor` (post-margin IDR) and treated it as the
// raw source IDR. It then derived `converted_gbp_pence` and a fresh
// 10% margin on top, producing a phantom extra ~10% in the register.
// This falsely reported the three Round-2 products as "missing margin".
//
// What this test locks in
// -----------------------
// 1. When the overrides file carries a canonical `price_audit` chain,
//    the register reads it directly — no re-derivation, no phantom
//    margin. `price_source` reports `audit_chain`.
// 2. The customer-facing GBP final price for each Round-2 product
//    matches the canonical audit chain exactly:
//      - adjustable-digital-soldering-iron-60w       → 85_300 → 469p
//      - digital-clamp-multimeter-600a-ncv           → 282_992 → 1556p
//      - socket-wrench-set-12pc-half-inch-drive      → 115_800 → 637p
// 3. The pre-margin / post-margin / converted / final values agree with
//    computePriceFromIdr() applied exactly once to the source IDR.
//
// How to run
// ----------
//   node apps/web/scripts/build-listing-register.test.cjs
// Exits 0 on success, 1 on any assertion failure. No test framework
// dependency — this is a pure Node assertion script so it runs in the
// same shape as the generator itself.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const WEB_ROOT = path.join(__dirname, '..');
const REGISTER_JSON = path.join(
  WEB_ROOT,
  'data/audits/listing-register-2026-12-14.json',
);

// Canonical expectations, derived by applying the sealed math exactly
// once to each known source IDR:
//   gbp_converted_minor = round(original_idr / 200)
//   idr_final           = round(original_idr * 1.10)
//   final_gbp_minor     = round(idr_final / 200)
//   margin_added_minor  = final_gbp_minor - gbp_converted_minor
const EXPECTED = {
  'adjustable-digital-soldering-iron-60w': {
    original_idr: 85_300,
    idr_final: 93_830,
    converted_gbp_pence: 427,
    margin_pence: 42,
    final_gbp_pence: 469,
    price_source: 'audit_chain',
  },
  'digital-clamp-multimeter-600a-ncv': {
    original_idr: 282_992,
    idr_final: 311_291,
    converted_gbp_pence: 1415,
    margin_pence: 141,
    final_gbp_pence: 1556,
    price_source: 'audit_chain',
  },
  'socket-wrench-set-12pc-half-inch-drive': {
    original_idr: 115_800,
    idr_final: 127_380,
    converted_gbp_pence: 579,
    margin_pence: 58,
    final_gbp_pence: 637,
    price_source: 'audit_chain',
  },
};

function rebuildRegister() {
  const generator = path.join(__dirname, 'build-listing-register.cjs');
  execFileSync(process.execPath, [generator], { stdio: 'pipe' });
}

function loadRegister() {
  const raw = fs.readFileSync(REGISTER_JSON, 'utf8');
  return JSON.parse(raw);
}

function findRow(rows, slug) {
  const r = rows.find((x) => x.slug === slug);
  assert.ok(r, `row not found in register: ${slug}`);
  return r;
}

function assertMathIsCanonical(slug, actual) {
  // Spot-check that the math reported by the generator agrees with the
  // sealed formula — not just the memoised expected number. This catches
  // regressions where the generator reports a fixed value but the
  // underlying derivation has drifted.
  const src = actual.original_price_idr;
  assert.equal(
    typeof src,
    'number',
    `${slug}: original_price_idr missing in register row`,
  );
  const canonicalConverted = Math.round(src / 200);
  const canonicalIdrFinal = Math.round(src * 1.10);
  const canonicalFinalGbp = Math.round(canonicalIdrFinal / 200);
  const canonicalMargin = canonicalFinalGbp - canonicalConverted;
  assert.equal(
    actual.converted_gbp_pence,
    canonicalConverted,
    `${slug}: converted_gbp_pence drift`,
  );
  assert.equal(
    actual.idr_final,
    canonicalIdrFinal,
    `${slug}: idr_final drift`,
  );
  assert.equal(
    actual.final_gbp_pence,
    canonicalFinalGbp,
    `${slug}: final_gbp_pence drift — margin applied twice?`,
  );
  assert.equal(
    actual.margin_pence,
    canonicalMargin,
    `${slug}: margin_pence drift`,
  );
}

function main() {
  console.log('→ rebuilding register …');
  rebuildRegister();
  const { rows } = loadRegister();
  console.log(`  loaded ${rows.length} rows`);

  for (const [slug, exp] of Object.entries(EXPECTED)) {
    const actual = findRow(rows, slug);
    console.log(`\n→ ${slug}`);
    console.log(
      `  expected: src=${exp.original_idr}  idr_final=${exp.idr_final}  conv=${exp.converted_gbp_pence}p  margin=${exp.margin_pence}p  final=${exp.final_gbp_pence}p  source=${exp.price_source}`,
    );
    console.log(
      `  actual  : src=${actual.original_price_idr}  idr_final=${actual.idr_final}  conv=${actual.converted_gbp_pence}p  margin=${actual.margin_pence}p  final=${actual.final_gbp_pence}p  source=${actual.price_source}`,
    );

    assert.equal(
      actual.price_source,
      exp.price_source,
      `${slug}: price_source must be ${exp.price_source} (canonical audit chain)`,
    );
    assert.equal(
      actual.original_price_idr,
      exp.original_idr,
      `${slug}: raw source IDR must match canonical audit`,
    );
    assert.equal(
      actual.idr_final,
      exp.idr_final,
      `${slug}: post-margin IDR drift`,
    );
    assert.equal(
      actual.converted_gbp_pence,
      exp.converted_gbp_pence,
      `${slug}: pre-margin GBP drift`,
    );
    assert.equal(
      actual.margin_pence,
      exp.margin_pence,
      `${slug}: margin pence drift (double-apply regression?)`,
    );
    assert.equal(
      actual.final_gbp_pence,
      exp.final_gbp_pence,
      `${slug}: final GBP drift — the catalogue + customer page must show this exact value`,
    );
    assertMathIsCanonical(slug, actual);
  }

  console.log('\n✅ register pricing regression tests passed');
}

try {
  main();
} catch (err) {
  console.error('\n❌ register pricing regression FAILED:\n', err.message);
  process.exit(1);
}
