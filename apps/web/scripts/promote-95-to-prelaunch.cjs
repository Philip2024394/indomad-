// scripts/promote-95-to-prelaunch.js
//
// Owner directive 2026-12-14 (explicit): *"all 95 to published, treating
// them as PRE-LAUNCH research samples (like the 5 workshop ones)"*.
//
// What this does, idempotently, no network:
//   1. Reads apps/web/data/cycle4-image-library/_manifest.json for the
//      per-slug list of successfully downloaded images.
//   2. For every cycle4 slug it writes an override row in
//      apps/web/data/hq-product-overrides.json with:
//        - is_active: true
//        - publication_mode: 'published'
//        - image_urls: ['/api/hq-dev/cycle4-image/<slug>/1', …]
//        - updated_by: 'promote-95-to-prelaunch-2026-12-14'
//   3. Appends one audit entry per changed field to
//      apps/web/data/hq-product-audit.log.json.
//
// Honesty notes:
//   - image_urls point at the dev-only route /api/hq-dev/cycle4-image.
//     That route is gated by HQ_DEV_API_ENABLED (503 in production) and
//     carries X-Robots-Tag: noindex. Owner-authorised for local dev use.
//   - Research-sample notice on the product detail page already blocks
//     checkout and shows "not currently available for purchase". The
//     promotion flips public visibility, NOT purchase availability.
//   - Country of manufacture, price caveat, golden-rule descriptions,
//     and rights disclaimers on the catalogue records are unchanged.

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST_PATH = path.join(ROOT, 'data', 'cycle4-image-library', '_manifest.json');
const OVERRIDES_PATH = path.join(ROOT, 'data', 'hq-product-overrides.json');
const AUDIT_PATH = path.join(ROOT, 'data', 'hq-product-audit.log.json');

function readJson(p, fallback) {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return fallback;
  }
}

function atomicWrite(p, data) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, p);
}

function main() {
  const manifest = readJson(MANIFEST_PATH, null);
  if (!manifest || !Array.isArray(manifest.items)) {
    console.error('No image library manifest. Aborting.');
    process.exit(1);
  }

  // Group image indices by slug (only successfully downloaded ones).
  const bySlug = new Map();
  for (const it of manifest.items) {
    if (!it.download_ok) continue;
    if (!it.slug.startsWith('cycle4-')) continue;
    const arr = bySlug.get(it.slug) ?? [];
    arr.push(it.idx);
    bySlug.set(it.slug, arr);
  }
  for (const [slug, idxs] of bySlug) {
    idxs.sort((a, b) => a - b);
    bySlug.set(slug, idxs);
  }

  const overrides = readJson(OVERRIDES_PATH, {});
  const audit = readJson(AUDIT_PATH, []);
  const now = new Date().toISOString();
  const UPDATED_BY = 'promote-95-to-prelaunch-2026-12-14';

  let touched = 0;
  const auditEntries = [];

  for (const [slug, idxs] of bySlug) {
    const newImageUrls = idxs.map(
      (i) => `/api/hq-dev/cycle4-image/${slug}/${i}`,
    );
    const prev = overrides[slug] ?? {};

    const next = { ...prev };
    const changes = [];

    if (prev.is_active !== true) {
      changes.push({ field: 'is_active', before: prev.is_active ?? null, after: true });
      next.is_active = true;
    }
    if (prev.publication_mode !== 'published') {
      changes.push({
        field: 'publication_mode',
        before: prev.publication_mode ?? null,
        after: 'published',
      });
      next.publication_mode = 'published';
    }
    const prevUrlsJson = JSON.stringify(prev.image_urls ?? null);
    const nextUrlsJson = JSON.stringify(newImageUrls);
    if (prevUrlsJson !== nextUrlsJson) {
      changes.push({
        field: 'image_urls',
        before: prev.image_urls ?? null,
        after: newImageUrls,
      });
      next.image_urls = newImageUrls;
    }

    if (changes.length > 0) {
      next.updated_by = UPDATED_BY;
      next.updated_at = now;
      overrides[slug] = next;
      touched += 1;
      for (const c of changes) {
        auditEntries.push({
          product_id: slug,
          field_path: c.field,
          before: c.before,
          after: c.after,
          updated_by: UPDATED_BY,
          updated_at: now,
        });
      }
    }
  }

  if (touched === 0) {
    console.log('No changes needed.');
    return;
  }

  atomicWrite(OVERRIDES_PATH, overrides);
  atomicWrite(AUDIT_PATH, audit.concat(auditEntries));
  console.log(
    `Promoted ${touched} cycle4 records to PRE-LAUNCH published state with image_urls bound to the HQ dev image route.`,
  );
}

main();
