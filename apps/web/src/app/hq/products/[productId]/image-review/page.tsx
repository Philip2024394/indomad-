// src/app/hq/products/[productId]/image-review/page.tsx
//
// HQ · Per-product image review (dev-only)
// Owner directive 2026-12-14.
//
// Server component: resolves product + library manifest for this product
// + current review record, then hands off to the client workflow.

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import fs from 'node:fs';
import path from 'node:path';
import { IM_MOCK_PRODUCTS } from '@/lib/im-cart/mock-catalogue';
import {
  getProductReview,
  resolveLibraryRoot,
} from '@/lib/im-cart/hq-image-review';
import { HqImageReviewClient } from './_client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Image Review · Product',
  robots: { index: false, follow: false, nocache: true },
};

type LibraryManifestItem = {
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
};

type LibraryManifest = { items: LibraryManifestItem[] };

function loadOriginalsForProduct(slug: string): LibraryManifestItem[] {
  try {
    const p = path.join(resolveLibraryRoot(), '_manifest.json');
    const file = JSON.parse(fs.readFileSync(p, 'utf8')) as LibraryManifest;
    return file.items.filter((it) => it.slug === slug);
  } catch {
    return [];
  }
}

type ProvenanceEntry = {
  shop_name?: string;
  shop_id?: string | number;
  source_url?: string;
  category_breadcrumb?: string;
  image_rights_status?: string;
};

function loadProvenanceEntry(slug: string): ProvenanceEntry | null {
  try {
    const p = path.join(
      resolveLibraryRoot(),
      '..',
      'cycle4-research-provenance.json',
    );
    const data = JSON.parse(fs.readFileSync(p, 'utf8')) as Record<
      string,
      ProvenanceEntry
    >;
    return data[slug] ?? null;
  } catch {
    return null;
  }
}

export default async function HqImageReviewProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  if (process.env.NODE_ENV === 'production') notFound();
  const { productId } = await params;
  const product = IM_MOCK_PRODUCTS.find((p) => p.id === productId);
  if (!product) notFound();
  const originals = loadOriginalsForProduct(productId);
  if (originals.length === 0) {
    // Still render the page — the admin can upload replacements even
    // if the download produced nothing.
  }
  const review = getProductReview(productId);
  const provenance = loadProvenanceEntry(productId);

  return (
    <main className="min-h-dvh bg-brand-navy px-4 py-10 text-brand-cream">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 border-b border-brand-gold/30 pb-4">
          <Link
            href="/hq/products/image-review"
            className="text-[0.72rem] text-brand-gold hover:underline"
          >
            ← Image review index
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-brand-gold">
            {product.name}
          </h1>
          <div className="mt-1 text-[0.72rem] text-brand-cream/50">
            <code>{product.id}</code> ·{' '}
            <Link
              href={`/hq/products/${product.id}`}
              className="text-brand-gold/80 hover:underline"
            >
              Edit product →
            </Link>
          </div>
          {provenance && (
            <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-[0.7rem] text-brand-cream/70 sm:grid-cols-2">
              {provenance.shop_name && (
                <div>
                  <dt className="inline text-brand-cream/50">Source shop:</dt>{' '}
                  <dd className="inline">{provenance.shop_name}</dd>
                </div>
              )}
              {provenance.category_breadcrumb && (
                <div>
                  <dt className="inline text-brand-cream/50">Category:</dt>{' '}
                  <dd className="inline">{provenance.category_breadcrumb}</dd>
                </div>
              )}
              {provenance.source_url && (
                <div className="truncate sm:col-span-2">
                  <dt className="inline text-brand-cream/50">Source URL (HQ-only):</dt>{' '}
                  <dd className="inline">
                    <code className="text-[0.62rem] text-brand-cream/60">
                      {provenance.source_url}
                    </code>
                  </dd>
                </div>
              )}
            </dl>
          )}
        </header>

        <HqImageReviewClient
          productId={product.id}
          originals={originals}
          initialReview={review}
        />
      </div>
    </main>
  );
}
