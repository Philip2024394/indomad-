// src/app/hq/products/cycle4-image-samples/page.tsx
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Cycle 4 Image Sample Viewer (HQ-INTERNAL-ONLY)
// Owner-sealed directive 2026-12-14.
// ─────────────────────────────────────────────────────────────────────────
//
// Scope
// -----
// Read-only inspection of the 15-image (5 products × 3 images) cycle 4
// sample downloaded under owner directive 2026-12-14. Lets the owner
// confirm visual quality, classify each image (watermark, seller
// branding, promotional overlay, unclear) and decide per-product whether
// to proceed with the remaining 80 products / 642 image URLs.
//
// Honesty boundaries
// ------------------
//   - RIGHTS: images are HQ-INTERNAL-ONLY. Image rights across all
//     sellers are UNVERIFIED. This is NOT blanket republication
//     permission. Customer-facing display remains BLOCKED.
//   - BRAND-BURN: pixels are shown exactly as fetched. No auto-crop,
//     mask, resize, recolour or watermark removal has been performed.
//     Genuine manufacturer branding must be preserved.
//   - This page is read-only. Classifications live in
//     apps/web/data/cycle4-image-samples/_manifest.json and are edited
//     by hand until the HQ admin surface lands.
//
// Route protection
// ----------------
//   - dynamic = 'force-dynamic' so the env check runs every request.
//   - notFound() in production.
//   - robots: noindex / nofollow.
//   - Images are streamed from /api/hq-dev/cycle4-sample-image/..., not
//     served from /public.
//
// Data path
// ---------
//   apps/web/data/cycle4-image-samples/_manifest.json
//   apps/web/data/cycle4-research-provenance.json (for source refs)

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import fs from 'node:fs';
import path from 'node:path';
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Cycle 4 Image Samples',
  robots: { index: false, follow: false, nocache: true },
};

type Classification =
  | 'CLEAN'
  | 'SELLER_BRANDING'
  | 'WATERMARK'
  | 'PROMOTIONAL_OVERLAY'
  | 'UNCLEAR'
  | 'UNCLASSIFIED';

type ManifestItem = {
  slug: string;
  idx: number;
  source_url: string;
  local_path_relative: string;
  download_ok: boolean;
  http_status: number | null;
  bytes: number | null;
  width: number | null;
  height: number | null;
  md5: string | null;
  phash_hex: string | null;
  classification: Classification;
  classification_notes: string | null;
  duplicate_of: {
    type: 'exact' | 'near';
    other: string;
    hamming?: number;
  } | null;
};

type Manifest = {
  generated_at: string;
  classified_at?: string;
  rights_disclaimer: string;
  selection_rule: string;
  no_public_storage: string;
  no_auto_modification: string;
  classification_legend?: Record<string, string>;
  flagged_separately_from_image_rights?: string[];
  items: ManifestItem[];
};

type ProvenanceEntry = {
  shop_name?: string;
  shop_id?: string | number;
  source_url?: string;
  category_breadcrumb?: string;
  image_rights_status?: string;
  original_images?: string[];
};

function resolveDataRoot(): string {
  const a = path.join(process.cwd(), 'apps', 'web', 'data');
  if (fs.existsSync(a)) return a;
  return path.join(process.cwd(), 'data');
}

function loadManifest(): Manifest | null {
  const p = path.join(
    resolveDataRoot(),
    'cycle4-image-samples',
    '_manifest.json',
  );
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8')) as Manifest;
  } catch {
    return null;
  }
}

function loadProvenance(): Record<string, ProvenanceEntry> {
  const p = path.join(resolveDataRoot(), 'cycle4-research-provenance.json');
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8')) as Record<
      string,
      ProvenanceEntry
    >;
  } catch {
    return {};
  }
}

const CLASSIFICATION_STYLE: Record<
  Classification,
  { label: string; className: string }
> = {
  CLEAN: {
    label: 'CLEAN',
    className: 'bg-emerald-900/50 text-emerald-200 border-emerald-500/40',
  },
  SELLER_BRANDING: {
    label: 'SELLER BRANDING',
    className: 'bg-amber-900/50 text-amber-200 border-amber-500/40',
  },
  WATERMARK: {
    label: 'WATERMARK',
    className: 'bg-orange-900/50 text-orange-200 border-orange-500/40',
  },
  PROMOTIONAL_OVERLAY: {
    label: 'PROMOTIONAL OVERLAY',
    className: 'bg-red-900/50 text-red-200 border-red-500/40',
  },
  UNCLEAR: {
    label: 'UNCLEAR',
    className: 'bg-purple-900/50 text-purple-200 border-purple-500/40',
  },
  UNCLASSIFIED: {
    label: 'UNCLASSIFIED',
    className: 'bg-slate-900/50 text-slate-200 border-slate-500/40',
  },
};

function formatKB(bytes: number | null): string {
  if (bytes == null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function prettySourceUrl(u: string): string {
  // Preserve the full URL, but break it so it wraps in a narrow column.
  try {
    const parsed = new URL(u);
    return `${parsed.host}${parsed.pathname}`;
  } catch {
    return u;
  }
}

export default async function Cycle4ImageSamplesPage() {
  if (process.env.NODE_ENV === 'production') notFound();

  const manifest = loadManifest();
  if (!manifest) notFound();

  const provenance = loadProvenance();

  // Group items by slug, preserving manifest order.
  const bySlug = new Map<string, ManifestItem[]>();
  for (const item of manifest.items) {
    const list = bySlug.get(item.slug) ?? [];
    list.push(item);
    bySlug.set(item.slug, list);
  }

  // Classification counts.
  const counts: Record<Classification, number> = {
    CLEAN: 0,
    SELLER_BRANDING: 0,
    WATERMARK: 0,
    PROMOTIONAL_OVERLAY: 0,
    UNCLEAR: 0,
    UNCLASSIFIED: 0,
  };
  for (const it of manifest.items) {
    counts[it.classification] = (counts[it.classification] ?? 0) + 1;
  }

  const totalImages = manifest.items.length;
  const downloadedOk = manifest.items.filter((it) => it.download_ok).length;

  return (
    <main className="min-h-dvh bg-brand-navy px-6 py-10 text-brand-cream">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 border-b border-brand-gold/30 pb-4">
          <p className="text-[0.65rem] uppercase tracking-[0.2em] text-brand-gold/70">
            HQ · Internal · Dev-only · HQ-INTERNAL-ONLY image sample
          </p>
          <h1 className="mt-1 text-2xl font-bold text-brand-gold">
            Cycle 4 · Image Sample (5 products × 3 images = 15 files)
          </h1>
          <p className="mt-2 text-sm text-brand-cream/80">
            Owner directive 2026-12-14. Download a small sample to inspect
            image quality, brand-burn and marketplace watermarks before
            deciding whether to proceed with the remaining 80 products /
            642 URLs. No scale-up without a separate directive.
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-[0.72rem] text-brand-cream/70 sm:grid-cols-4">
            <li>
              <span className="text-brand-gold">{bySlug.size}</span> products
            </li>
            <li>
              <span className="text-brand-gold">
                {downloadedOk}/{totalImages}
              </span>{' '}
              downloads OK
            </li>
            <li>
              <span className="text-brand-gold">
                {counts.CLEAN + counts.SELLER_BRANDING}
              </span>{' '}
              acceptable candidates
            </li>
            <li>
              <span className="text-brand-gold">
                {counts.WATERMARK + counts.PROMOTIONAL_OVERLAY + counts.UNCLEAR}
              </span>{' '}
              flagged / unclear
            </li>
          </ul>
        </header>

        <section className="mb-8 rounded-md border border-amber-500/40 bg-amber-900/15 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-amber-200">
            Rights disclaimer (owner-sealed 2026-12-14)
          </h2>
          <p className="mt-2 text-[0.78rem] leading-relaxed text-brand-cream/80">
            {manifest.rights_disclaimer}
          </p>
          <p className="mt-2 text-[0.72rem] leading-relaxed text-brand-cream/60">
            {manifest.no_public_storage} · {manifest.no_auto_modification}
          </p>
        </section>

        {manifest.flagged_separately_from_image_rights &&
          manifest.flagged_separately_from_image_rights.length > 0 && (
            <section className="mb-8 rounded-md border border-red-500/40 bg-red-900/15 p-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-red-200">
                Honesty flags (separate from image-rights classification)
              </h2>
              <ul className="mt-2 list-disc space-y-2 pl-5 text-[0.75rem] leading-relaxed text-brand-cream/80">
                {manifest.flagged_separately_from_image_rights.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </section>
          )}

        <section className="mb-8 rounded-md border border-brand-card-border/60 bg-brand-navy/30 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-cream/70">
            Classification legend
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-2 text-[0.72rem] sm:grid-cols-2">
            {(
              [
                'CLEAN',
                'SELLER_BRANDING',
                'WATERMARK',
                'PROMOTIONAL_OVERLAY',
                'UNCLEAR',
              ] as Classification[]
            ).map((c) => (
              <div key={c} className="flex items-start gap-2">
                <span
                  className={`inline-block shrink-0 rounded border px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide ${CLASSIFICATION_STYLE[c].className}`}
                >
                  {CLASSIFICATION_STYLE[c].label} · {counts[c]}
                </span>
                <span className="text-brand-cream/70">
                  {manifest.classification_legend?.[c] ?? ''}
                </span>
              </div>
            ))}
          </div>
        </section>

        {[...bySlug.entries()].map(([slug, items]) => {
          const product = IM_MOCK_PRODUCTS.find((p) => p.id === slug);
          const prov = provenance[slug] ?? {};
          return (
            <section
              key={slug}
              className="mb-8 rounded-md border border-brand-gold/40 bg-brand-navy/40 p-4"
            >
              <header className="mb-4 border-b border-brand-card-border/40 pb-3">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-brand-gold">
                      {product?.name ?? slug}
                    </h2>
                    <div className="mt-0.5 text-[0.65rem] text-brand-cream/50">
                      <code>{slug}</code>
                    </div>
                  </div>
                  {product && (
                    <Link
                      href={`/hq/products/${slug}`}
                      className="text-[0.72rem] text-brand-gold hover:underline"
                    >
                      Edit product →
                    </Link>
                  )}
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-[0.7rem] text-brand-cream/70 sm:grid-cols-2">
                  {prov.shop_name && (
                    <div>
                      <dt className="inline text-brand-cream/50">Source shop:</dt>{' '}
                      <dd className="inline">{prov.shop_name}</dd>
                    </div>
                  )}
                  {prov.category_breadcrumb && (
                    <div>
                      <dt className="inline text-brand-cream/50">Category:</dt>{' '}
                      <dd className="inline">{prov.category_breadcrumb}</dd>
                    </div>
                  )}
                  {prov.image_rights_status && (
                    <div>
                      <dt className="inline text-brand-cream/50">Rights:</dt>{' '}
                      <dd className="inline">{prov.image_rights_status}</dd>
                    </div>
                  )}
                  {prov.source_url && (
                    <div className="truncate">
                      <dt className="inline text-brand-cream/50">
                        Source URL (HQ-only):
                      </dt>{' '}
                      <dd className="inline">
                        <code className="text-[0.65rem] text-brand-cream/60">
                          {prov.source_url}
                        </code>
                      </dd>
                    </div>
                  )}
                </dl>
              </header>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {items.map((item) => {
                  const style = CLASSIFICATION_STYLE[item.classification];
                  const imgSrc = `/api/hq-dev/cycle4-sample-image/${item.slug}/${item.idx}`;
                  return (
                    <article
                      key={`${item.slug}-${item.idx}`}
                      className="rounded-md border border-brand-card-border/60 bg-brand-navy/30 p-3"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-[0.72rem] font-semibold text-brand-cream/80">
                          Image {item.idx}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide ${style.className}`}
                        >
                          {style.label}
                        </span>
                      </div>

                      {item.download_ok ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imgSrc}
                          alt={`${slug} sample ${item.idx}`}
                          width={400}
                          height={400}
                          loading="lazy"
                          className="h-auto w-full rounded border border-brand-card-border/30 bg-brand-navy/60"
                        />
                      ) : (
                        <div className="flex aspect-square items-center justify-center rounded border border-red-500/40 bg-red-900/20 text-[0.7rem] text-red-200">
                          Download failed (HTTP {item.http_status ?? '—'})
                        </div>
                      )}

                      <dl className="mt-2 space-y-0.5 text-[0.65rem] text-brand-cream/70">
                        <div>
                          <dt className="inline text-brand-cream/50">
                            Quality:
                          </dt>{' '}
                          <dd className="inline">
                            {item.width ?? '—'}×{item.height ?? '—'} ·{' '}
                            {formatKB(item.bytes)}
                          </dd>
                        </div>
                        <div>
                          <dt className="inline text-brand-cream/50">Rights:</dt>{' '}
                          <dd className="inline text-amber-200">
                            HQ-INTERNAL · UNVERIFIED
                          </dd>
                        </div>
                        {item.duplicate_of && (
                          <div>
                            <dt className="inline text-brand-cream/50">
                              Duplicate:
                            </dt>{' '}
                            <dd className="inline text-orange-200">
                              {item.duplicate_of.type}
                              {item.duplicate_of.hamming !== undefined
                                ? ` (Hamming ${item.duplicate_of.hamming})`
                                : ''}
                              {' '}of{' '}
                              <code className="text-[0.6rem]">
                                {item.duplicate_of.other}
                              </code>
                            </dd>
                          </div>
                        )}
                        <div>
                          <dt className="inline text-brand-cream/50">md5:</dt>{' '}
                          <dd className="inline">
                            <code className="text-[0.6rem]">
                              {item.md5 ? item.md5.slice(0, 16) : '—'}
                            </code>
                          </dd>
                        </div>
                        <div>
                          <dt className="inline text-brand-cream/50">pHash:</dt>{' '}
                          <dd className="inline">
                            <code className="text-[0.6rem]">
                              {item.phash_hex ?? '—'}
                            </code>
                          </dd>
                        </div>
                        <div className="truncate">
                          <dt className="inline text-brand-cream/50">Source:</dt>{' '}
                          <dd className="inline">
                            <code className="text-[0.6rem]">
                              {prettySourceUrl(item.source_url)}
                            </code>
                          </dd>
                        </div>
                      </dl>

                      {item.classification_notes && (
                        <p className="mt-2 border-t border-brand-card-border/30 pt-2 text-[0.65rem] leading-snug text-brand-cream/70">
                          {item.classification_notes}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}

        <section className="mt-8 rounded-md border border-brand-card-border/50 bg-brand-navy/30 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-cream/70">
            Next-step checkpoints
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.72rem] leading-relaxed text-brand-cream/70">
            <li>
              Owner decides per-image whether to accept SELLER_BRANDING,
              WATERMARK, PROMOTIONAL_OVERLAY and UNCLEAR classifications.
              Genuine manufacturer branding is NEVER removed.
            </li>
            <li>
              Rights confirmation per supplier is BLOCKED on contacting
              each seller / supplier. Customer-facing display stays
              BLOCKED until rights are confirmed in writing per supplier.
            </li>
            <li>
              Honesty flags above (counterfeit concern, spec
              inconsistency, third-party marketplace payment marks) are
              separate from the image-rights decision and need their own
              resolution.
            </li>
            <li>
              Scale-up to the remaining 80 products and 642 URLs is
              BLOCKED pending a separate owner directive after sample
              review.
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}
