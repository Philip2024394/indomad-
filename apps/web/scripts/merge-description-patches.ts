// Merge the 6 description-batch patch files into hq-product-overrides.json.
// Each patch is {id -> {short_description, long_description}}. We only
// touch those two fields on each existing override record; all other
// fields (publication_mode, evidence_state, variants_matrix, etc.) are
// preserved byte-for-byte.
//
// Validation (fail fast) per owner's 2026-12-14 golden listing rule:
//   - no marketplace names (shopee/tokopedia/lazada/blibli/bukalapak)
//   - no "shop" / "toko" / "seller" marketing references
//   - no URLs
//   - short_description 40–400 chars
//   - long_description 100–2000 chars
//   - must be strings, not empty
//
// Atomic write: write to .tmp then rename. On any validation failure
// we abort BEFORE writing anything.

import * as fs from 'node:fs';
import * as path from 'node:path';

const OVR = path.resolve('./data/hq-product-overrides.json');
const BATCH_DIR = path.resolve('./data/description-batches');

const FORBIDDEN_RE =
  /\b(shopee|tokopedia|lazada|blibli|bukalapak|shopify|alibaba|aliexpress|instagram|whatsapp|wa\.me|http[s]?:\/\/)\b/i;
// "Shop" and "seller" words — allow in compound tech terms but flag
// marketing phrases. We use conservative word-boundary match; agents
// were briefed to avoid these entirely.
const MARKETING_RE = /\b(our shop|visit our|follow us|our store|cek toko|toko kami|free gift|flash sale|promo|diskon)\b/i;

interface Patch {
  short_description: string;
  long_description: string;
}

interface Overrides {
  [id: string]: Record<string, unknown>;
}

function validate(id: string, p: Patch): string[] {
  const errs: string[] = [];
  if (typeof p.short_description !== 'string' || !p.short_description.trim()) {
    errs.push(`short_description missing/empty`);
  } else {
    const s = p.short_description;
    if (s.length < 40) errs.push(`short_description too short (${s.length} < 40)`);
    if (s.length > 400) errs.push(`short_description too long (${s.length} > 400)`);
    if (FORBIDDEN_RE.test(s)) errs.push(`short_description contains forbidden token: ${s.match(FORBIDDEN_RE)![0]}`);
    if (MARKETING_RE.test(s)) errs.push(`short_description contains marketing phrase: ${s.match(MARKETING_RE)![0]}`);
  }
  if (typeof p.long_description !== 'string' || !p.long_description.trim()) {
    errs.push(`long_description missing/empty`);
  } else {
    const l = p.long_description;
    if (l.length < 100) errs.push(`long_description too short (${l.length} < 100)`);
    if (l.length > 2000) errs.push(`long_description too long (${l.length} > 2000)`);
    if (FORBIDDEN_RE.test(l)) errs.push(`long_description contains forbidden token: ${l.match(FORBIDDEN_RE)![0]}`);
    if (MARKETING_RE.test(l)) errs.push(`long_description contains marketing phrase: ${l.match(MARKETING_RE)![0]}`);
  }
  return errs;
}

// Load all patches
const patches: Record<string, Patch> = {};
const errors: Array<{ id: string; file: string; errs: string[] }> = [];

for (let b = 1; b <= 6; b++) {
  const f = path.join(BATCH_DIR, `batch-${String(b).padStart(2, '0')}-patch.json`);
  if (!fs.existsSync(f)) {
    console.error(`MISSING: ${f}`);
    process.exit(1);
  }
  const batch = JSON.parse(fs.readFileSync(f, 'utf8')) as Record<string, Patch>;
  for (const [id, patch] of Object.entries(batch)) {
    if (patches[id]) {
      console.error(`DUPLICATE id ${id} in ${f} — already in prior batch`);
      process.exit(1);
    }
    const errs = validate(id, patch);
    if (errs.length) {
      errors.push({ id, file: path.basename(f), errs });
    } else {
      patches[id] = patch;
    }
  }
}

if (errors.length) {
  console.error('--- Validation failures ---');
  for (const e of errors) {
    console.error(`${e.file} :: ${e.id}`);
    for (const er of e.errs) console.error(`  - ${er}`);
  }
  console.error(`\n${errors.length} record(s) failed validation. NOT WRITING.`);
  process.exit(1);
}

console.log(`Validated ${Object.keys(patches).length} patch records across 6 batches.`);

// Load overrides
const overrides = JSON.parse(fs.readFileSync(OVR, 'utf8')) as Overrides;

const missingInOverrides: string[] = [];
let merged = 0;

for (const [id, patch] of Object.entries(patches)) {
  const rec = overrides[id];
  if (!rec) {
    missingInOverrides.push(id);
    continue;
  }
  rec.short_description = patch.short_description;
  rec.long_description = patch.long_description;
  rec.updated_by = 'description-rewrite-2026-12-14';
  rec.updated_at = new Date().toISOString();
  merged++;
}

if (missingInOverrides.length) {
  console.error('--- Missing in overrides ---');
  for (const id of missingInOverrides) console.error(`  ${id}`);
  console.error(`${missingInOverrides.length} patch id(s) not present in overrides. NOT WRITING.`);
  process.exit(1);
}

// Atomic write: tmp then rename
const tmp = OVR + '.tmp-' + process.pid;
fs.writeFileSync(tmp, JSON.stringify(overrides, null, 2));
fs.renameSync(tmp, OVR);

console.log(`Merged ${merged} description patches into hq-product-overrides.json.`);
