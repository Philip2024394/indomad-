// src/app/find-products/[productId]/page.tsx
//
// Server component for the open product-detail prototype. Resolves the
// mock catalogue entry by id; 404s if the id is not recognised. The
// visual layout lives in _product-page-client.tsx and mirrors the
// x-rated / NEX Native product page design 1:1.

import type { Metadata } from 'next';
import {
  getMergedProductById,
  findSimilarMergedProducts,
} from '@/lib/im-cart/hq-overrides';
import { toCustomerSpecValue } from '@/lib/im-cart/spec-display';
import { getLocale } from '@/i18n/get-locale';
import { LandingHeader } from '@/components/landing/header';
import { JsonLd } from '@/components/seo/json-ld';
import { SITE_ORIGIN } from '@/lib/seo';
import { ProductPageClient } from './_product-page-client';
import { DraftPreviewClient } from './_draft-preview-client';
import { SimilarProductsCarousel } from '@/components/products/similar-products-carousel';

export const dynamic = 'force-dynamic';

/** Fisher-Yates shuffle used to randomise FAQ order on every request.
 *  Page is `force-dynamic` so SSR runs per-request → the order renders
 *  freshly per visit. Because the shuffle is server-side, the output
 *  is already in the initial HTML — no hydration mismatch, no flicker.
 *  FAQ content/semantics are identical across orderings; Google's
 *  FAQPage JSON-LD treats the list as a set, not a sequence, so SEO
 *  is unaffected. */
function shuffleFaqs<T>(items: ReadonlyArray<T>): ReadonlyArray<T> {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ productId: string }>;
}): Promise<Metadata> {
  const { productId } = await params;
  const product = getMergedProductById(productId);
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
      // When the product has a video, surface it in Open Graph as a
      // secondary video asset so share-preview consumers (Facebook,
      // LinkedIn, iMessage) can embed inline playback.
      videos: product.video
        ? [
            {
              url: `${SITE_ORIGIN}${product.video.url}`,
              type: 'video/mp4',
            },
          ]
        : undefined,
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
  const product = getMergedProductById(productId);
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

  // Schema.org Product JSON-LD — exposes the core merchandising fields
  // (name, description, image gallery, SKU, brand, offer price range)
  // for Google Shopping, Rich Results, and the Product knowledge-panel
  // treatment. Prices are serialised in the active locale's minor-unit
  // currency; GBP/IDR floats are reconstructed to two decimals.
  const localePrice =
    product.price_by_locale[narrowed] ?? product.price_by_locale.en;
  const productUrl = `${SITE_ORIGIN}/find-products/${product.id}`;
  const brandSpec = product.spec.find(
    (row) => row.label.toLowerCase() === 'brand',
  );
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.short_description,
    sku: product.sku,
    image: product.image_urls.map((src) => `${SITE_ORIGIN}${src}`),
    url: productUrl,
    brand: brandSpec
      ? { '@type': 'Brand', name: brandSpec.value }
      : undefined,
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: localePrice.currency,
      price: (localePrice.minor / 100).toFixed(2),
      // Owner direction 2026-12-14: InStock by default; OutOfStock only
      // on explicit sold_out; PreOrder only on explicit made_to_order.
      availability:
        product.stock_status === 'sold_out'
          ? 'https://schema.org/OutOfStock'
          : product.stock_status === 'made_to_order'
            ? 'https://schema.org/PreOrder'
            : 'https://schema.org/InStock',
    },
  };

  // Schema.org VideoObject JSON-LD — lets the product video surface in
  // Google Video search and the Rich Results video carousel. Tags
  // double as `keywords` so the clip ranks for the same Indonesian
  // tool-bag queries as the parent product listing.
  const videoJsonLd = product.video
    ? {
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: product.name,
        description: product.video.caption,
        thumbnailUrl: [`${SITE_ORIGIN}${product.video.thumbnail_url}`],
        uploadDate: '2026-12-13',
        contentUrl: `${SITE_ORIGIN}${product.video.url}`,
        duration: `PT${product.video.duration_seconds}S`,
        keywords: product.tags.join(', '),
      }
    : null;

  // Customer-facing product view: sanitise every spec value through
  // the presentation rule (owner 2026-12-13). Keeps the internal
  // catalogue intact for research + verification while ensuring the
  // Next.js hydration payload (visible via view-source) never leaks
  // internal signal phrases like "Supplier confirmation required".
  const customerProduct = {
    ...product,
    spec: product.spec.map((row) => ({
      label: row.label,
      value: toCustomerSpecValue(row.value),
    })),
  };

  // Similar-products list for the end-of-page carousel. Sealed order
  // 2026-12-13: specs chart → Q&A → Similar products → footer.
  // Category-first, category-fallback resolver; capped at 8 items.
  const similarProducts = findSimilarMergedProducts(product.id, 8);

  // Schema.org FAQPage JSON-LD. Google restricted FAQ rich results in
  // August 2023 to authoritative gov/health domains and by 2026 they
  // no longer surface in commerce search — this payload is emitted
  // for structured-markup discipline + future search-engine coverage
  // breadth, NOT as a rich-results shortcut. Omitted when the product
  // has no editorial FAQ seeded yet.
  const faqJsonLd =
    product.faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: product.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.answer,
            },
          })),
        }
      : null;

  return (
    <>
      {/* LandingHeader intentionally NOT rendered on the product-detail
          route — the ProductPageClient renders its own product-page
          header (burger · wordmark · search/cart/account) matching the
          owner's 2026-12-13 M mockup. The draft-preview 404 branch
          above still uses LandingHeader so the "product not found"
          screen keeps global navigation. */}
      <JsonLd data={productJsonLd} />
      {videoJsonLd ? <JsonLd data={videoJsonLd} /> : null}
      {faqJsonLd ? <JsonLd data={faqJsonLd} /> : null}
      <ProductPageClient
        product={customerProduct}
        locale={narrowed}
        faqs={shuffleFaqs(product.faqs)}
      />
      {/* Similar-products carousel remains a server-rendered sibling so
          Google can follow the internal link graph without executing
          client JS. The client-side "Similar Products" accordion row
          scrolls to this anchor. */}
      <div data-im-similar-products>
        <SimilarProductsCarousel products={similarProducts} locale={narrowed} />
      </div>
    </>
  );
}
