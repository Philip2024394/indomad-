// src/app/hq/products/[productId]/preview/page.tsx
//
// HQ · Customer-render preview for a gated product. Dev-only; 404s in
// production via notFound(). Resolves the product through the MERGED
// accessor (bypasses the publication gate) so an admin can see exactly
// what the customer page would show once the gate opens — without
// flipping any publication flag.
//
// The render path intentionally mirrors `/find-products/[productId]`
// so preview parity is pixel-level. Only three differences:
//   1. `getMergedProductById` replaces `getPublicProductById` (no gate).
//   2. A fixed top banner announces "PREVIEW · NOT PUBLIC" so no one
//      mistakes the preview for a published page.
//   3. JSON-LD is intentionally NOT emitted — preview must never
//      contribute to a search index or OG scrape.
//
// robots: noindex, nofollow at metadata level is a belt-and-braces
// guard; the primary gate is `notFound()` outside dev.
//
// Owner directive 2026-12-14 — "Finish the five customer-facing
// product pages locally … keep the publication gate intact."

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  getMergedProductById,
  findSimilarPublicProducts,
} from '@/lib/im-cart/hq-overrides';
import { toCustomerSpec } from '@/lib/im-cart/spec-translation';
import { getLocale } from '@/i18n/get-locale';
import { ProductPageClient } from '@/app/find-products/[productId]/_product-page-client';
import { SimilarProductsCarousel } from '@/components/products/similar-products-carousel';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Product preview',
  robots: { index: false, follow: false },
};

function devOnly(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

// Preview is force-dynamic so the FAQ shuffle has to run per-request
// for parity with the live customer page. Same Fisher-Yates used
// there.
function shuffleFaqs<T>(items: ReadonlyArray<T>): ReadonlyArray<T> {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export default async function HqProductPreviewPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  if (!devOnly()) notFound();
  const { productId } = await params;
  // MERGED, not public — preview deliberately ignores the gate so the
  // admin can see the render that would ship once evidence is in.
  const product = getMergedProductById(productId);
  if (!product) notFound();

  const locale = await getLocale();
  const narrowed: 'en' | 'id' = locale === 'id' ? 'id' : 'en';

  // Same spec sanitation as the customer page — the preview must show
  // the production-cleaned text, not raw internal phrases.
  const customerProduct = {
    ...product,
    spec: product.spec.map((row) => toCustomerSpec(row)),
  };

  // Similar-products carousel still runs through the public resolver.
  // Preview is honest: a gated neighbour does not get backdoor-shown
  // just because its sibling is being previewed.
  const similarProducts = findSimilarPublicProducts(product.id, 8);

  return (
    <>
      {/* Preview banner — intentionally obtrusive. The admin must
          never mistake this URL for the live customer surface. */}
      <div
        role="status"
        className="sticky top-0 z-50 flex items-center justify-between gap-3 border-b border-amber-600/50 bg-amber-950/95 px-4 py-2 text-[0.78rem] text-amber-100 backdrop-blur"
      >
        <div className="flex items-center gap-2">
          <span className="rounded border border-amber-400/70 bg-amber-900/60 px-1.5 py-[1px] text-[0.68rem] font-bold uppercase tracking-wide text-amber-200">
            Preview
          </span>
          <span className="font-semibold">Not public.</span>
          <span className="text-amber-200/80">
            Rendered via the merged accessor; publication gate is still
            engaged for the live URL.
          </span>
        </div>
        <Link
          href={`/hq/products/${encodeURIComponent(productId)}`}
          className="shrink-0 rounded border border-amber-400/60 px-2 py-[2px] text-[0.72rem] font-semibold text-amber-100 hover:bg-amber-900/60"
        >
          ← Back to HQ edit
        </Link>
      </div>

      <ProductPageClient
        product={customerProduct}
        locale={narrowed}
        faqs={shuffleFaqs(product.faqs)}
      />
      <div data-im-similar-products>
        <SimilarProductsCarousel products={similarProducts} locale={narrowed} />
      </div>
    </>
  );
}
