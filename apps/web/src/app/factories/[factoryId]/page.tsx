import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import {
  getAllFactories,
  getFactoryById,
  getPublicFactoryName,
  getPublicFactoryShortDescription,
  getPublishedFactories,
} from '@/lib/im-factory/all-factories';
import { getPublicProductById } from '@/lib/im-cart/hq-overrides';
import { resolveAssociatedProducts } from '@/lib/im-factory/resolve-associated-products';
import { buildMockGalleryTiles } from '@/lib/im-factory/build-mock-gallery-tiles';
import { FactoryDetailClient } from './_factory-page-client';

type Params = { factoryId: string };

export async function generateStaticParams(): Promise<Params[]> {
  return getAllFactories().map((f) => ({ factoryId: f.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { factoryId } = await params;
  const factory = getFactoryById(factoryId);
  const locale = await getLocale();
  if (!factory) {
    return buildPageMetadata({
      path: `/factories/${factoryId}`,
      title: 'Factory profile not found',
      description: 'The requested factory profile could not be found.',
      locale,
    });
  }
  return buildPageMetadata({
    path: `/factories/${factory.id}`,
    title: `${getPublicFactoryName(factory)} — factory profile`,
    description: getPublicFactoryShortDescription(factory),
    locale,
  });
}

export default async function FactoryDetailPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { factoryId } = await params;
  const factory = getFactoryById(factoryId);
  if (!factory) notFound();
  const rawLocale = await getLocale();
  const t = createTranslator(rawLocale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: 'Factories', path: '/factories' },
    { name: getPublicFactoryName(factory), path: `/factories/${factory.id}` },
  ]);

  // Owner spec 2026-12-15 — Shared Product Discovery:
  // Resolve each association through `getPublicProductById` so the
  // gallery shows ONLY products the customer could reach via
  // /find-products/[id]. Hidden/unpublished rows are filtered out;
  // removing an id severs the relationship without touching the
  // canonical product record.
  const associatedProducts = resolveAssociatedProducts({
    ids: factory.associated_product_ids ?? [],
    public_lookup: getPublicProductById,
  });

  // Owner-sealed 2026-12-16: never leak real identity to the client.
  // Build the gallery tiles server-side so the client prop set does
  // NOT include the full ImMockFactory record (which contains real
  // name, research sources, outstanding questions etc. all of which
  // would otherwise serialise into __NEXT_DATA__ for anyone to read).
  // Fallback tiles reuse the pseudonymised short description.
  const galleryTiles =
    associatedProducts.length > 0
      ? associatedProducts
      : buildMockGalleryTiles({
          products_manufactured: factory.products_manufactured,
          short_description: getPublicFactoryShortDescription(factory),
          manufacturing_categories: factory.manufacturing_categories,
        });

  // Owner 2026-12-15 — Pinterest-style interstitial banners for OTHER
  // factories, interleaved into this factory's product masonry. Cap at
  // 8 candidates so the seeded shuffle produces stable, varied pulls
  // without flooding the page. Current factory filtered out.
  const otherFactories = getPublishedFactories()
    .filter((f) => f.id !== factory.id)
    .slice(0, 8)
    .map((f) => ({
      id: f.id,
      name: getPublicFactoryName(f),
      image_url: f.image_urls[0] ?? null,
      short_description: getPublicFactoryShortDescription(f),
    }));

  return (
    <main
      className="relative flex min-h-dvh flex-col overflow-hidden pb-24"
      style={{
        backgroundImage:
          "linear-gradient(rgba(10,15,30,0.55), rgba(10,15,30,0.75)), url('/backgrounds/sunset-artisan-workshop-bali.png')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
        backgroundRepeat: 'no-repeat',
      }}
    >
      <JsonLd data={breadcrumbs} />
      <LandingHeader />
      <FactoryDetailClient
        factoryId={factory.id}
        publicDisplayName={getPublicFactoryName(factory)}
        galleryTiles={galleryTiles}
        otherFactories={otherFactories}
      />
      <FooterNav />
    </main>
  );
}
