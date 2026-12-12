// apps/web/src/lib/db/listings.ts
//
// Data access for marketplace listings (products, factories, property)
// against the imade schema defined in packages/db/migrations.
//
// Exception-L boundary (2026-12-13): queries are REAL Supabase calls.
// If `NEXT_PUBLIC_SUPABASE_URL` is set but the imade schema has not been
// applied (expected until the owner confirms a verified IndoniseaMade
// Supabase project), these calls will error with a Postgres "relation
// does not exist" message. We catch that and translate into
// `DbNotProvisionedError` so the UI can render an honest empty state.

import { getSupabaseServerClient } from '@/lib/supabase/server';
import type {
  ListingKind,
  ListingRow,
  ListingWithKind,
  ListingMediaRow,
  ProductListingRow,
  FactoryListingRow,
  PropertyListingRow,
} from './types';
import { DbNotProvisionedError } from './types';

const MISSING_RELATION_CODE = '42P01';

function isMissingRelation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  if (e.code === MISSING_RELATION_CODE) return true;
  if (typeof e.message === 'string' && /relation .* does not exist/i.test(e.message))
    return true;
  return false;
}

/**
 * Load the public listing feed for a given kind (newest published first).
 * Returns at most `limit` entries. Caller is responsible for rendering
 * mock/demo indicators on the UI based on `authenticity` + `is_mock`.
 */
export async function listPublicListings(
  kind: ListingKind,
  limit = 24,
): Promise<ListingRow[]> {
  const sb = getSupabaseServerClient();
  const { data, error } = await sb
    .schema('imade')
    .from('listing')
    .select('*')
    .eq('kind', kind)
    .in('status', ['PUBLISHED', 'DEMO'])
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(limit);

  if (error) {
    if (isMissingRelation(error))
      throw new DbNotProvisionedError('listing table has not been created yet');
    throw error;
  }
  return (data ?? []) as ListingRow[];
}

/**
 * Load one listing by (kind, slug) along with its kind-specific extras
 * and media. Returns null if nothing matches. Does NOT filter by status
 * — use `listPublicListings` for the public feed.
 */
export async function getListingBySlug(
  kind: ListingKind,
  slug: string,
): Promise<ListingWithKind | null> {
  const sb = getSupabaseServerClient();

  const { data: base, error } = await sb
    .schema('imade')
    .from('listing')
    .select('*')
    .eq('kind', kind)
    .eq('slug', slug)
    .maybeSingle();

  if (error) {
    if (isMissingRelation(error))
      throw new DbNotProvisionedError('listing table has not been created yet');
    throw error;
  }
  if (!base) return null;
  const listing = base as ListingRow;

  const { data: mediaData, error: mediaErr } = await sb
    .schema('imade')
    .from('listing_media')
    .select('*')
    .eq('listing_id', listing.id)
    .order('position', { ascending: true });
  if (mediaErr) {
    if (isMissingRelation(mediaErr))
      throw new DbNotProvisionedError('listing_media table has not been created yet');
    throw mediaErr;
  }
  const media = (mediaData ?? []) as ListingMediaRow[];

  if (kind === 'PRODUCT') {
    const { data: extra, error: eerr } = await sb
      .schema('imade')
      .from('product_listing')
      .select('*')
      .eq('listing_id', listing.id)
      .maybeSingle();
    if (eerr) throw eerr;
    if (!extra) return null;
    return { ...listing, kind: 'PRODUCT', product: extra as ProductListingRow, media };
  }
  if (kind === 'FACTORY') {
    const { data: extra, error: eerr } = await sb
      .schema('imade')
      .from('factory_listing')
      .select('*')
      .eq('listing_id', listing.id)
      .maybeSingle();
    if (eerr) throw eerr;
    if (!extra) return null;
    return { ...listing, kind: 'FACTORY', factory: extra as FactoryListingRow, media };
  }
  // PROPERTY
  const { data: extra, error: eerr } = await sb
    .schema('imade')
    .from('property_listing')
    .select('*')
    .eq('listing_id', listing.id)
    .maybeSingle();
  if (eerr) throw eerr;
  if (!extra) return null;
  return { ...listing, kind: 'PROPERTY', property: extra as PropertyListingRow, media };
}
