// src/app/find-products/[productId]/page.tsx
//
// Server component for the open product-detail prototype. Resolves the
// mock catalogue entry by id; 404s if the id is not recognised. The
// visual layout lives in _product-page-client.tsx and mirrors the
// x-rated / NEX Native product page design 1:1.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findMockProduct } from '@/lib/im-cart/mock-catalogue';
import { getLocale } from '@/i18n/get-locale';
import { LandingHeader } from '@/components/landing/header';
import { ProductPageClient } from './_product-page-client';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ productId: string }>;
}): Promise<Metadata> {
  const { productId } = await params;
  const product = findMockProduct(productId);
  if (!product) return { title: 'Product not found' };
  return {
    title: `${product.name} · IndonesianMade`,
    description: product.short_description,
    robots: { index: false, follow: false },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  const product = findMockProduct(productId);
  if (!product) notFound();
  const locale = await getLocale();
  // The mock catalogue is priced in 'en' (GBP) and 'id' (IDR) only.
  // Any other active locale falls back to English pricing for this
  // prototype page.
  const narrowed: 'en' | 'id' = locale === 'id' ? 'id' : 'en';
  return (
    <>
      <LandingHeader showLanguagePicker={false} />
      <ProductPageClient product={product} locale={narrowed} />
    </>
  );
}
