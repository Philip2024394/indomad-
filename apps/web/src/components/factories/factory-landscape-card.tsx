import { LandscapeCard } from '@/components/shared/landscape-card';
import type { ImMockFactory } from '@/lib/im-factory/types';
import {
  getPublicFactoryName,
  getPublicFactoryShortDescription,
} from '@/lib/im-factory/all-factories';
import { SITE_ORIGIN } from '@/lib/seo';

/**
 * Factory listing card — adapter around the shared LandscapeCard.
 * Renders the MOCK badge whenever the record carries is_mock: true per
 * the four-state listing-honesty framework. The supplier.verified flag
 * does NOT suppress the MOCK badge (clarification 2026-12-13:
 * supplier verification ≠ listing authenticity).
 *
 * ActionBar wiring (owner-authorised 2026-12-13) — passes the
 * deterministic db_id as listingId so DB persistence paths get a valid
 * UUID. Uses the public canonical URL under SITE_ORIGIN for sharing.
 */
export function FactoryLandscapeCard({
  factory,
  returnTo,
  locale,
}: {
  factory: ImMockFactory;
  /** The in-app path the user came from, for post-auth return. */
  returnTo?: string;
  locale?: string;
}) {
  // Owner-sealed 2026-12-16: public pseudonym only. Location line
  // (city + region) also suppressed on the public card because it can
  // uniquely identify the real factory. Real name/location remain on
  // the HQ surfaces.
  const publicName = getPublicFactoryName(factory);
  const publicShort = getPublicFactoryShortDescription(factory);
  const primaryLine = factory.manufacturing_categories.slice(0, 2).join(' · ');
  const caveatLine = factory.is_mock
    ? 'Demonstration listing — factual claims not verified.'
    : null;

  const path = `/factories/${factory.id}`;

  return (
    <LandscapeCard
      href={path}
      ariaLabel={`${publicName} — open factory profile`}
      title={publicName}
      description={publicShort}
      imageUrl={factory.image_urls[0] ?? null}
      imageAlt=""
      locationLine={null}
      primaryLine={primaryLine}
      caveatLine={caveatLine}
      cornerBadge={factory.is_mock ? 'MOCK' : null}
      cornerBadgeTone="warn"
      dataMock={factory.is_mock}
      dataBasis={factory.classification.status}
      listingId={factory.db_id}
      canonicalUrl={`${SITE_ORIGIN}${path}`}
      shareTitle={publicName}
      shareDescription={publicShort}
      returnTo={returnTo ?? path}
      locale={locale}
    />
  );
}
