// src/lib/im-cart/drafts-loader.ts
//
// ─────────────────────────────────────────────────────────────────────────
// HQ Drafts — loader for scraped evidence/normalized records.
// ─────────────────────────────────────────────────────────────────────────
//
// Reads from the sibling intelligence repo:
//   <workspace-root>/indoniseamade-intelligence/data/acquisition/<id>/
// Returns `DraftProduct` records derived from evidence.json
// (+ normalized.json when present).
//
// Honesty boundaries:
//   - This module READS the acquisition files; it never writes to them.
//   - No field is auto-filled on the DraftProduct side. Every attestable
//     field starts with `attested: false` and must be confirmed by the
//     founder through the editor.
//   - When normalized.json is absent (the realistic state on 2026-12-15),
//     the draft is built from evidence.json alone with more fields null.
//   - The flash-sale discovery price is populated into the reference
//     fields of the loader (title, images, brand) only; price_idr_normal
//     starts null — the founder types it after reading Shopee directly.

import fs from 'node:fs';
import path from 'node:path';
import type {
  DraftProduct,
  DraftImage,
  DraftVariant,
  DraftScrapedAttribute,
} from './drafts-types';

// ─────────────────────────────────────────────────────────────────────────
// Path resolution
// ─────────────────────────────────────────────────────────────────────────

const INTELLIGENCE_ENV_KEY = 'INDONISEAMADE_INTELLIGENCE_ROOT';

/** Resolve the intelligence repo root. Preference order:
 *   1. $INDONISEAMADE_INTELLIGENCE_ROOT (absolute)
 *   2. workspace-root sibling: ../../indoniseamade-intelligence from cwd
 *   3. workspace-root sibling: ../indoniseamade-intelligence from cwd
 *  Returns null if none exists on disk. */
function resolveIntelligenceRoot(): string | null {
  const envRoot = process.env[INTELLIGENCE_ENV_KEY];
  if (envRoot && fs.existsSync(envRoot)) return envRoot;

  const candidates = [
    path.resolve(process.cwd(), '..', '..', 'indoniseamade-intelligence'),
    path.resolve(process.cwd(), '..', 'indoniseamade-intelligence'),
    path.resolve(process.cwd(), 'indoniseamade-intelligence'),
    // Fallback: hop up to the typical workspace root (two parents) and
    // over to a sibling folder — covers dev server launched from apps/web.
    path.resolve(process.cwd(), '..', '..', '..', 'indoniseamade-intelligence'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function acquisitionDir(): string | null {
  const root = resolveIntelligenceRoot();
  if (!root) return null;
  const dir = path.join(root, 'data', 'acquisition');
  return fs.existsSync(dir) ? dir : null;
}

// ─────────────────────────────────────────────────────────────────────────
// Cache
// ─────────────────────────────────────────────────────────────────────────

const CACHE_TTL_MS = 60_000;
let cache: { at: number; drafts: DraftProduct[] } | null = null;

export function invalidateDraftsCache(): void {
  cache = null;
}

// ─────────────────────────────────────────────────────────────────────────
// Shape types for the incoming JSON (loose — we tolerate missing fields)
// ─────────────────────────────────────────────────────────────────────────

type EvidenceWrap<T> = { value: T; source?: string; note?: string };

type EvidenceJson = {
  schema_version?: string;
  acquired_at_utc?: string;
  source_url?: string;
  identity?: {
    product_id?: EvidenceWrap<number>;
    shop_id?: EvidenceWrap<number>;
    canonical_link?: EvidenceWrap<string>;
  };
  title?: EvidenceWrap<string>;
  description?: EvidenceWrap<string>;
  brand?: EvidenceWrap<{ id?: number; name?: string } | string | null>;
  variations_declared?: Array<{ axis_name?: string; options?: unknown[] }>;
  variants?: Array<{ label?: string; option_indexes?: number[] }>;
  attributes?: Array<{ label?: string; value?: string }>;
  images?: Array<{ index?: number; shopee_image_id?: string; url?: string }>;
  categories?: Array<{ id?: number; name?: string; link?: string }>;
};

type NormalizedJson = {
  product_id?: number;
  title?: {
    raw?: string;
    clean?: string;
  };
  description?: {
    clean?: string;
  };
  price?: {
    price_minor_idr_normal?: number | null;
    price_basis?: string;
  };
  country_of_manufacture_guess?: string;
};

// ─────────────────────────────────────────────────────────────────────────
// Readers
// ─────────────────────────────────────────────────────────────────────────

function safeReadJson<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const txt = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(txt) as T;
  } catch (err) {
    console.warn('[drafts-loader] parse failed:', filePath, err);
    return null;
  }
}

function brandName(ev: EvidenceJson): string | null {
  const raw = ev.brand?.value;
  if (!raw) return null;
  if (typeof raw === 'string') return raw || null;
  if (typeof raw === 'object' && raw && typeof raw.name === 'string') {
    return raw.name || null;
  }
  return null;
}

function buildImages(ev: EvidenceJson): DraftImage[] {
  const out: DraftImage[] = [];
  const seen = new Set<string>();
  for (const img of ev.images ?? []) {
    const url = (img.shopee_image_id ?? img.url ?? '').trim();
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push({
      url,
      rights_status: 'PENDING',
      role: out.length === 0 ? 'main' : 'gallery',
    });
  }
  return out;
}

function buildVariants(ev: EvidenceJson): DraftVariant[] {
  const out: DraftVariant[] = [];
  for (const v of ev.variants ?? []) {
    if (!v.label) continue;
    out.push({
      name: v.label,
      option_indexes: Array.isArray(v.option_indexes) ? v.option_indexes : undefined,
    });
  }
  return out;
}

function buildAttributes(ev: EvidenceJson): DraftScrapedAttribute[] {
  const out: DraftScrapedAttribute[] = [];
  for (const a of ev.attributes ?? []) {
    if (!a.label) continue;
    out.push({ label: a.label, value: a.value ?? '' });
  }
  return out;
}

function deriveDraftId(productId: number): string {
  const idStr = String(productId);
  const last4 = idStr.slice(-4).padStart(4, '0');
  return `IM-scrape-${last4}`;
}

function shopeeUrl(shopId: number, productId: number): string {
  return `https://shopee.co.id/product/${shopId}/${productId}`;
}

function loadOne(dir: string, productFolder: string): DraftProduct | null {
  const base = path.join(dir, productFolder);
  const ev = safeReadJson<EvidenceJson>(path.join(base, 'evidence.json'));
  if (!ev) return null;

  const productId = ev.identity?.product_id?.value ?? Number(productFolder);
  const shopId = ev.identity?.shop_id?.value ?? 0;
  if (!productId || !shopId) return null;

  const norm = safeReadJson<NormalizedJson>(path.join(base, 'normalized.json'));

  const titleRaw = ev.title?.value ?? '';
  const titleClean = norm?.title?.clean ?? titleRaw;
  const descriptionRaw = ev.description?.value ?? '';

  const now = new Date().toISOString();

  return {
    draft_id: deriveDraftId(productId),
    source: {
      platform: 'shopee',
      shop_id: shopId,
      product_id: productId,
      url: ev.identity?.canonical_link?.value ?? shopeeUrl(shopId, productId),
    },
    title_raw_id: titleRaw,
    title_clean_id: titleClean,
    title_en: { value: null, attested: false },
    description_raw_id: descriptionRaw,
    description_en: { value: null, attested: false },
    images: buildImages(ev),
    variants: buildVariants(ev),
    attributes_scraped: buildAttributes(ev),
    category_slug: { value: null, attested: false },
    brand: brandName(ev),
    country_of_manufacture: { value: null, attested: false },
    price_idr_normal: { value: null, attested: false },
    price_basis: 'indicative_reference',
    stock_status: { value: null, attested: false },
    stock_count: { value: null, attested: false },
    stock_basis: 'awaiting',
    weight_grams: { value: null, attested: false },
    dimensions_cm: null,
    publication_ready: false,
    created_at: ev.acquired_at_utc ?? now,
    updated_at: now,
    updated_by: 'scraper',
  };
}

// ─────────────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────────────

/** Scan the acquisition directory and return one DraftProduct per
 *  evidence.json found. Overlays persisted draft edits from the drafts
 *  store (not here — the API route composes). */
export function loadDraftsFromAcquisition(): DraftProduct[] {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.drafts;
  const dir = acquisitionDir();
  if (!dir) {
    cache = { at: Date.now(), drafts: [] };
    return [];
  }
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const drafts: DraftProduct[] = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    // Only numeric product-id folders (skip flash-sale-discovered.json etc.)
    if (!/^\d+$/.test(e.name)) continue;
    const d = loadOne(dir, e.name);
    if (d) drafts.push(d);
  }
  // Sort deterministically by product_id so the list page is stable.
  drafts.sort((a, b) => a.source.product_id - b.source.product_id);
  cache = { at: Date.now(), drafts };
  return drafts;
}

/** Diagnostic — surface which acquisition root (if any) resolved. */
export function describeDraftsLoader(): {
  intelligence_root: string | null;
  acquisition_dir: string | null;
  draft_count: number;
} {
  const drafts = loadDraftsFromAcquisition();
  return {
    intelligence_root: resolveIntelligenceRoot(),
    acquisition_dir: acquisitionDir(),
    draft_count: drafts.length,
  };
}
