import { LandscapeCard } from '@/components/shared/landscape-card';
import type { ImMockProperty } from '@/lib/im-property/types';
import { formatPrice } from '@/lib/im-cart/format-price';
import { SITE_ORIGIN } from '@/lib/seo';

const TYPE_LABEL: Record<ImMockProperty['property_type'], string> = {
  land: 'Land',
  residential: 'Residential',
  commercial: 'Commercial',
  industrial: 'Industrial',
  hotel: 'Hotel',
  villa: 'Villa',
  warehouse: 'Warehouse',
  mixed_use: 'Mixed-use',
};

/**
 * Property listing card — adapter around the shared LandscapeCard.
 * Renders the MOCK badge whenever the record carries is_mock: true.
 * Price is rendered only if a value exists; "Price on application"
 * is the fallback for `prototype_mock` with a null minor amount.
 *
 * ActionBar wiring (owner-authorised 2026-12-13) — passes the
 * deterministic db_id as listingId so DB persistence paths get a valid
 * UUID. Uses the public canonical URL under SITE_ORIGIN for sharing.
 */
export function PropertyLandscapeCard({
  property,
  returnTo,
  locale,
}: {
  property: ImMockProperty;
  returnTo?: string;
  locale?: string;
}) {
  const locationParts = [property.location.city, property.location.region].filter(
    Boolean,
  );
  const locationLine = locationParts.length > 0 ? locationParts.join(' · ') : null;

  const price = property.asking_price;
  const priceLocale: 'en' | 'id' = price.currency === 'IDR' ? 'id' : 'en';
  const priceLabel =
    price.minor != null
      ? formatPrice({
          priceMinor: price.minor,
          currency: price.currency === 'USD' ? 'GBP' : price.currency,
          locale: priceLocale,
        })
      : 'Price on application';

  const typeLabel = TYPE_LABEL[property.property_type];
  const primaryLine = `${typeLabel} · ${priceLabel}`;
  const caveatLine = property.is_mock
    ? 'Demonstration listing — factual claims not verified.'
    : price.basis === 'indicative_reference'
      ? 'Indicative asking price — subject to seller confirmation.'
      : null;

  const path = `/property/${property.id}`;

  return (
    <LandscapeCard
      href={path}
      ariaLabel={`${property.name} — open property listing`}
      title={property.name}
      description={property.short_description}
      imageUrl={property.image_urls[0] ?? null}
      imageAlt=""
      locationLine={locationLine}
      primaryLine={primaryLine}
      caveatLine={caveatLine}
      cornerBadge={property.is_mock ? 'MOCK' : null}
      cornerBadgeTone="warn"
      dataMock={property.is_mock}
      dataBasis={property.asking_price.basis}
      listingId={property.db_id}
      canonicalUrl={`${SITE_ORIGIN}${path}`}
      shareTitle={property.name}
      shareDescription={property.short_description}
      returnTo={returnTo ?? path}
      locale={locale}
    />
  );
}
