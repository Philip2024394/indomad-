// src/app/hq/products/image-review/page.tsx
//
// HQ · Image-review index (dev-only)
// Owner directive 2026-12-14.
//
// Lists every product with a non-empty library manifest entry, along
// with current image-review status. Each row links to the per-product
// workflow at /hq/products/<id>/image-review.
//
// Dev-only; notFound() in production. Robots: noindex.

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import fs from 'node:fs';
import path from 'node:path';
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';
import {
  readReviewFile,
  resolveLibraryRoot,
  type ImImageRightsStatus,
} from '@/lib/im-cart/hq-image-review';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Image Review',
  robots: { index: false, follow: false, nocache: true },
};

type LibraryManifestItem = {
  slug: string;
  idx: number;
  download_ok: boolean;
};

type LibraryManifest = {
  generated_at?: string;
  items: LibraryManifestItem[];
};

function loadManifest(): LibraryManifest | null {
  try {
    const p = path.join(resolveLibraryRoot(), '_manifest.json');
    return JSON.parse(fs.readFileSync(p, 'utf8')) as LibraryManifest;
  } catch {
    return null;
  }
}

const RIGHTS_PILL: Record<ImImageRightsStatus, string> = {
  UNVERIFIED: 'bg-amber-900/50 text-amber-200 border-amber-500/40',
  EVIDENCE_PENDING: 'bg-sky-900/50 text-sky-200 border-sky-500/40',
  VERIFIED: 'bg-emerald-900/50 text-emerald-200 border-emerald-500/40',
};

export default async function ImageReviewIndexPage() {
  if (process.env.NODE_ENV === 'production') notFound();

  const manifest = loadManifest();
  const reviewFile = readReviewFile();

  // Group manifest by slug.
  const bySlug = new Map<string, LibraryManifestItem[]>();
  if (manifest) {
    for (const it of manifest.items) {
      const list = bySlug.get(it.slug) ?? [];
      list.push(it);
      bySlug.set(it.slug, list);
    }
  }

  const rows = Array.from(bySlug.entries())
    .map(([slug, items]) => {
      const product = IM_MOCK_PRODUCTS.find((p) => p.id === slug);
      const review = reviewFile.products[slug];
      let accepted = 0;
      let rejected = 0;
      if (review) {
        for (const d of Object.values(review.decisions)) {
          if (d.accepted) accepted += 1;
          if (d.rejected) rejected += 1;
        }
      }
      const okCount = items.filter((i) => i.download_ok).length;
      return {
        slug,
        name: product?.name ?? slug,
        exists_in_catalogue: Boolean(product),
        total_images: items.length,
        downloaded_ok: okCount,
        accepted,
        rejected,
        replacements: review?.replacements.length ?? 0,
        main_set: review?.main !== null && review?.main !== undefined,
        rights_status: review?.rights_status ?? ('UNVERIFIED' as ImImageRightsStatus),
        counterfeit_flag: review?.counterfeit_flag ?? false,
        any_concern:
          review?.counterfeit_flag ||
          !!review?.spec_concerns ||
          !!review?.brand_identity_concerns,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const totals = {
    products: rows.length,
    images: rows.reduce((s, r) => s + r.total_images, 0),
    downloaded_ok: rows.reduce((s, r) => s + r.downloaded_ok, 0),
    main_set: rows.filter((r) => r.main_set).length,
    verified: rows.filter((r) => r.rights_status === 'VERIFIED').length,
    counterfeit_flagged: rows.filter((r) => r.counterfeit_flag).length,
  };

  return (
    <main className="min-h-dvh bg-brand-navy px-6 py-10 text-brand-cream">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 border-b border-brand-gold/30 pb-4">
          <p className="text-[0.65rem] uppercase tracking-[0.2em] text-brand-gold/70">
            HQ · Internal · Dev-only · HQ-INTERNAL-ONLY image library
          </p>
          <h1 className="mt-1 text-2xl font-bold text-brand-gold">
            Image Review · Cycle 4
          </h1>
          <p className="mt-2 text-sm text-brand-cream/80">
            Owner directive 2026-12-14. Original seller images are
            preserved as-fetched. Warnings (watermark, seller branding,
            promotional overlay, unclear) are displayed but never block
            internal HQ display. The administrator decides accept /
            reject / main / replace per image, and records rights
            verification separately.
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-[0.72rem] text-brand-cream/70 sm:grid-cols-6">
            <li>
              <span className="text-brand-gold">{totals.products}</span> products
            </li>
            <li>
              <span className="text-brand-gold">
                {totals.downloaded_ok}/{totals.images}
              </span>{' '}
              images
            </li>
            <li>
              <span className="text-brand-gold">{totals.main_set}</span> main set
            </li>
            <li>
              <span className="text-brand-gold">{totals.verified}</span> rights verified
            </li>
            <li>
              <span className="text-brand-gold">{totals.counterfeit_flagged}</span> counterfeit flag
            </li>
            <li>
              <Link
                href="/hq/products/cycle4-image-samples"
                className="text-brand-gold hover:underline"
              >
                5-product sample →
              </Link>
            </li>
          </ul>
        </header>

        {manifest === null && (
          <section className="mb-6 rounded-md border border-red-500/40 bg-red-900/15 p-4 text-[0.78rem] text-red-200">
            Image library manifest not found. Run{' '}
            <code>python scripts/cycle4-full-image-library-download.py</code>{' '}
            from the indoniseamade-intelligence repo to populate{' '}
            <code>apps/web/data/cycle4-image-library/</code>.
          </section>
        )}

        <section className="rounded-md border border-brand-card-border/60 bg-brand-navy/20">
          <table className="w-full table-auto text-left text-[0.75rem]">
            <thead className="border-b border-brand-card-border/40 text-brand-cream/60">
              <tr>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2 text-center">Images</th>
                <th className="px-3 py-2 text-center">Accepted</th>
                <th className="px-3 py-2 text-center">Rejected</th>
                <th className="px-3 py-2 text-center">Replacements</th>
                <th className="px-3 py-2 text-center">Main</th>
                <th className="px-3 py-2 text-center">Rights</th>
                <th className="px-3 py-2 text-center">Flags</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.slug}
                  className="border-b border-brand-card-border/20 last:border-0 hover:bg-brand-navy/40"
                >
                  <td className="px-3 py-2">
                    <Link
                      href={`/hq/products/${r.slug}/image-review`}
                      className="text-brand-gold hover:underline"
                    >
                      {r.name}
                    </Link>
                    <div className="text-[0.62rem] text-brand-cream/40">
                      <code>{r.slug}</code>
                    </div>
                    {!r.exists_in_catalogue && (
                      <div className="mt-0.5 text-[0.62rem] text-red-300">
                        Not in catalogue — library entry only
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 text-center text-brand-cream/80">
                    {r.downloaded_ok}/{r.total_images}
                  </td>
                  <td className="px-3 py-2 text-center text-emerald-300">
                    {r.accepted || '—'}
                  </td>
                  <td className="px-3 py-2 text-center text-red-300">
                    {r.rejected || '—'}
                  </td>
                  <td className="px-3 py-2 text-center text-sky-300">
                    {r.replacements || '—'}
                  </td>
                  <td className="px-3 py-2 text-center">
                    {r.main_set ? (
                      <span className="text-emerald-300">✓</span>
                    ) : (
                      <span className="text-brand-cream/40">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span
                      className={`inline-block rounded border px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide ${RIGHTS_PILL[r.rights_status]}`}
                    >
                      {r.rights_status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center">
                    {r.counterfeit_flag && (
                      <span className="mr-1 inline-block rounded border border-red-500/40 bg-red-900/40 px-1 py-0.5 text-[0.55rem] font-semibold uppercase text-red-200">
                        counterfeit
                      </span>
                    )}
                    {r.any_concern && !r.counterfeit_flag && (
                      <span className="inline-block rounded border border-purple-500/40 bg-purple-900/40 px-1 py-0.5 text-[0.55rem] font-semibold uppercase text-purple-200">
                        concern
                      </span>
                    )}
                    {!r.any_concern && !r.counterfeit_flag && (
                      <span className="text-brand-cream/40">—</span>
                    )}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-3 py-6 text-center text-brand-cream/60"
                  >
                    No images in the library yet. Run the download script.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}
