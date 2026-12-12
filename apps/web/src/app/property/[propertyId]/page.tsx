import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LandingHeader } from '@/components/landing/header';
import { FooterNav } from '@/components/landing/footer-nav';
import { JsonLd } from '@/components/seo/json-ld';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { IM_MOCK_PROPERTIES } from '@/lib/im-property/mock-catalogue';
import { PropertyDetailClient } from './_property-page-client';

type Params = { propertyId: string };

export async function generateStaticParams(): Promise<Params[]> {
  return IM_MOCK_PROPERTIES.map((p) => ({ propertyId: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { propertyId } = await params;
  const property = IM_MOCK_PROPERTIES.find((p) => p.id === propertyId);
  const locale = await getLocale();
  if (!property) {
    return buildPageMetadata({
      path: `/property/${propertyId}`,
      title: 'Property not found',
      description: 'The requested property listing could not be found.',
      locale,
    });
  }
  return buildPageMetadata({
    path: `/property/${property.id}`,
    title: `${property.name} — demonstration property listing`,
    description: property.short_description,
    locale,
  });
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { propertyId } = await params;
  const property = IM_MOCK_PROPERTIES.find((p) => p.id === propertyId);
  if (!property) notFound();
  const rawLocale = await getLocale();
  const t = createTranslator(rawLocale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: t('nav.home.label'), path: '/' },
    { name: 'Property', path: '/property' },
    { name: property.name, path: `/property/${property.id}` },
  ]);

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-brand-navy pb-24">
      <JsonLd data={breadcrumbs} />
      <LandingHeader />
      <PropertyDetailClient property={property} />
      <FooterNav />
    </main>
  );
}
