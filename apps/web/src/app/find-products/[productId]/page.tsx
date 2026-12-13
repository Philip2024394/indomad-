// src/app/find-products/[productId]/page.tsx
//
// Server component for the open product-detail prototype. Resolves the
// mock catalogue entry by id; 404s if the id is not recognised. The
// visual layout lives in _product-page-client.tsx and mirrors the
// x-rated / NEX Native product page design 1:1.

import type { Metadata } from 'next';
import { findMockProduct } from '@/lib/im-cart/mock-catalogue';
import { getLocale } from '@/i18n/get-locale';
import { LandingHeader } from '@/components/landing/header';
import { ProductPageClient } from './_product-page-client';
import { DraftPreviewClient } from './_draft-preview-client';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ productId: string }>;
}): Promise<Metadata> {
  const { productId } = await params;
  const product = findMockProduct(productId);
  if (!product) return { title: 'Product not found' };
  const heroImage = product.image_urls[0] ?? undefined;
  return {
    title: `${product.name} · IndonesianMade`,
    description: product.short_description,
    // Product-level search tags — surfaced for both legacy keywords and
    // Open Graph consumers. The downstream `VideoObject` JSON-LD will
    // reuse this same tag list once a product video URL is supplied.
    keywords: [...product.tags],
    openGraph: {
      title: `${product.name} · IndonesianMade`,
      description: product.short_description,
      type: 'website',
      siteName: 'IndonesianMade',
      images: heroImage ? [{ url: heroImage, alt: product.name }] : undefined,
    },
    // Indexing stays OFF while the directory is still in the prototype
    // phase. Flip to `{ index: true, follow: true }` only when the owner
    // has signed off on public discoverability of this specific listing
    // (per the §44.E route-prohibition + mock-values-as-facts doctrines).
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
  const locale = await getLocale();
  // The mock catalogue is priced in 'en' (GBP) and 'id' (IDR) only.
  // Any other active locale falls back to English pricing for this
  // prototype page.
  const narrowed: 'en' | 'id' = locale === 'id' ? 'id' : 'en';

  if (!product) {
    // No mock catalogue entry — the slug may belong to a demo-mode
    // seller draft stored in the browser's localStorage. Hand off to a
    // client component that does the lookup; it renders a not-found
    // state if nothing matches on the client either. Avoids a hard
    // server 404 for demo-mode listings the server cannot see.
    return (
      <>
        <LandingHeader showLanguagePicker={false} />
        <DraftPreviewClient productId={productId} locale={narrowed} />
      </>
    );
  }

  return (
    <>
      <LandingHeader showLanguagePicker={false} />
      <ProductPageClient product={product} locale={narrowed} />
    </>
  );
}
