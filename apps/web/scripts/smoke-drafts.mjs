// scripts/smoke-drafts.mjs
//
// End-to-end smoke test for the HQ Drafts pipeline.
// Uses jiti to load the TypeScript store at runtime.
// Run from the workspace root: `node apps/web/scripts/smoke-drafts.mjs`.

import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

// Run from workspace root so the DATA_DIR resolution (apps/web/data) works.
const scriptDir = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([a-z]:)/i, '$1'));
const workspaceRoot = path.resolve(scriptDir, '..', '..', '..');
process.chdir(workspaceRoot);
console.log('cwd:', process.cwd());

const jitiPath = path.join(
  workspaceRoot,
  'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti',
);
const require = createRequire(path.join(workspaceRoot, 'apps/web/package.json'));
const jiti = require(jitiPath)(path.join(workspaceRoot, 'apps/web'), {
  interopDefault: true,
  esmResolve: true,
});

const storePath = path.join(workspaceRoot, 'apps/web/src/lib/im-cart/drafts-store.ts');
const store = jiti(storePath);

const {
  getAllDrafts,
  patchDraft,
  publishDraft,
  listBlockers,
  computeBadges,
  listPublishedDrafts,
} = store;

const all = getAllDrafts();
console.log(`Loaded ${all.length} drafts.`);
if (all.length === 0) {
  console.error('ERR: no drafts loaded.');
  process.exit(1);
}

const target = all[0];
console.log(`Target: ${target.draft_id} (${target.source.product_id})`);
console.log('Initial blockers:');
for (const b of listBlockers(target)) console.log('  -', b);
console.log('Initial badges:', computeBadges(target).map(b => `${b.key}:${b.state}`).join(' '));

// Patch with a full attestation.
const attested = JSON.parse(JSON.stringify(target));
attested.title_en = { value: 'Smoke-test attested English title', attested: true };
attested.description_en = {
  value:
    'Smoke-test description. The product is a hand-held item with ceramic body and a specified weight; variants are listed. The founder has composed this copy themselves from facts observable on the source page. No banned promotional terms appear in the English copy.',
  attested: true,
};
attested.category_slug = { value: 'tools-and-industrial', attested: true };
attested.country_of_manufacture = { value: 'other', attested: true };
attested.price_idr_normal = { value: 199000, attested: true };
attested.stock_status = { value: 'in_stock', attested: true };
if (attested.images.length === 0) {
  attested.images = [
    { url: 'https://example.invalid/t.jpg', rights_status: 'APPROVED', rights_basis: 'supplier_brand_free', role: 'main' },
  ];
} else {
  attested.images = attested.images.map((img, i) => ({
    ...img,
    rights_status: 'APPROVED',
    rights_basis: 'supplier_brand_free',
    role: i === 0 ? 'main' : 'gallery',
  }));
}

const saved = patchDraft(target.draft_id, attested, 'smoke-test');
if (!saved) { console.error('patchDraft returned null'); process.exit(1); }
const postBlockers = listBlockers(saved);
console.log('Post-attestation blockers:', postBlockers);
console.log('publication_ready:', saved.publication_ready);
if (postBlockers.length > 0) { console.error('ERR: blockers not cleared'); process.exit(1); }

const pub = publishDraft(target.draft_id, 'smoke-test');
console.log('Publish:', pub.ok ? `OK → ${pub.record.product_id} (${pub.record.publication_mode})` : `FAIL: ${pub.error}`);
if (!pub.ok) process.exit(1);

const publishedFile = path.join(workspaceRoot, 'apps/web/data/drafts-published.json');
if (!fs.existsSync(publishedFile)) { console.error('ERR: drafts-published.json missing'); process.exit(1); }
const records = listPublishedDrafts();
console.log(`drafts-published.json: ${records.length} record(s), last = ${records[records.length-1].product_id}`);

// Imported-brand detection check — swap brand and re-derive badges.
const importedCheck = JSON.parse(JSON.stringify(target));
importedCheck.brand = 'Makita X-500';
const importedMarkerFile = jiti(path.join(workspaceRoot, 'apps/web/src/lib/im-cart/imported-brand-markers.ts'));
const marker = importedMarkerFile.detectImportedBrand(importedCheck.brand, importedCheck.title_raw_id);
console.log(`Imported-brand detector on brand "${importedCheck.brand}" → ${marker ?? 'null'}`);
if (marker !== 'makita') { console.error('ERR: expected "makita" marker'); process.exit(1); }

// Banned-token check
const banned = importedMarkerFile.detectBannedPromoToken('Buy this now — flash sale, murah!');
console.log(`Banned-token detector → ${banned ?? 'null'}`);
if (!banned) { console.error('ERR: expected banned token to fire'); process.exit(1); }

// Coming-soon gate: a draft with price_basis=indicative_reference publishes as coming_soon
const published = records[records.length - 1];
if (published.publication_mode !== 'coming_soon') {
  console.error(`ERR: expected coming_soon (indicative_reference path), got ${published.publication_mode}`);
  process.exit(1);
}

console.log('\n✓ All smoke-test assertions passed.');
