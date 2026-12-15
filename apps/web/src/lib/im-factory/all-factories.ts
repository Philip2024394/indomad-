// src/lib/im-factory/all-factories.ts
//
// Combined accessor over MOCK + RESEARCH factory records. Callers that
// render the public /factories grid, the factory profile page, the HQ
// factory manager and generateStaticParams all read from here so the
// two sources stay consistent and a new source can be added in one
// place.

import type {
  ImMockFactory,
  ImFactoryPublicationStatus,
} from './types';
import { IM_MOCK_FACTORIES } from './mock-catalogue';
import { IM_RESEARCH_FACTORIES } from './research-catalogue';

/** All factory records in both the mock + research catalogues.
 *  HQ operations run against the full set regardless of publication
 *  status; the public /factories grid filters this further. */
export function getAllFactories(): ReadonlyArray<ImMockFactory> {
  // Deduplicate by `id` — a record promoted from research-catalogue to
  // mock-catalogue would otherwise appear twice. Mock takes priority.
  const byId = new Map<string, ImMockFactory>();
  for (const f of IM_RESEARCH_FACTORIES) byId.set(f.id, f);
  for (const f of IM_MOCK_FACTORIES) byId.set(f.id, f);
  return Array.from(byId.values());
}

/** Default publication status for pre-2026-12-15 records that did not
 *  declare one — those were all published demonstration mocks. */
export function effectivePublicationStatus(
  f: ImMockFactory,
): ImFactoryPublicationStatus {
  return f.publication_status ?? 'published';
}

/** Public-grid filter: only `published` entries that ALSO pass the
 *  Factory-Only Directory Rule (owner-sealed 2026-12-15) render on
 *  `/factories`. Server-side only — merges HQ overrides so admin
 *  publication toggles AND HQ eligibility overrides take effect
 *  without editing the catalogue source.
 *
 *  Gates applied, in order:
 *    1. publication_status === 'published'  (HQ publish state)
 *    2. checkFactoryEligibility(...)        (classification taxonomy
 *                                            + HQ eligibility override)
 *
 *  Both gates are opt-in: a record is on the public grid only when
 *  both say yes. Removing a record via either gate keeps the canonical
 *  row intact — HQ can still see it at `/hq/factories`. */
export function getPublishedFactories(): ReadonlyArray<ImMockFactory> {
  // Lazy-require to avoid pulling `fs` into any client bundle that
  // transitively touches this module.
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const { getMergedFactories, getFactoryEligibilityOverride } =
    require('./hq-factory-overrides') as typeof import('./hq-factory-overrides');
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const { checkFactoryEligibility } =
    require('./eligibility') as typeof import('./eligibility');
  return getMergedFactories()
    .filter((f) => effectivePublicationStatus(f) === 'published')
    .filter((f) => {
      const ov = getFactoryEligibilityOverride(f.id);
      return checkFactoryEligibility(f, ov).eligible;
    });
}

/** Look up by slug id — used by the profile route + HQ manager.
 *  Server-side merged view (HQ override wins). */
export function getFactoryById(factoryId: string): ImMockFactory | undefined {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const { getMergedFactoryById } =
    require('./hq-factory-overrides') as typeof import('./hq-factory-overrides');
  return getMergedFactoryById(factoryId);
}
