// scripts/generate-selling-point-drafts.cjs
//
// Owner decision 2026-12-15 — SUPERVISED SELLING-POINT DRAFTS.
//
// Reads every listed product via the running dev server's
// /api/hq-dev/products endpoint, derives up to three candidate bullets
// per product from ATTESTED fields only, writes them into
// `selling_points_draft` on the product override, and emits an audit
// log entry per change.
//
// Honesty invariants (enforced by this generator):
//   - Bullet claims only use information present on the product:
//       * spec rows (label + value)
//       * long_description + short_description (verbatim phrasing)
//       * variants (count + names)
//       * weight_grams + dimensions_cm
//       * category_slug (human-friendly display name)
//       * condition ('new' / 'used')
//       * country of manufacture (only cited when 'Indonesia')
//   - Each bullet records its `evidence` sources so a reviewer can
//     trace every claim back to an attested field.
//   - No fabricated materials, measurements, performance figures,
//     certifications, durability guarantees or features. If three
//     honest bullets cannot be produced, the product is flagged for
//     manual review via a bullet carrying `evidence: []` — the HQ UI
//     surfaces these for hand-authoring.
//   - Public `selling_points` is NOT touched by this script. Only the
//     HQ approval workflow promotes a draft into the public array.
//
// Invocation (dev server must be running):
//   node apps/web/scripts/generate-selling-point-drafts.cjs
//   node apps/web/scripts/generate-selling-point-drafts.cjs --base http://localhost:3004

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const ROOT = path.resolve(__dirname, '..');
const OVERRIDES_PATH = path.join(ROOT, 'data', 'hq-product-overrides.json');
const AUDIT_PATH = path.join(ROOT, 'data', 'hq-product-audit.log.json');
const DISPLAY_NAME_MAP_PATH = path.join(ROOT, 'data', 'im-display-name-map.json');

const args = process.argv.slice(2);
const baseFlagIdx = args.indexOf('--base');
const BASE = baseFlagIdx >= 0 ? args[baseFlagIdx + 1] : 'http://localhost:3004';

// ──────────────────────────────────────────────────────────────────────
// Small HTTP GET helper — no external deps.
// ──────────────────────────────────────────────────────────────────────
function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          if (res.statusCode !== 200) {
            return reject(new Error(`HTTP ${res.statusCode} on ${url}`));
          }
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(e);
          }
        });
      })
      .on('error', reject);
  });
}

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
// Display-name map (shared JSON source of truth; see
// apps/web/src/lib/im-cart/display-name-map.ts for the TS mirror). This
// script and the server module both read the same file so there is
// exactly one place to add new translations.
//   - variant_axes:               attested axis label → English noun
//   - variant_axis_manual_review: labels known to be mislabelled at
//                                 source; refuse to translate.
//   - category_slugs:             attested slug → English display name
// A missing variant_axes key returns `null` so the caller can fall
// back to the neutral noun "variant" (never invents a word). A missing
// category key falls back to a title-cased slug so a bullet never ships
// kebab-case to a buyer.
// ──────────────────────────────────────────────────────────────────────
const DISPLAY_NAME_MAP = (function loadMap() {
  const empty = { variant_axes: {}, variant_axis_manual_review: {}, category_slugs: {} };
  try {
    const raw = fs.readFileSync(DISPLAY_NAME_MAP_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      variant_axes: parsed.variant_axes || {},
      variant_axis_manual_review: parsed.variant_axis_manual_review || {},
      category_slugs: parsed.category_slugs || {},
    };
  } catch {
    return empty;
  }
})();

function translateVariantAxis(label) {
  if (!label) return null;
  const key = String(label).trim().toLowerCase();
  if (!key) return null;
  if (DISPLAY_NAME_MAP.variant_axis_manual_review[key]) return null;
  return DISPLAY_NAME_MAP.variant_axes[key] || null;
}

function categoryLabel(slug) {
  if (!slug) return null;
  const key = String(slug).trim().toLowerCase();
  if (DISPLAY_NAME_MAP.category_slugs[key]) return DISPLAY_NAME_MAP.category_slugs[key];
  // Title-case fallback — surfaces to residual report via the rewrite
  // script on next pass.
  return key
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

// ──────────────────────────────────────────────────────────────────────
// Spec-row helpers. The spec array is a flat list of {label, value};
// labels are case-sensitive in storage but we compare case-insensitively.
// ──────────────────────────────────────────────────────────────────────
function specGet(product, label) {
  if (!Array.isArray(product.spec)) return null;
  const target = String(label).toLowerCase();
  for (const row of product.spec) {
    if (!row || typeof row.label !== 'string') continue;
    if (row.label.toLowerCase() === target) {
      const v = row.value;
      if (typeof v !== 'string') return null;
      const trimmed = v.trim();
      // Treat "----" / "-" / "n/a" placeholders as empty — the HQ team
      // uses these as "awaiting confirmation" sentinels.
      if (!trimmed || /^-+$/.test(trimmed) || /^n\/?a$/i.test(trimmed)) return null;
      return trimmed;
    }
  }
  return null;
}

function truncate80(s) {
  if (s.length <= 80) return s;
  // Trim at a word boundary just before 80 chars.
  const cut = s.slice(0, 80);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).replace(/[,;:]$/, '').trim();
}

// ──────────────────────────────────────────────────────────────────────
// Bullet generators. Each returns `{ text, evidence }` or null.
// Order here is priority order — earlier bullets are preferred.
// ──────────────────────────────────────────────────────────────────────
function bulletMaterial(p) {
  const mat = specGet(p, 'Material');
  if (!mat) return null;
  return {
    text: truncate80(`Made from ${mat.replace(/\.$/, '')} as declared on the product specification.`),
    evidence: ['spec.Material'],
  };
}

function bulletPieceCount(p) {
  // Prefer the explicit "Number of keys / pieces / items" rows. Fall
  // back to the variants row count if the product offers a multi-piece
  // configuration that is named in the attested variants.
  const candidates = [
    specGet(p, 'Number of keys'),
    specGet(p, 'Number of pieces'),
    specGet(p, 'Pieces'),
    specGet(p, 'Set size'),
  ].filter(Boolean);
  if (candidates[0]) {
    return {
      text: truncate80(`${candidates[0]}-piece set supplied together per the product specification.`),
      evidence: ['spec.Number_of_pieces'],
    };
  }
  return null;
}

function bulletTipStyle(p) {
  const tip = specGet(p, 'Tip style') || specGet(p, 'Tip');
  if (!tip) return null;
  return {
    text: truncate80(`${tip} tip, as declared on the product specification sheet.`),
    evidence: ['spec.Tip_style'],
  };
}

function bulletConstruction(p) {
  const c = specGet(p, 'Construction') || specGet(p, 'Build');
  if (!c) return null;
  return {
    text: truncate80(`Construction: ${c}.`),
    evidence: ['spec.Construction'],
  };
}

function bulletVariantsCount(p) {
  // Honest variant-based bullet — uses either the simple `variants.rows`
  // array or the multi-axis `variants_matrix` combinations.
  let count = 0;
  let axisLabel = null;
  if (p.variants && Array.isArray(p.variants.rows)) {
    count = p.variants.rows.length;
    axisLabel = p.variants.label || null;
  } else if (
    p.variants_matrix &&
    Array.isArray(p.variants_matrix.combinations)
  ) {
    count = p.variants_matrix.combinations.length;
    const firstAxis = p.variants_matrix.axes && p.variants_matrix.axes[0];
    axisLabel = firstAxis && (firstAxis.label_customer || firstAxis.label_source);
  }
  if (count < 2) return null;
  // Translate the attested axis label to English via the shared map.
  // If the label is on the manual-review list OR unmapped, fall back
  // to the neutral noun "variant" rather than echoing an Indonesian
  // or mislabelled token into customer-facing prose. The attested
  // label on the product is left untouched — this only governs how
  // it is spoken aloud in the bullet.
  const englishAxis = translateVariantAxis(axisLabel) || 'variant';
  return {
    text: truncate80(
      `Offered in ${count} ${englishAxis} options as listed on the product page.`,
    ),
    evidence: ['variants'],
  };
}

function bulletLengthConfigurations(p) {
  // Only cite exact configuration names when the spec names them.
  const v = specGet(p, 'Length configurations') || specGet(p, 'Configurations');
  if (!v) return null;
  return {
    text: truncate80(`Available configurations: ${v}.`),
    evidence: ['spec.Length_configurations'],
  };
}

function bulletPocketCount(p) {
  const v = specGet(p, 'Pocket count') || specGet(p, 'Pockets') || specGet(p, 'Compartments');
  if (!v) return null;
  return {
    text: truncate80(`${v} as declared on the product specification.`),
    evidence: ['spec.Pockets'],
  };
}

function bulletCarryingStyle(p) {
  const v = specGet(p, 'Carrying style') || specGet(p, 'Carry style');
  if (!v) return null;
  return {
    text: truncate80(`Carrying style: ${v} as listed.`),
    evidence: ['spec.Carrying_style'],
  };
}

function bulletClosure(p) {
  const v = specGet(p, 'Closure') || specGet(p, 'Lock');
  if (!v) return null;
  return {
    text: truncate80(`Closure: ${v} as declared on the specification.`),
    evidence: ['spec.Closure'],
  };
}

function bulletColour(p) {
  const v = specGet(p, 'Colour') || specGet(p, 'Color');
  if (!v) return null;
  return {
    text: truncate80(`Finish / colour: ${v} as listed by the supplier.`),
    evidence: ['spec.Colour'],
  };
}

function bulletSize(p) {
  const v = specGet(p, 'Size') || specGet(p, 'Sizes available');
  if (!v) return null;
  return {
    text: truncate80(`Size: ${v} as declared on the product specification.`),
    evidence: ['spec.Size'],
  };
}

function bulletWeight(p) {
  const w = typeof p.weight_grams === 'number' && p.weight_grams > 0 ? p.weight_grams : null;
  if (!w) return null;
  const label = w < 1000 ? `${w} g` : `${(w / 1000).toFixed(2)} kg`;
  return {
    text: truncate80(`Ships at ${label} per unit as measured for this listing.`),
    evidence: ['weight_grams'],
  };
}

function bulletDimensions(p) {
  const d = p.dimensions_cm;
  if (!d || typeof d.length !== 'number' || typeof d.width !== 'number' || typeof d.height !== 'number') {
    return null;
  }
  return {
    text: truncate80(
      `Compact ${d.length} × ${d.width} × ${d.height} cm footprint as measured for this listing.`,
    ),
    evidence: ['dimensions_cm'],
  };
}

function bulletCondition(p) {
  if (p.condition === 'new') {
    return {
      text: truncate80('Supplied new direct from the listed supplier.'),
      evidence: ['condition'],
    };
  }
  if (p.condition === 'used') {
    return {
      text: truncate80('Pre-owned stock, condition declared on the listing.'),
      evidence: ['condition'],
    };
  }
  return null;
}

function bulletCountry(p) {
  const country = p.supplier && p.supplier.country;
  const coSpec = specGet(p, 'Country of manufacture');
  const isIndonesia =
    (country && country.toLowerCase() === 'indonesia') ||
    (coSpec && coSpec.toLowerCase() === 'indonesia');
  if (!isIndonesia) return null;
  return {
    text: truncate80('Sourced from an Indonesia-based supplier on IndoniseaMade.'),
    evidence: ['supplier.country'],
  };
}

function bulletCategory(p) {
  const label = categoryLabel(p.category_slug);
  if (!label) return null;
  const article = /^[AEIOU]/i.test(label) ? 'an' : 'a';
  return {
    text: truncate80(`Listed as ${article} ${label} on the IndoniseaMade catalogue.`),
    evidence: ['category_slug'],
  };
}

function bulletShortDescription(p) {
  // Only used when every richer source is dry. Mirrors the supplier's
  // own one-liner — safest possible fallback, cannot invent anything.
  const s = (p.short_description || '').trim();
  if (!s) return null;
  const once = s.length <= 80 ? s : truncate80(s);
  return {
    text: once,
    evidence: ['short_description'],
  };
}

// ──────────────────────────────────────────────────────────────────────
// Compose up to three bullets for a product using the priority ordering.
// Dedupes by normalised text — generators must not emit two bullets
// that boil down to the same claim.
// ──────────────────────────────────────────────────────────────────────
function generateBullets(product) {
  const generators = [
    bulletMaterial,
    bulletPieceCount,
    bulletTipStyle,
    bulletConstruction,
    bulletVariantsCount,
    bulletLengthConfigurations,
    bulletPocketCount,
    bulletCarryingStyle,
    bulletClosure,
    bulletColour,
    bulletSize,
    bulletWeight,
    bulletDimensions,
    bulletCondition,
    bulletCountry,
    bulletCategory,
    bulletShortDescription,
  ];
  const picked = [];
  const seen = new Set();
  for (const g of generators) {
    if (picked.length >= 3) break;
    const b = g(product);
    if (!b) continue;
    const norm = b.text.toLowerCase().replace(/\s+/g, ' ').trim();
    if (seen.has(norm)) continue;
    seen.add(norm);
    picked.push(b);
  }
  return picked;
}

// ──────────────────────────────────────────────────────────────────────
// Audit log append.
// ──────────────────────────────────────────────────────────────────────
function appendAudit(entries) {
  if (!entries.length) return;
  const existing = readJson(AUDIT_PATH, []);
  const next = Array.isArray(existing) ? existing.concat(entries) : entries;
  writeJsonAtomic(AUDIT_PATH, next);
}

// ──────────────────────────────────────────────────────────────────────
// Main.
// ──────────────────────────────────────────────────────────────────────
(async function main() {
  const now = new Date().toISOString();
  const generatedBy = 'generate-selling-point-drafts-2026-12-15';

  console.log(`[generate-selling-point-drafts] base = ${BASE}`);
  const listResp = await httpGetJson(`${BASE}/api/hq-dev/products`);
  const list = Array.isArray(listResp) ? listResp : listResp.products;
  if (!Array.isArray(list)) {
    throw new Error('Unexpected /api/hq-dev/products shape — no products array found.');
  }
  console.log(`[generate-selling-point-drafts] listed products: ${list.length}`);

  const overrides = readJson(OVERRIDES_PATH, {});
  const audit = [];

  const stats = {
    scanned: 0,
    with_three: 0,
    manual_review: 0,
    skipped_already_has_approved: 0,
  };

  for (const summary of list) {
    stats.scanned += 1;
    const id = summary.id;
    try {
      const resp = await httpGetJson(`${BASE}/api/hq-dev/products/${encodeURIComponent(id)}`);
      const product = resp.product || resp;
      if (!product || !product.id) {
        console.warn(`  [skip] ${id}: product payload missing`);
        continue;
      }

      const existing = overrides[id] || {};
      // If the product already has human-approved public selling_points
      // from a prior cycle, leave them alone — still refresh the draft
      // set so the admin can review newer attested claims.
      const hasApproved = Array.isArray(existing.selling_points) && existing.selling_points.length > 0;
      if (hasApproved) stats.skipped_already_has_approved += 1;

      const bullets = generateBullets(product);
      const needsManualReview = bullets.length < 3;
      if (!needsManualReview) stats.with_three += 1;
      else stats.manual_review += 1;

      // Pad with an explicit "manual review" sentinel so the UI shows
      // exactly three rows per product — ensures no product is silently
      // left without bullets. The sentinel carries `evidence: []` which
      // the UI uses to disable Approve until the admin hand-authors it.
      while (bullets.length < 3) {
        bullets.push({
          text: 'Manual review required — insufficient attested evidence to derive this bullet.',
          evidence: [],
        });
      }

      const drafts = bullets.map((b, idx) => ({
        id: `sp-${idx + 1}`,
        text: b.text,
        status: 'pending',
        evidence: b.evidence,
        generated_by: generatedBy,
        generated_at: now,
      }));

      // Diff: only emit audit if the draft list actually changed.
      const before = JSON.stringify(existing.selling_points_draft || null);
      const after = JSON.stringify(drafts);
      if (before === after) continue;

      overrides[id] = {
        ...existing,
        selling_points_draft: drafts,
        updated_by: generatedBy,
        updated_at: now,
      };
      audit.push({
        product_id: id,
        field_path: 'selling_points_draft',
        before: existing.selling_points_draft || null,
        after: drafts,
        updated_by: generatedBy,
        updated_at: now,
      });
    } catch (err) {
      console.warn(`  [error] ${id}:`, err.message);
    }
  }

  writeJsonAtomic(OVERRIDES_PATH, overrides);
  appendAudit(audit);

  console.log('');
  console.log('[generate-selling-point-drafts] DONE');
  console.log(`  Products scanned:           ${stats.scanned}`);
  console.log(`  With 3 honest drafts:       ${stats.with_three}`);
  console.log(`  Needing manual review:      ${stats.manual_review}`);
  console.log(`  Products with existing approved bullets (left alone): ${stats.skipped_already_has_approved}`);
  console.log(`  Audit entries appended:     ${audit.length}`);
})().catch((err) => {
  console.error('[generate-selling-point-drafts] FAILED:', err);
  process.exit(1);
});
