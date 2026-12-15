// src/app/find-products/[productId]/page.tsx
//
// Server component for the open product-detail prototype. Resolves the
// mock catalogue entry by id; 404s if the id is not recognised. The
// visual layout lives in _product-page-client.tsx and mirrors the
// x-rated / NEX Native product page design 1:1.

import type { Metadata } from 'next';
import {
  getPublicProductById,
  getPublicProductLifecycleById,
  findSimilarPublicProducts,
} from '@/lib/im-cart/hq-overrides';
import { toCustomerSpec } from '@/lib/im-cart/spec-translation';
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
  // Public gate (Phase 2A P1, 2026-12-14). Returns null for records
  // that are hidden by publication_mode or that fail the lifecycle
  // evidence chain — the detail page must render 404 so direct URL
  // visits do not reveal research or unapproved records.
  const product = getPublicProductById(productId);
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
  // Public gate (Phase 2A P1, 2026-12-14). Returns null for records
  // that are hidden by publication_mode or that fail the lifecycle
  // evidence chain — the detail page must render 404 so direct URL
  // visits do not reveal research or unapproved records.
  const gated = getPublicProductLifecycleById(productId);
  const product = gated?.product ?? null;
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
  //
  // Owner golden listing rule (sealed): rendered HTML must never
  // contain marketplace names (Shopee / Tokopedia / Lazada / etc.) or
  // third-party shop/product identifiers. variants_matrix carries a
  // `source_provenance.source_system` ("shopee.co.id") + the original
  // source_product_id — HQ-only metadata the client never needs. Strip
  // both before serialising; keep `unresolved_axis_keys` because the
  // client renders a diagnostic hint from it.
  const sanitisedMatrix = product.variants_matrix
    ? {
        ...product.variants_matrix,
        source_provenance: {
          source_system: '',
          source_product_id: '',
          unresolved_axis_keys:
            product.variants_matrix.source_provenance?.unresolved_axis_keys ??
            [],
        },
      }
    : product.variants_matrix;
  const customerProduct = {
    ...product,
    variants_matrix: sanitisedMatrix,
    spec: product.spec.map((row) => toCustomerSpec(row)),
  };

  // Similar-products list for the end-of-page carousel. Sealed order
  // 2026-12-13: specs chart → Q&A → Similar products → footer.
  // Category-first, category-fallback resolver; capped at 8 items.
  //
  // Golden listing rule — the carousel serialises its product payload
  // into __NEXT_DATA__. Strip variants_matrix.source_provenance AND
  // neutralise any marketplace-CDN `image_url` on axes[].values[] and
  // combinations[] (2026-12-15 — cycle4 records still carried original
  // Shopee CDN swatch URLs which leaked into the hydration payload of
  // unrelated same-/other-category products). The carousel component
  // only uses `p.image_urls[0]` as the hero, so clearing the inner
  // axis-value image_url is safe for display.
  const similarProducts = findSimilarPublicProducts(product.id, 8).map(
    (p) => ({
      ...p,
      variants_matrix: p.variants_matrix
        ? {
            ...p.variants_matrix,
            axes: p.variants_matrix.axes.map((axis) => ({
              ...axis,
              values: axis.values.map((v) => ({ ...v, image_url: null })),
            })),
            combinations: p.variants_matrix.combinations.map((c) => ({
              ...c,
              image_url: null,
            })),
            source_provenance: {
              source_system: '',
              source_product_id: '',
              unresolved_axis_keys:
                p.variants_matrix.source_provenance?.unresolved_axis_keys ??
                [],
            },
          }
        : p.variants_matrix,
      spec: p.spec.map((row) => toCustomerSpec(row)),
    }),
  );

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
      {/* "Coming soon" sticky banner removed 2026-12-14 per owner direction.
          The COMING_SOON lifecycle flag is retained in the data layer so
          HQ admin still sees the distinction. */}
      <ProductPageClient
        product={customerProduct}
        locale={narrowed}
        faqs={shuffleFaqs(product.faqs)}
      />
      {/* Similar-products carousel remains a server-rendered sibling so
          Google can follow the internal link graph without executing
          client JS. The client-side "Similar Products" accordion row
          scrolls to this anchor. Wrapper carries the shared brand-navy
          background so the section blends with the <main> above and with
          the landing + directory pages (owner direction 2026-12-14). */}
      <div data-im-similar-products className="bg-brand-navy">
        <SimilarProductsCarousel products={similarProducts} locale={narrowed} />
      </div>
    </>
  );
}
