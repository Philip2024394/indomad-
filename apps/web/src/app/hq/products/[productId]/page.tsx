// src/app/hq/products/[productId]/page.tsx
//
// HQ · Product edit screen (shell)
// Owner-sealed directive 2026-12-14.
//
// Resolves the merged product + raw override on the server, then hands off
// to a client component that renders the editable form + canvas image
// editor. Dev-only; notFound() in production.

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  getMergedProductById,
  readOverrides,
} from '@/lib/im-cart/hq-overrides';
import { IM_CATEGORY_REGISTRY } from '@/lib/im-cart/categories';
import { HqProductEditClient } from './_edit-client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Edit Product',
  robots: { index: false, follow: false },
};

function devOnly(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

export default async function HqProductEditPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  if (!devOnly()) notFound();
  const { productId } = await params;
  const product = getMergedProductById(productId);
  if (!product) notFound();

  const override = readOverrides()[productId] ?? null;

  // Pass only the active category rows down — deactivated categories are
  // still valid for existing products but shouldn't be offered in a picker.
  const categories = IM_CATEGORY_REGISTRY.filter((c) => c.is_active).map(
    (c) => ({
      slug: c.slug,
      label: c.label,
      parent_slug: c.parent_slug,
    }),
  );

  return (
    <main className="min-h-dvh bg-brand-navy px-4 py-10 text-brand-cream">
      <div className="mx-auto max-w-5xl">
        <header className="mb-4">
          <Link
            href="/hq/products"
            className="text-[0.75rem] text-brand-gold hover:underline"
          >
            ← HQ · Products
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-brand-gold">
            {product.name}
          </h1>
          <div className="text-[0.72rem] text-brand-cream/50">{product.id}</div>
        </header>

        <HqProductEditClient
          product={product}
          override={override}
          categories={categories}
        />
      </div>
    </main>
  );
}
