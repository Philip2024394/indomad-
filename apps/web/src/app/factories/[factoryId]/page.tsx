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
} from '@/lib/im-factory/all-factories';
import { getPublicProductById } from '@/lib/im-cart/hq-overrides';
import { resolveAssociatedProducts } from '@/lib/im-factory/resolve-associated-products';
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
    title: `${factory.name} — demonstration factory profile`,
    description: factory.short_description,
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
    { name: factory.name, path: `/factories/${factory.id}` },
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

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-white pb-24">
      <JsonLd data={breadcrumbs} />
      <LandingHeader />
      <FactoryDetailClient
        factory={factory}
        associatedProducts={associatedProducts}
      />
      <FooterNav />
    </main>
  );
}
