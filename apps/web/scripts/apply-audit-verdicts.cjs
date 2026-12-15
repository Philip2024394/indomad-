#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
//
// scripts/apply-audit-verdicts.cjs
//
// ─────────────────────────────────────────────────────────────────────
// Owner directive 2026-12-14 (EXECUTION ORDER — MOVE FROM AUDIT TO
// DEVELOPMENT CATALOGUE DELIVERY), step 3:
//
//   "The 36 FLAG products: Do not publish these records. Preserve
//    their original research and provenance. Record the exact reason
//    each product was flagged. Exclude unsuitable and trademark-risk
//    listings from the development catalogue."
//
// This script reads the structured audit verdicts
// (apps/web/data/description-audit-verdicts-2026-12-14.json) and
// applies the FLAG decision to apps/web/data/hq-product-overrides.json:
//
//   For every FLAG verdict:
//     publication_mode    → 'hidden'
//     is_active           → false
//     trademark_risk      → true   (when verdict note mentions a
//                                   trademark; else untouched)
//     trademark_risk_note → the audit note (verbatim, truncated to 500)
//
// Research files (cycle4-research-provenance.json, batch inputs, the
// mock catalogue entries themselves) are NOT touched — the verdict JSON
// IS the provenance.
//
// Atomic: tmp-write + rename. Appends one audit-log entry per change.
// Idempotent: running twice makes no further changes (skips rows where
// the target field already matches).
//
// Honesty boundary:
//   - NEVER writes PASS/REWRITE rows as published. Step 1/2/4 are
//     handled elsewhere.
//   - FLAG means "do not publish on dev app"; it does not delete the
//     record from the catalogue, and it does not delete the research
//     provenance. The audit chain is preserved.
// ─────────────────────────────────────────────────────────────────────

const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const VERDICTS = path.join(DATA_DIR, 'description-audit-verdicts-2026-12-14.json');
const OVERRIDES = path.join(DATA_DIR, 'hq-product-overrides.json');
const AUDIT = path.join(DATA_DIR, 'hq-product-audit.log.json');

const APPLY = process.argv.includes('--apply');
const UPDATED_BY = 'audit-verdicts-apply-2026-12-14';

// --- Trademark detection ----------------------------------------------
// If the verdict note explicitly references a trademark / brand / IP
// problem, set trademark_risk=true. Otherwise (live animal, FMCG resale,
// non-Indonesia origin, counterfeit-pattern), leave trademark_risk alone
// and lean on publication_mode='hidden' + is_active=false alone.
const TM_PATTERNS = [
  /trademark/i,
  /brand\b/i,
  /sub-brand/i,
  /Nike|Adidas|Ferrari|Marvel|Spider-Man|Pokemon|Sanrio|Kuromi|Hello Kitty/i,
  /Doraemon|Disney|Lilo|Stitch|Pinkfong|Baby Shark|Crocs|POLO|Ralph Lauren/i,
  /Honda|Yamaha|Scania|Scoopy|NMAX|Aerox|PCX|Vario|Beat/i,
  /Decathlon|OXELO|FOXER|Airwheel|Polytron|MIXIO|Victor|Li-Ning|Yonex|SJRC|Huina/i,
  /Sunco|Soklin|So Klin|Wings|Rinso|Molto|Lifebuoy|PRENAGEN|Kalbe/i,
  /Mercedes-AMG|Schylling|Needoh|Ji Chang Wook|Antam|Logam Mulia/i,
];
function isTrademarkVerdict(note) {
  if (!note) return false;
  return TM_PATTERNS.some((re) => re.test(note));
}

function readJson(p, fallback) {
  try {
    if (!fs.existsSync(p)) return fallback;
    const txt = fs.readFileSync(p, 'utf8');
    return JSON.parse(txt);
  } catch (e) {
    console.error(`[fatal] failed to parse ${p}:`, e.message);
    process.exit(1);
  }
}

function atomicWriteJson(p, data) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, p);
}

function main() {
  const verdictsFile = readJson(VERDICTS, null);
  if (!verdictsFile || !verdictsFile.verdicts) {
    console.error('[fatal] verdicts JSON missing or malformed.');
    process.exit(1);
  }
  const overrides = readJson(OVERRIDES, {});
  const auditLog = readJson(AUDIT, []);
  const now = new Date().toISOString();

  const flagEntries = Object.entries(verdictsFile.verdicts).filter(
    ([, v]) => v.verdict === 'FLAG',
  );
  // REWRITE records contain invented specs. They MUST NOT be publicly
  // visible until step 2 of the directive rewrites them from source
  // evidence. Hide them explicitly — the merge layer is permissive by
  // default (missing publication_mode on a non-research record falls
  // back to 'published'), so we need an explicit hidden assignment.
  const rewriteEntries = Object.entries(verdictsFile.verdicts).filter(
    ([, v]) => v.verdict === 'REWRITE',
  );

  const changes = [];
  const skipped = [];
  let newAudit = [];

  function applyRow(productId, targetMode, trademarkRisk, note) {
    const prev = overrides[productId] ?? {};
    const diff = {};
    if (prev.publication_mode !== targetMode) diff.publication_mode = targetMode;
    const targetActive = targetMode !== 'hidden';
    if (prev.is_active !== targetActive) diff.is_active = targetActive;
    if (trademarkRisk) {
      if (prev.trademark_risk !== true) diff.trademark_risk = true;
      if (prev.trademark_risk_note !== note) diff.trademark_risk_note = note;
    }
    if (Object.keys(diff).length === 0) {
      skipped.push({ id: productId, reason: `already ${targetMode}` });
      return;
    }
    const next = { ...prev, ...diff, updated_by: UPDATED_BY, updated_at: now };
    overrides[productId] = next;
    for (const [field, after] of Object.entries(diff)) {
      newAudit.push({
        product_id: productId,
        field_path: field,
        before: prev[field] ?? null,
        after,
        updated_by: UPDATED_BY,
        updated_at: now,
      });
    }
    changes.push({ id: productId, diff, targetMode });
  }

  for (const [productId, v] of flagEntries) {
    const note = v.notes ? String(v.notes).slice(0, 500) : 'FLAG per 2026-12-14 audit.';
    const tm = isTrademarkVerdict(v.notes);
    applyRow(productId, 'hidden', tm, note);
  }

  // Hide REWRITE records until their descriptions are rewritten from
  // source evidence (step 2 of the EXECUTION ORDER). Trademark_risk is
  // not set — REWRITE is a description-quality issue, not a trademark
  // issue.
  for (const [productId] of rewriteEntries) {
    applyRow(productId, 'hidden', false, null);
  }

  // Summary
  console.log('\n=== apply-audit-verdicts ===');
  console.log(`Verdicts loaded:       ${Object.keys(verdictsFile.verdicts).length}`);
  console.log(`FLAG verdicts:         ${flagEntries.length}`);
  console.log(`Rows to change:        ${changes.length}`);
  console.log(`Rows already correct:  ${skipped.length}`);
  console.log(`Audit entries to add:  ${newAudit.length}`);

  if (changes.length === 0) {
    console.log('\nNo changes needed. Overrides already reflect FLAG verdicts.');
    return;
  }

  // Preview up to 5 rows
  console.log('\nPreview (first 5):');
  for (const c of changes.slice(0, 5)) {
    console.log(`  ${c.id}`);
    console.log(`    diff:`, JSON.stringify(c.diff));
  }

  if (!APPLY) {
    console.log('\n(dry run — pass --apply to write)');
    return;
  }

  // Atomic writes
  atomicWriteJson(OVERRIDES, overrides);
  atomicWriteJson(AUDIT, auditLog.concat(newAudit));

  console.log(`\nWrote ${OVERRIDES}`);
  console.log(`Appended ${newAudit.length} entries to ${AUDIT}`);
  console.log('Done.');
}

main();
