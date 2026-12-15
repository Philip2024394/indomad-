// Prepare description-rewrite batch input files. Reads the LIVE catalogue
// + overrides + cycle4 provenance, assembles one record per publicly
// visible product, splits into 6 batches, and writes
// apps/web/data/description-batches/batch-NN-input.json.
//
// Used by the 2026-12-14 "Get products live" directive: agents read
// these batch files and produce fresh, professionalised English copy
// (product-only text) per the golden-listing rule.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { IM_MOCK_PRODUCTS } from '../src/lib/im-cart/mock-catalogue';
import { readOverrides, applyOverride } from '../src/lib/im-cart/hq-overrides';

const prov = JSON.parse(
  fs.readFileSync('./data/cycle4-research-provenance.json', 'utf8'),
);
const overrides = readOverrides();

const visible = IM_MOCK_PRODUCTS.filter((p) => {
  const o = overrides[p.id];
  if (!o) return false;
  if (o.publication_mode !== 'coming_soon') return false;
  if (o.is_active === false) return false;
  return true;
});

const records = visible.map((base) => {
  const o = overrides[base.id] ?? {};
  const merged = applyOverride(base, o);
  const p = prov[base.id] ?? null;
  const isCycle4 = base.id.startsWith('cycle4-');
  return {
    id: base.id,
    source: isCycle4 ? 'cycle4' : 'round2',
    current_name: merged.name,
    category_slug: merged.category_slug,
    source_category_breadcrumb: p ? p.source_category_breadcrumb : null,
    original_name_id: p ? p.original_name : null,
    original_description_id: p ? p.original_description : null,
    original_attributes: p ? p.original_attributes : null,
    original_variations: p ? p.original_variations : null,
    current_short_description: merged.short_description,
    current_long_description: merged.long_description,
    current_spec: merged.spec,
  };
});

console.log('Total visible records:', records.length);

const BATCHES = 6;
const perBatch = Math.ceil(records.length / BATCHES);
const outDir = './data/description-batches';
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

for (let b = 0; b < BATCHES; b++) {
  const slice = records.slice(b * perBatch, (b + 1) * perBatch);
  const f = path.join(outDir, `batch-${String(b + 1).padStart(2, '0')}-input.json`);
  fs.writeFileSync(f, JSON.stringify(slice, null, 2));
  console.log('Wrote', f, 'with', slice.length, 'records');
}
