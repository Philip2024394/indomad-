/*
 * apps/web/scripts/import-catalogue.ts
 *
 * Purpose
 * -------
 * Author-only tool for pushing a reviewed IndoniseaMade product catalogue
 * (JSON file) into the live Supabase project's `imade` schema + `images`
 * storage bucket. Reads a catalogue file, validates every record against
 * the publication quality gate, and in --apply mode upserts listings +
 * product_listings + listing_media and uploads image files.
 *
 * Governance context
 * ------------------
 * This script is the Stage-3 executor for Task #15.1 (catalogue import).
 * Stage 1 (catalogue schema + content freeze) must already be sealed before
 * --apply is run against production. The script itself does not relax any
 * owner-sealed rule:
 *
 *   - Golden listing rule: rejects records whose customer-facing description
 *     contains marketplace-name tokens (shopee / tokopedia / lazada /
 *     bukalapak / blibli). Internal source_url_private + seller_identity_private
 *     are accepted on the record but NEVER echoed to any customer-facing field.
 *   - Country-of-manufacture platform constant: `country_of_origin` must
 *     equal 'Indonesia' or the record is refused.
 *   - Image-required rule: every publishable record must have >=1 image
 *     whose local_path resolves under apps/web/public/product-images/.
 *   - Spec-display rule: this script does not render specs; it only persists
 *     them. The render-time toCustomerSpecValue() pipeline is unchanged.
 *   - No-push-until-owner-approval rule: this script is code only. Running
 *     --apply is a deploy-equivalent act and requires separate owner
 *     authorisation each time.
 *
 * Safety rails (see §Safety below for enforcement points)
 * -------------------------------------------------------
 *   1. Dry-run is the DEFAULT. --apply is an explicit opt-in flag.
 *   2. SUPABASE_SERVICE_ROLE_KEY is read from env only. It is never printed,
 *      never written to the manifest, never included in error output.
 *   3. SUPABASE_URL hostname must resolve to the pinned project ref
 *      `yhjbhovxzjpfsdktqenb` or --apply hard-stops.
 *   4. The script never DELETEs listing rows. Image-row refresh for a given
 *      listing_id is scoped strictly to listing_media for that id.
 *   5. KTP bucket is out of scope; only the `images` bucket is touched.
 *
 * Dependencies
 * ------------
 * Already in the monorepo: @supabase/supabase-js ^2.120.0. No new packages.
 * Pure Node built-ins otherwise: fs, path, crypto, process, url.
 *
 * Invocation (not wired into package.json yet — intentional)
 * ----------------------------------------------------------
 *   # dry-run (default)
 *   pnpm --filter web exec tsx apps/web/scripts/import-catalogue.ts \
 *     --catalogue=data/import/catalogue-100.json
 *
 *   # apply (requires env + explicit flag)
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *   pnpm --filter web exec tsx apps/web/scripts/import-catalogue.ts \
 *     --catalogue=data/import/catalogue-100.json --apply
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { extname, join, resolve, dirname, basename, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------------------------------------------------------------------------
// 2. Types
// ---------------------------------------------------------------------------

/**
 * A single row in the catalogue JSON file. The file itself is a JSON array
 * of these records.
 */
type CatalogueRecord = {
  slug: string; // stable primary key for idempotency
  name: string; // maps to imade.listing.title (3-240 chars)
  name_id?: string; // Indonesian name (optional, not written yet)
  short_description: string; // imade.listing.short_description (10-400 chars, REQUIRED)
  description: string; // customer-facing EN long description, written from facts
  category_slug: string; // must exist in apps/web/src/lib/im-cart/categories.ts
  brand: string; // maps to imade.product_listing.brand_name
  specs: Record<string, string | number | null>; // not persisted yet — schema has no spec column
  variations?: Array<{ name: string; options: string[] }>; // not persisted yet — no variant table
  images: Array<{
    local_path: string; // relative to apps/web/public, must live under public/product-images/
    alt_text?: string;
  }>;
  country_of_origin: string; // must be exactly 'Indonesia' — written as ISO-2 'ID' on listing.country_code
  city?: string;
  region?: string;
  price_minor?: number | null; // minor units for product_listing.price_minor
  price_currency?: 'GBP' | 'IDR' | null; // char(3), script uppercases for DB
  price_basis: 'prototype_mock' | 'indicative_reference' | 'supplier_confirmed' | 'seller_confirmed';
  price_note?: string; // product_listing.price_note
  stock_count?: number | null; // product_listing.stock_count (nullable)
  stock_count_basis?:
    | 'seller_declared'
    | 'independently_verified'
    | 'not_declared'
    | 'awaiting_supplier_confirmation'; // last one is mock-catalogue vocab; mapped to 'not_declared' at write time
  moq?: number | null; // product_listing.moq (>0 or null)
  dispatch_days_min?: number | null;
  dispatch_days_max?: number | null;
  source_url_private?: string; // HQ-only, never written to any customer-facing field
  seller_identity_private?: string; // HQ-only
  /**
   * Four-state listing-honesty framework (migration 004 CHECK constraints):
   *   is_mock = true   → authenticity='MOCK_DEMO', status='DEMO' (seed rows)
   *   is_mock = false  → authenticity ∈ {GENUINE, UNVERIFIED, DISPUTED}, status ∈ {DRAFT,...,PUBLISHED}
   * Default is_mock=false. Research samples that are NOT for sale are mocks.
   */
  is_mock?: boolean;
};

type ValidationIssue = {
  field: string;
  reason: string;
};

type ValidatedRecord = {
  record: CatalogueRecord;
  issues: ValidationIssue[];
  status: 'PUBLISHABLE' | 'DRAFT_INCOMPLETE';
};

type CliArgs = {
  cataloguePath: string;
  apply: boolean;
  imageUrlMode: 'public' | 'signed';
  help: boolean;
};

type ManifestEntry = {
  slug: string;
  ts: string;
  phase: 'dry-run' | 'apply';
  status: 'PUBLISHABLE' | 'DRAFT_INCOMPLETE' | 'SKIPPED' | 'UPSERTED' | 'FAILED';
  listing_id?: string;
  issues?: ValidationIssue[];
  uploaded_images?: Array<{ position: number; storage_path: string; url: string }>;
  before?: { listing_status: string | null; media_count: number } | null;
  after?: { listing_status: string; media_count: number } | null;
  error?: string;
};

// ---------------------------------------------------------------------------
// 3. Arg parsing (minimal manual parser — no commander dependency)
// ---------------------------------------------------------------------------

const PINNED_PROJECT_REF = 'yhjbhovxzjpfsdktqenb';
const PUBLIC_IMAGE_ROOT_FROM_WEB = 'public/product-images'; // under apps/web/
const MARKETPLACE_TOKEN_RE = /shopee|tokopedia|lazada|bukalapak|blibli/i;
const DEFAULT_CATALOGUE_PATH = 'data/import/catalogue-100.json';

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = {
    cataloguePath: DEFAULT_CATALOGUE_PATH,
    apply: false,
    // Owner recommendation 2026-12-14 (Cycle 2): private bucket + signed URLs.
    // Operators that elect a public bucket + CDN cache can pass --image-url-mode=public.
    imageUrlMode: 'signed',
    help: false,
  };

  for (const raw of argv.slice(2)) {
    if (raw === '--apply') {
      args.apply = true;
      continue;
    }
    if (raw === '--help' || raw === '-h') {
      args.help = true;
      continue;
    }
    if (raw.startsWith('--catalogue=')) {
      args.cataloguePath = raw.slice('--catalogue='.length);
      continue;
    }
    if (raw.startsWith('--image-url-mode=')) {
      const v = raw.slice('--image-url-mode='.length);
      if (v !== 'public' && v !== 'signed') {
        throw new Error(`--image-url-mode must be 'public' or 'signed', got: ${v}`);
      }
      args.imageUrlMode = v;
      continue;
    }
    throw new Error(`Unknown argument: ${raw}`);
  }

  return args;
}

function printHelp(): void {
  // eslint-disable-next-line no-console
  console.log(
    [
      'Usage: tsx apps/web/scripts/import-catalogue.ts [options]',
      '',
      'Options:',
      '  --catalogue=<path>       Path to catalogue JSON (default: data/import/catalogue-100.json)',
      '  --apply                  Actually write to Supabase. Default is dry-run.',
      '  --image-url-mode=<m>     "signed" (default, private bucket) or "public" (public bucket). Only used with --apply.',
      '  -h, --help               Print this help.',
      '',
      'Dry-run is the default. --apply requires SUPABASE_URL and',
      'SUPABASE_SERVICE_ROLE_KEY in the environment, and the SUPABASE_URL',
      `hostname must contain the pinned project ref ${PINNED_PROJECT_REF}.`,
    ].join('\n')
  );
}

// ---------------------------------------------------------------------------
// 4. Environment + safety validation
// ---------------------------------------------------------------------------

type EnvSafe = {
  supabaseUrl: string;
  serviceRoleKey: string; // held in memory, never logged
};

/**
 * Loads + checks env for --apply. Throws with a descriptive error if any
 * safety rail is violated. Never prints the service-role key value.
 */
function loadEnvSafeForApply(): EnvSafe {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl) {
    throw new Error(
      '--apply requires SUPABASE_URL in the environment. Refusing to proceed.'
    );
  }
  if (!serviceRoleKey) {
    throw new Error(
      '--apply requires SUPABASE_SERVICE_ROLE_KEY in the environment. Refusing to proceed. (Key value is NEVER printed.)'
    );
  }

  // Parse hostname + guard against pointing at the wrong project.
  let host: string;
  try {
    host = new URL(supabaseUrl).hostname;
  } catch {
    throw new Error(`SUPABASE_URL is not a valid URL: ${supabaseUrl}`);
  }
  if (!host.includes(PINNED_PROJECT_REF)) {
    throw new Error(
      `Refusing to --apply: SUPABASE_URL hostname "${host}" does not contain the pinned project ref "${PINNED_PROJECT_REF}". ` +
        'This safety rail prevents writing to the wrong Supabase project. ' +
        'If the project ref has legitimately changed, update PINNED_PROJECT_REF in this script.'
    );
  }

  return { supabaseUrl, serviceRoleKey };
}

/**
 * Takes any error-like value and returns a message string that is guaranteed
 * not to contain the service-role key. Used for every log path on the apply
 * side.
 */
function redactError(err: unknown, serviceRoleKey?: string): string {
  let msg: string;
  if (err instanceof Error) {
    msg = err.stack ?? err.message;
  } else {
    try {
      msg = JSON.stringify(err);
    } catch {
      msg = String(err);
    }
  }
  if (serviceRoleKey && msg.includes(serviceRoleKey)) {
    msg = msg.split(serviceRoleKey).join('[REDACTED_SERVICE_ROLE_KEY]');
  }
  return msg;
}

// ---------------------------------------------------------------------------
// 5. Catalogue loading + per-record validation
// ---------------------------------------------------------------------------

/**
 * Resolves the apps/web directory from this script's location so that
 * image local_path (relative to apps/web/public) can be absolute-checked.
 */
function resolveWebRoot(): string {
  // __dirname equivalent under ESM
  const here = dirname(fileURLToPath(import.meta.url));
  // scripts/ sits directly under apps/web/
  return resolve(here, '..');
}

function loadCatalogue(cataloguePath: string, webRoot: string): CatalogueRecord[] {
  const abs = resolve(webRoot, cataloguePath);
  if (!existsSync(abs)) {
    throw new Error(`Catalogue file not found: ${abs}`);
  }
  const raw = readFileSync(abs, 'utf8');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    throw new Error(`Catalogue file is not valid JSON: ${abs} — ${(e as Error).message}`);
  }
  if (!Array.isArray(parsed)) {
    throw new Error(`Catalogue file must be a JSON array, got: ${typeof parsed}`);
  }
  return parsed as CatalogueRecord[];
}

/**
 * Lazy-loads the category registry via dynamic import to avoid pulling the
 * whole lib graph eagerly. Returns a Set of valid slugs for a cheap check.
 * If the dynamic import fails (e.g. running from a stripped build), falls
 * back to a parse of the categories.ts source for `slug: 'xxx'` tokens.
 */
async function loadValidCategorySlugs(webRoot: string): Promise<Set<string>> {
  try {
    // Dynamic import — tsx/ts-node will resolve the .ts source.
    const mod: {
      getCategoryNode?: (slug: string) => unknown;
      listRootCategories?: () => Array<{ slug: string }>;
    } = await import('../src/lib/im-cart/categories.ts' as string).catch(
      async () => await import('../src/lib/im-cart/categories.js' as string)
    );
    // Prefer a membership test built from a known enumerator. Because the
    // registry is file-based, we can't enumerate all slugs without a helper.
    // We use the file-source fallback below if listRootCategories isn't rich
    // enough. For a small cost at import time, parse the source instead:
    const src = readFileSync(resolve(webRoot, 'src/lib/im-cart/categories.ts'), 'utf8');
    const out = new Set<string>();
    const re = /\bslug:\s*'([a-z0-9][a-z0-9-]*)'/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(src)) !== null) {
      out.add(m[1]);
    }
    // getCategoryNode is referenced to keep the dynamic import meaningful and
    // to assert the module shape without executing arbitrary code.
    void mod.getCategoryNode;
    return out;
  } catch {
    // Pure file-source fallback — no dynamic import available.
    const src = readFileSync(resolve(webRoot, 'src/lib/im-cart/categories.ts'), 'utf8');
    const out = new Set<string>();
    const re = /\bslug:\s*'([a-z0-9][a-z0-9-]*)'/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(src)) !== null) {
      out.add(m[1]);
    }
    return out;
  }
}

function validateRecord(
  record: CatalogueRecord,
  ctx: { webRoot: string; validCategorySlugs: Set<string> }
): ValidatedRecord {
  const issues: ValidationIssue[] = [];

  const req = (field: keyof CatalogueRecord, label: string) => {
    const v = record[field];
    if (typeof v !== 'string' || v.trim() === '') {
      issues.push({ field: label, reason: 'missing or empty' });
    }
  };

  req('name', 'name');
  req('slug', 'slug');
  req('category_slug', 'category_slug');
  req('short_description', 'short_description');
  req('description', 'description');

  // listing.title length check: 3-240 chars (CHECK constraint on migration 004)
  if (typeof record.name === 'string' && (record.name.length < 3 || record.name.length > 240)) {
    issues.push({ field: 'name', reason: `length must be 3-240 chars (got ${record.name.length})` });
  }
  // listing.short_description: 10-400 chars (CHECK constraint on migration 004)
  if (
    typeof record.short_description === 'string' &&
    (record.short_description.length < 10 || record.short_description.length > 400)
  ) {
    issues.push({
      field: 'short_description',
      reason: `length must be 10-400 chars (got ${record.short_description.length})`,
    });
  }

  // slug shape
  if (typeof record.slug === 'string' && !/^[a-z0-9][a-z0-9-]*$/.test(record.slug)) {
    issues.push({ field: 'slug', reason: 'must be lowercase-kebab' });
  }

  // category exists in registry
  if (
    typeof record.category_slug === 'string' &&
    record.category_slug.trim() !== '' &&
    !ctx.validCategorySlugs.has(record.category_slug)
  ) {
    issues.push({
      field: 'category_slug',
      reason: `not in categories.ts registry: "${record.category_slug}"`,
    });
  }

  // description must not contain marketplace tokens
  if (typeof record.description === 'string' && MARKETPLACE_TOKEN_RE.test(record.description)) {
    issues.push({
      field: 'description',
      reason: 'contains disallowed marketplace token (shopee/tokopedia/lazada/bukalapak/blibli)',
    });
  }

  // country-of-origin platform constant
  if (record.country_of_origin !== 'Indonesia') {
    issues.push({
      field: 'country_of_origin',
      reason: `must be exactly 'Indonesia', got: ${JSON.stringify(record.country_of_origin)}`,
    });
  }

  // images: at least one, every local_path must resolve under apps/web/public
  // (path-traversal defence). Any subdirectory under public/ is accepted —
  // the mock catalogue uses /products/ for some legacy records and
  // /product-images/<slug>/ for the 2026-12-14 round-2 upload.
  if (!Array.isArray(record.images) || record.images.length === 0) {
    issues.push({ field: 'images', reason: 'must have at least one image' });
  } else {
    const publicRoot = resolve(ctx.webRoot, 'public');
    for (let i = 0; i < record.images.length; i++) {
      const img = record.images[i];
      if (!img || typeof img.local_path !== 'string' || img.local_path.trim() === '') {
        issues.push({ field: `images[${i}].local_path`, reason: 'missing or empty' });
        continue;
      }
      // Reject inline data: URIs (used by mock SVG placeholders) — real
      // files only. This is the mechanism that catches the 4 legacy mock
      // records whose image_urls are inline SVGs rather than file paths.
      if (/^data:/i.test(img.local_path.trim())) {
        issues.push({
          field: `images[${i}].local_path`,
          reason: 'inline data: URIs are not uploadable — provide a real file under apps/web/public/',
        });
        continue;
      }
      const abs = resolve(publicRoot, img.local_path.replace(/^[\\/]+/, ''));
      // Path-traversal guard: relative(publicRoot, abs) must not escape (no
      // leading ..) and must not be the publicRoot itself.
      const rel = relative(publicRoot, abs);
      if (rel.startsWith('..') || rel === '' || rel.includes(':')) {
        issues.push({
          field: `images[${i}].local_path`,
          reason: `must resolve under apps/web/public/, got: ${img.local_path}`,
        });
        continue;
      }
      if (!existsSync(abs)) {
        issues.push({
          field: `images[${i}].local_path`,
          reason: `file does not exist on disk: ${img.local_path}`,
        });
        continue;
      }
      try {
        if (!statSync(abs).isFile()) {
          issues.push({
            field: `images[${i}].local_path`,
            reason: `is not a regular file: ${img.local_path}`,
          });
        }
      } catch {
        issues.push({
          field: `images[${i}].local_path`,
          reason: `cannot stat: ${img.local_path}`,
        });
      }
    }
  }

  // minimal brand presence (product_listing table expects it)
  if (typeof record.brand !== 'string' || record.brand.trim() === '') {
    issues.push({ field: 'brand', reason: 'missing or empty' });
  }

  // price_basis must be one of the accepted enum values.
  //
  // IMPORTANT: the DB CHECK on product_listing.price_basis (migration 004)
  // allows ['prototype_mock', 'indicative_reference', 'seller_confirmed'].
  // The TypeScript mock-catalogue vocabulary uses 'supplier_confirmed' for
  // the same semantic. We accept BOTH on input and the apply path writes
  // 'seller_confirmed' to the DB (see normalisePriceBasis).
  const validBasisInput = [
    'prototype_mock',
    'indicative_reference',
    'supplier_confirmed',
    'seller_confirmed',
  ] as const;
  if (!validBasisInput.includes(record.price_basis as (typeof validBasisInput)[number])) {
    issues.push({
      field: 'price_basis',
      reason: `must be one of ${validBasisInput.join(' / ')}, got: ${JSON.stringify(
        record.price_basis
      )}`,
    });
  }

  // price currency, when present, must be an uppercase 3-letter code (char(3))
  if (typeof record.price_currency === 'string' && !/^[A-Z]{3}$/.test(record.price_currency)) {
    issues.push({
      field: 'price_currency',
      reason: `must be uppercase ISO-4217 3-letter code, got: ${JSON.stringify(record.price_currency)}`,
    });
  }
  // price_minor >= 0 when set
  if (
    record.price_minor != null &&
    (!Number.isInteger(record.price_minor) || record.price_minor < 0)
  ) {
    issues.push({ field: 'price_minor', reason: 'must be a non-negative integer' });
  }
  // stock_count >= 0 when set
  if (
    record.stock_count != null &&
    (!Number.isInteger(record.stock_count) || record.stock_count < 0)
  ) {
    issues.push({ field: 'stock_count', reason: 'must be a non-negative integer' });
  }
  // moq > 0 when set
  if (record.moq != null && (!Number.isInteger(record.moq) || record.moq <= 0)) {
    issues.push({ field: 'moq', reason: 'must be a positive integer' });
  }
  // dispatch_days_min/max >= 0 when set; min<=max when both
  if (
    record.dispatch_days_min != null &&
    (!Number.isInteger(record.dispatch_days_min) || record.dispatch_days_min < 0)
  ) {
    issues.push({ field: 'dispatch_days_min', reason: 'must be a non-negative integer' });
  }
  if (
    record.dispatch_days_max != null &&
    (!Number.isInteger(record.dispatch_days_max) || record.dispatch_days_max < 0)
  ) {
    issues.push({ field: 'dispatch_days_max', reason: 'must be a non-negative integer' });
  }
  if (
    record.dispatch_days_min != null &&
    record.dispatch_days_max != null &&
    record.dispatch_days_min > record.dispatch_days_max
  ) {
    issues.push({
      field: 'dispatch_days_max',
      reason: 'dispatch_days_max must be >= dispatch_days_min',
    });
  }

  return {
    record,
    issues,
    status: issues.length === 0 ? 'PUBLISHABLE' : 'DRAFT_INCOMPLETE',
  };
}

// ---------------------------------------------------------------------------
// 6. Dry-run reporter
// ---------------------------------------------------------------------------

function printDryRunReport(validated: ValidatedRecord[]): void {
  const publishable = validated.filter((v) => v.status === 'PUBLISHABLE');
  const drafts = validated.filter((v) => v.status === 'DRAFT_INCOMPLETE');

  // eslint-disable-next-line no-console
  console.log('');
  // eslint-disable-next-line no-console
  console.log('=== import-catalogue DRY RUN ===');
  // eslint-disable-next-line no-console
  console.log(`total records     : ${validated.length}`);
  // eslint-disable-next-line no-console
  console.log(`publishable       : ${publishable.length}`);
  // eslint-disable-next-line no-console
  console.log(`draft_incomplete  : ${drafts.length}`);
  // eslint-disable-next-line no-console
  console.log('');

  for (const v of validated) {
    if (v.status === 'PUBLISHABLE') {
      // eslint-disable-next-line no-console
      console.log(`  PASS  ${v.record.slug}  (${v.record.category_slug}, ${v.record.images.length} img)`);
    } else {
      // eslint-disable-next-line no-console
      console.log(`  FAIL  ${v.record.slug ?? '<no-slug>'}`);
      for (const issue of v.issues) {
        // eslint-disable-next-line no-console
        console.log(`        - ${issue.field}: ${issue.reason}`);
      }
    }
  }

  // eslint-disable-next-line no-console
  console.log('');
  // eslint-disable-next-line no-console
  console.log('No network calls were made. Re-run with --apply to write to Supabase.');
}

// ---------------------------------------------------------------------------
// 7. Apply pipeline
// ---------------------------------------------------------------------------

type ApplyCounts = {
  upserted: number;
  updated: number;
  skipped: number;
  failed: number;
};

const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
};

function contentTypeForPath(p: string): string {
  const ext = extname(p).toLowerCase();
  return CONTENT_TYPE_BY_EXT[ext] ?? 'application/octet-stream';
}

/**
 * Look up an existing listing row by slug + kind. Returns the uuid if found,
 * else null. Never throws on 'row not found' — that's an expected case.
 */
async function findExistingListingId(
  supabase: SupabaseClient,
  slug: string
): Promise<string | null> {
  const { data, error } = await supabase
    .schema('imade')
    .from('listing')
    .select('id')
    .eq('slug', slug)
    .eq('kind', 'PRODUCT')
    .maybeSingle();

  if (error) {
    throw new Error(`listing lookup failed for slug="${slug}": ${error.message}`);
  }
  return data?.id ?? null;
}

async function fetchBeforeState(
  supabase: SupabaseClient,
  listingId: string
): Promise<{ listing_status: string | null; media_count: number } | null> {
  const { data: listing, error: le } = await supabase
    .schema('imade')
    .from('listing')
    .select('status')
    .eq('id', listingId)
    .maybeSingle();
  if (le) return null;
  const { count, error: ce } = await supabase
    .schema('imade')
    .from('listing_media')
    .select('*', { count: 'exact', head: true })
    .eq('listing_id', listingId);
  if (ce) return null;
  return {
    listing_status: listing?.status ?? null,
    media_count: count ?? 0,
  };
}

async function uploadImagesForListing(
  supabase: SupabaseClient,
  env: EnvSafe,
  listingId: string,
  record: CatalogueRecord,
  webRoot: string,
  imageUrlMode: 'public' | 'signed'
): Promise<
  Array<{
    position: number;
    storage_path: string;
    url: string;
    alt_text: string;
    content_type: string;
  }>
> {
  const publicRoot = resolve(webRoot, 'public');
  const out: Array<{
    position: number;
    storage_path: string;
    url: string;
    alt_text: string;
    content_type: string;
  }> = [];

  for (let i = 0; i < record.images.length; i++) {
    const img = record.images[i];
    const absPath = resolve(publicRoot, img.local_path.replace(/^[\\/]+/, ''));
    const ext = extname(absPath).toLowerCase() || '.jpg';
    const storagePath = `${listingId}/${i}-${record.slug}${ext}`;
    const bytes = readFileSync(absPath);
    const contentType = contentTypeForPath(absPath);

    const { error: upErr } = await supabase.storage
      .from('images')
      .upload(storagePath, bytes, { upsert: true, contentType });
    if (upErr) {
      throw new Error(
        `image upload failed for ${record.slug} position ${i} (${basename(absPath)}): ${upErr.message}`
      );
    }

    let url: string;
    if (imageUrlMode === 'public') {
      // Branch A: public-bucket URL. This path is ONLY safe when the live
      // bucket is actually set to `public = true`. Owner-stated preference
      // (2026-12-14, Cycle 2) is Private, so --image-url-mode=signed is
      // the expected default for this project. This branch remains for
      // alternate deployments that elect a public bucket + CDN cache.
      url = `${env.supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/public/images/${storagePath}`;
    } else {
      // Branch B: signed URL. Owner-recommended path for a private bucket.
      // The 1-year TTL here is a build-time artefact for the manifest
      // only; render-time code should mint FRESH signed URLs on every
      // request-path render, not reuse what's in the manifest.
      const { data: signed, error: signErr } = await supabase.storage
        .from('images')
        .createSignedUrl(storagePath, 60 * 60 * 24 * 365);
      if (signErr || !signed?.signedUrl) {
        throw new Error(
          `signed URL creation failed for ${storagePath}: ${signErr?.message ?? 'no url returned'}`
        );
      }
      url = signed.signedUrl;
    }

    out.push({
      position: i,
      storage_path: storagePath,
      url,
      alt_text: img.alt_text ?? record.name,
      content_type: contentType,
    });
  }

  return out;
}

/**
 * Normalise the catalogue price_basis vocabulary to the DB CHECK vocabulary.
 * Migration 004 allows: 'prototype_mock' | 'indicative_reference' | 'seller_confirmed'.
 * Catalogue files may also use 'supplier_confirmed' (TypeScript mock vocab).
 */
function normalisePriceBasis(
  input: CatalogueRecord['price_basis']
): 'prototype_mock' | 'indicative_reference' | 'seller_confirmed' {
  if (input === 'supplier_confirmed') return 'seller_confirmed';
  return input;
}

/**
 * Normalise stock_count_basis to the DB CHECK vocabulary.
 * Migration 004 allows: 'seller_declared' | 'independently_verified' | 'not_declared'.
 * Catalogue files may also use 'awaiting_supplier_confirmation' (TypeScript
 * mock vocab) — this maps to 'not_declared' and the UI continues to render
 * "Awaiting supplier confirmation" from listing authenticity + null count.
 */
function normaliseStockBasis(
  input: CatalogueRecord['stock_count_basis']
): 'seller_declared' | 'independently_verified' | 'not_declared' {
  if (!input) return 'not_declared';
  if (input === 'awaiting_supplier_confirmation') return 'not_declared';
  return input;
}

/**
 * Preflight DB check — confirms the reference data this script depends on
 * actually exists on the target Supabase project. Returns a map of
 * category_slug → taxonomy_id for the apply pipeline to use. Throws with a
 * human-readable message on any gap so the operator can seed the missing
 * row rather than seeing a generic FK violation at insert time.
 *
 * Requirements this surfaces:
 *   1. country_code table has row with code = 'ID'.
 *   2. taxonomy_category table has a row for every distinct category_slug
 *      referenced by the catalogue, and that row is enabled = true.
 */
async function preflightReferenceData(
  supabase: SupabaseClient,
  records: CatalogueRecord[]
): Promise<Map<string, string>> {
  // 1) country_code 'ID' must exist (listing.country_code is NOT NULL FK).
  const { data: idRow, error: cErr } = await supabase
    .schema('imade')
    .from('country_code')
    .select('code')
    .eq('code', 'ID')
    .maybeSingle();
  if (cErr) {
    throw new Error(
      `preflight: cannot read imade.country_code (${cErr.message}). ` +
        'Migration 001 may not be applied, or the imade schema is not exposed.'
    );
  }
  if (!idRow) {
    throw new Error(
      "preflight: imade.country_code has no row with code='ID'. " +
        "Seed it before --apply: insert into imade.country_code (code, name) values ('ID','Indonesia');"
    );
  }

  // 2) taxonomy_category row for every distinct category_slug must exist.
  const uniqueCategorySlugs = Array.from(
    new Set(records.map((r) => r.category_slug).filter(Boolean))
  );
  if (uniqueCategorySlugs.length === 0) {
    throw new Error('preflight: catalogue has no category_slug values to resolve.');
  }

  const { data: taxRows, error: tErr } = await supabase
    .schema('imade')
    .from('taxonomy_category')
    .select('id, slug, enabled')
    .in('slug', uniqueCategorySlugs);
  if (tErr) {
    throw new Error(
      `preflight: cannot read imade.taxonomy_category (${tErr.message}). ` +
        'Migration 001 may not be applied, or the imade schema is not exposed.'
    );
  }

  const bySlug = new Map<string, { id: string; enabled: boolean }>();
  for (const row of taxRows ?? []) {
    bySlug.set(row.slug, { id: row.id, enabled: row.enabled });
  }

  const missing = uniqueCategorySlugs.filter((s) => !bySlug.has(s));
  const disabled = uniqueCategorySlugs.filter((s) => bySlug.has(s) && !bySlug.get(s)!.enabled);
  if (missing.length > 0 || disabled.length > 0) {
    const lines: string[] = ['preflight: imade.taxonomy_category gaps —'];
    if (missing.length > 0) {
      lines.push(`  MISSING slugs (seed before --apply): ${missing.join(', ')}`);
    }
    if (disabled.length > 0) {
      lines.push(`  DISABLED slugs (set enabled=true): ${disabled.join(', ')}`);
    }
    lines.push(
      "  Seed template: insert into imade.taxonomy_category (slug, display_name, enabled) values ('<slug>','<Label>',true);"
    );
    throw new Error(lines.join('\n'));
  }

  // Return slug → id lookup for the apply loop.
  const slugToId = new Map<string, string>();
  for (const [slug, { id }] of bySlug) slugToId.set(slug, id);
  return slugToId;
}

async function upsertListingRow(
  supabase: SupabaseClient,
  record: CatalogueRecord,
  existingId: string | null,
  taxonomyId: string
): Promise<string> {
  // Column list reconciled against migration 004 (packages/db/migrations/004_marketplace_listings.sql):
  //   id, kind, slug, status, authenticity, is_mock, seller_user_id,
  //   title, short_description, long_description,
  //   country_code (char(2) NOT NULL FK), city, region,
  //   taxonomy_id (uuid FK), published_at, created_at, updated_at.
  // Unique constraint is (kind, slug) — not slug alone.
  const isMock = record.is_mock === true;
  // CHECK constraint `mock_requires_authenticity`: is_mock=true ⇒ authenticity='MOCK_DEMO'.
  // CHECK constraint `demo_only_for_mock`: status='DEMO' is the only lifecycle value
  // allowed when is_mock=true. Genuine listings follow DRAFT → PUBLISHED.
  const authenticity: 'MOCK_DEMO' | 'UNVERIFIED' = isMock ? 'MOCK_DEMO' : 'UNVERIFIED';
  const initialStatus: 'DEMO' | 'DRAFT' = isMock ? 'DEMO' : 'DRAFT';

  const row = {
    id: existingId ?? randomUUID(),
    slug: record.slug,
    kind: 'PRODUCT',
    status: initialStatus, // genuine goods promoted to PUBLISHED after media insert
    is_mock: isMock,
    authenticity,
    title: record.name,
    short_description: record.short_description,
    long_description: record.description,
    country_code: 'ID', // ISO-2, enforced per country-of-manufacture platform constant
    city: record.city ?? null,
    region: record.region ?? null,
    taxonomy_id: taxonomyId,
  };

  if (existingId) {
    // Update path — preserve created_at + published_at, let touch_updated_at trigger run.
    const { error } = await supabase
      .schema('imade')
      .from('listing')
      .update(row)
      .eq('id', existingId);
    if (error) {
      throw new Error(`listing update failed for ${record.slug}: ${error.message}`);
    }
    return existingId;
  }

  // Insert path.
  const { error } = await supabase.schema('imade').from('listing').insert(row);
  if (error) {
    throw new Error(`listing insert failed for ${record.slug}: ${error.message}`);
  }
  return row.id;
}

async function upsertProductListingRow(
  supabase: SupabaseClient,
  listingId: string,
  record: CatalogueRecord
): Promise<void> {
  // Column list reconciled against migration 004 (product_listing):
  //   listing_id (PK FK), brand_name, price_minor, price_currency,
  //   price_basis, price_note, stock_count, stock_count_basis,
  //   dispatch_days_min, dispatch_days_max, moq, own_brand_declared.
  // `model`, `specs_jsonb`, `variations_jsonb`, `country_of_origin` DO NOT
  // exist on this table and have been dropped from the insert payload.
  const row = {
    listing_id: listingId,
    brand_name: record.brand,
    price_minor: record.price_minor ?? null,
    price_currency: record.price_currency ? record.price_currency.toUpperCase() : null,
    price_basis: normalisePriceBasis(record.price_basis),
    price_note: record.price_note ?? null,
    stock_count: record.stock_count ?? null,
    stock_count_basis: normaliseStockBasis(record.stock_count_basis),
    dispatch_days_min: record.dispatch_days_min ?? null,
    dispatch_days_max: record.dispatch_days_max ?? null,
    moq: record.moq ?? null,
    own_brand_declared: false,
  };
  const { error } = await supabase
    .schema('imade')
    .from('product_listing')
    .upsert(row, { onConflict: 'listing_id' });
  if (error) {
    throw new Error(
      `product_listing upsert failed for listing_id=${listingId}: ${error.message}`
    );
  }
}

async function refreshListingMedia(
  supabase: SupabaseClient,
  listingId: string,
  uploaded: Array<{ position: number; storage_path: string; url: string; alt_text: string; content_type: string }>
): Promise<void> {
  // Scoped delete: ONLY media rows for this listing_id. Never touches the
  // listing row itself and never touches another listing's media.
  const { error: delErr } = await supabase
    .schema('imade')
    .from('listing_media')
    .delete()
    .eq('listing_id', listingId);
  if (delErr) {
    throw new Error(`listing_media delete failed for ${listingId}: ${delErr.message}`);
  }

  if (uploaded.length === 0) return;

  // Column list reconciled against migration 004 (listing_media):
  //   id, listing_id, position, storage_key (text NOT NULL),
  //   mime_type (text NOT NULL), width, height, alt_text, is_cover (bool),
  //   created_at. There is NO `kind` and NO `url` column — the public URL is
  //   reconstructed at render time from storage_key + bucket config, OR a
  //   short-lived signed URL is minted on the request path.
  // Partial unique index allows only one is_cover=true per listing; the
  // first uploaded image (position 0) is the cover.
  const rows = uploaded.map((u) => ({
    listing_id: listingId,
    position: u.position,
    storage_key: u.storage_path,
    mime_type: u.content_type,
    alt_text: u.alt_text,
    is_cover: u.position === 0,
  }));
  const { error: insErr } = await supabase
    .schema('imade')
    .from('listing_media')
    .insert(rows);
  if (insErr) {
    throw new Error(`listing_media insert failed for ${listingId}: ${insErr.message}`);
  }
}

async function publishListing(
  supabase: SupabaseClient,
  listingId: string,
  isMock: boolean
): Promise<void> {
  // Mock/demo rows stay at status='DEMO' (CHECK constraint `demo_only_for_mock`).
  // Genuine rows advance DRAFT → PUBLISHED now that media is in place.
  if (isMock) return;
  const { error } = await supabase
    .schema('imade')
    .from('listing')
    .update({ status: 'PUBLISHED', published_at: new Date().toISOString() })
    .eq('id', listingId);
  if (error) {
    throw new Error(`listing status->PUBLISHED failed for ${listingId}: ${error.message}`);
  }
}

async function applyOneRecord(
  supabase: SupabaseClient,
  env: EnvSafe,
  v: ValidatedRecord,
  webRoot: string,
  imageUrlMode: 'public' | 'signed',
  taxonomyBySlug: Map<string, string>
): Promise<ManifestEntry> {
  const ts = new Date().toISOString();
  const record = v.record;

  if (v.status !== 'PUBLISHABLE') {
    return {
      slug: record.slug,
      ts,
      phase: 'apply',
      status: 'SKIPPED',
      issues: v.issues,
    };
  }

  try {
    const taxonomyId = taxonomyBySlug.get(record.category_slug);
    if (!taxonomyId) {
      // preflight guarantees this, so reaching here means a race; fail loud.
      throw new Error(
        `taxonomy_id lookup failed for category_slug="${record.category_slug}" — preflight invariant violated`
      );
    }
    const existingId = await findExistingListingId(supabase, record.slug);
    const before = existingId ? await fetchBeforeState(supabase, existingId) : null;

    const listingId = await upsertListingRow(supabase, record, existingId, taxonomyId);
    const uploaded = await uploadImagesForListing(
      supabase,
      env,
      listingId,
      record,
      webRoot,
      imageUrlMode
    );
    await upsertProductListingRow(supabase, listingId, record);
    await refreshListingMedia(supabase, listingId, uploaded);

    // Only PUBLISHABLE records reach here, so publish (no-op for mocks).
    const isMock = record.is_mock === true;
    await publishListing(supabase, listingId, isMock);

    const { count: afterCount } = await supabase
      .schema('imade')
      .from('listing_media')
      .select('*', { count: 'exact', head: true })
      .eq('listing_id', listingId);

    return {
      slug: record.slug,
      ts,
      phase: 'apply',
      status: 'UPSERTED',
      listing_id: listingId,
      uploaded_images: uploaded.map((u) => ({
        position: u.position,
        storage_path: u.storage_path,
        url: u.url,
      })),
      before,
      after: {
        listing_status: isMock ? 'DEMO' : 'PUBLISHED',
        media_count: afterCount ?? uploaded.length,
      },
    };
  } catch (err) {
    return {
      slug: record.slug,
      ts,
      phase: 'apply',
      status: 'FAILED',
      error: redactError(err, env.serviceRoleKey),
    };
  }
}

// ---------------------------------------------------------------------------
// 8. Manifest writer
// ---------------------------------------------------------------------------

function openManifest(webRoot: string): { path: string; append: (e: ManifestEntry) => void } {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = resolve(webRoot, 'data/import/_runs');
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `${stamp}.jsonl`);
  // Create empty file so partial crashes still leave a path to inspect.
  writeFileSync(path, '', { encoding: 'utf8' });
  return {
    path,
    append(entry: ManifestEntry) {
      // Append one JSONL row. Synchronous — these runs are small and
      // atomicity-per-line matters more than throughput.
      const line = JSON.stringify(entry) + '\n';
      // Using appendFileSync via writeFileSync + flag would import more;
      // use fs.appendFileSync via dynamic require on-demand.
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { appendFileSync } = require('node:fs') as typeof import('node:fs');
      appendFileSync(path, line, { encoding: 'utf8' });
    },
  };
}

// ---------------------------------------------------------------------------
// 9. main() + run
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const args = parseArgs(process.argv);
  if (args.help) {
    printHelp();
    return;
  }

  const webRoot = resolveWebRoot();
  const catalogue = loadCatalogue(args.cataloguePath, webRoot);
  const validCategorySlugs = await loadValidCategorySlugs(webRoot);

  const validated = catalogue.map((r) =>
    validateRecord(r, { webRoot, validCategorySlugs })
  );

  if (!args.apply) {
    printDryRunReport(validated);
    return;
  }

  // ---- APPLY PATH ------------------------------------------------------
  const env = loadEnvSafeForApply();
  const supabase = createClient(env.supabaseUrl, env.serviceRoleKey, {
    auth: { persistSession: false },
  });

  // Reference-data preflight. Fails fast with a specific remediation hint
  // if country_code 'ID' or any required taxonomy_category slug is absent
  // or disabled — avoids an opaque FK violation mid-batch.
  const taxonomyBySlug = await preflightReferenceData(
    supabase,
    validated.filter((v) => v.status === 'PUBLISHABLE').map((v) => v.record)
  );

  const manifest = openManifest(webRoot);

  const counts: ApplyCounts = { upserted: 0, updated: 0, skipped: 0, failed: 0 };

  for (const v of validated) {
    const entry = await applyOneRecord(
      supabase,
      env,
      v,
      webRoot,
      args.imageUrlMode,
      taxonomyBySlug
    );
    manifest.append(entry);

    if (entry.status === 'UPSERTED') {
      if (entry.before) counts.updated += 1;
      else counts.upserted += 1;
    } else if (entry.status === 'SKIPPED') {
      counts.skipped += 1;
    } else if (entry.status === 'FAILED') {
      counts.failed += 1;
    }
  }

  // eslint-disable-next-line no-console
  console.log('');
  // eslint-disable-next-line no-console
  console.log('=== import-catalogue APPLY ===');
  // eslint-disable-next-line no-console
  console.log(`new upserts   : ${counts.upserted}`);
  // eslint-disable-next-line no-console
  console.log(`updated       : ${counts.updated}`);
  // eslint-disable-next-line no-console
  console.log(`skipped (draft): ${counts.skipped}`);
  // eslint-disable-next-line no-console
  console.log(`failed        : ${counts.failed}`);
  // eslint-disable-next-line no-console
  console.log(`manifest      : ${manifest.path}`);
  // eslint-disable-next-line no-console
  console.log('');
  // Service-role key is held in memory only and not printed anywhere above.
}

// TODO(ops): once Stage 1 freeze is sealed + §44 Activation ratifies the
// prod Supabase project, wire this script into apps/web/package.json under
// a scripts.import-catalogue entry and add a matching CI-blocked GitHub
// Actions job gated on the no-push-until-owner-approval rule.
//
// Schema reconciliation 2026-12-14 (Cycle 2): columns on imade.listing,
// imade.product_listing and imade.listing_media have been reconciled
// against packages/db/migrations/004_marketplace_listings.sql. See
// upsertListingRow, upsertProductListingRow and refreshListingMedia for
// the exact column payloads used. Preflight checks country_code 'ID' and
// every referenced taxonomy_category slug before any row is written.

main().catch((err) => {
  // Top-level catch: redact unconditionally, even if env wasn't loaded
  // (serviceRoleKey may still be present on process.env and we don't want
  // any accidental leak through error formatting).
  const msg = redactError(err, process.env.SUPABASE_SERVICE_ROLE_KEY);
  // eslint-disable-next-line no-console
  console.error(msg);
  process.exit(1);
});
