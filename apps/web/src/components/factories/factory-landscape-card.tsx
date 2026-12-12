import { LandscapeCard } from '@/components/shared/landscape-card';
import type { ImMockFactory } from '@/lib/im-factory/types';

/**
 * Factory listing card — adapter around the shared LandscapeCard.
 * Renders the MOCK badge whenever the record carries is_mock: true per
 * the four-state listing-honesty framework. The supplier.verified flag
 * does NOT suppress the MOCK badge (clarification 2026-12-13:
 * supplier verification ≠ listing authenticity).
 */
export function FactoryLandscapeCard({ factory }: { factory: ImMockFactory }) {
  const locationParts = [factory.supplier.city, factory.supplier.region].filter(
    (p) => p && p !== '—',
  );
  const locationLine = locationParts.length > 0 ? locationParts.join(' · ') : null;
  const primaryLine = factory.manufacturing_categories.slice(0, 2).join(' · ');
  const caveatLine = factory.is_mock
    ? 'Demonstration listing — factual claims not verified.'
    : null;

  return (
    <LandscapeCard
      href={`/factories/${factory.id}`}
      ariaLabel={`${factory.name} — open factory profile`}
      title={factory.name}
      description={factory.short_description}
      imageUrl={factory.image_urls[0] ?? null}
      imageAlt=""
      locationLine={locationLine}
      primaryLine={primaryLine}
      caveatLine={caveatLine}
      cornerBadge={factory.is_mock ? 'MOCK' : null}
      cornerBadgeTone="warn"
      dataMock={factory.is_mock}
      dataBasis={factory.classification.status}
    />
  );
}
