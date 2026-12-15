// src/lib/im-chat/listing-routing-attributes.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — LOCAL DIRECT TRADE / INTERNATIONAL
// MANAGED TRADE.
//
// Pure function that assembles the ListingRoutingAttributes the routing
// resolver consumes, given an HQ product override and a factory
// projection lookup. No I/O; the callsite injects the lookup so unit
// tests can run without touching the factory override store.
// ─────────────────────────────────────────────────────────────────────────

import type { ImProductOverride } from '@/lib/im-cart/hq-overrides';
import type { FactoryRoutingProjection } from '@/lib/im-factory/hq-overrides';
import type { ImListingKind } from './types';
import type { ListingRoutingAttributes } from './routing';

export interface ResolveListingRoutingAttributesInput {
  readonly product_override: ImProductOverride | undefined;
  /** Injected lookup. Return `null` when the factory id is unknown. */
  readonly factory_projection_for: (factoryId: string) => FactoryRoutingProjection | null;
}

/**
 * Assemble the listing routing attributes.
 *
 * Rules (owner-sealed 2026-12-15):
 *
 *   1. Default classification is `admin_listed` (the IndoniseaMade-run
 *      catalogue). An HQ override may reclassify to `independent_seller`
 *      or `factory`.
 *
 *   2. seller_country_iso:
 *        - admin_listed: default 'ID' when no override.
 *        - independent_seller + factory: null until HQ sets it.
 *        - factory bound to a directory factory: inherit from the
 *          factory projection WHEN the product override does not
 *          specify its own value.
 *
 *   3. whatsapp_number_e164 / whatsapp_approved_at_iso: product-level
 *      override always wins. If product-level is unset AND listing_kind
 *      === 'factory' AND associated_factory_id is set, inherit from
 *      the factory projection.
 *
 *   4. whatsapp_enabled:
 *        - admin_listed: defaults to true.
 *        - independent_seller + factory: defaults to false.
 *        - factory bound to a directory factory: inherit from factory
 *          projection when product override doesn't set it.
 */
export function resolveListingRoutingAttributes(
  input: ResolveListingRoutingAttributesInput,
): ListingRoutingAttributes {
  const o = input.product_override;
  const listing_kind: ImListingKind = o?.listing_kind ?? 'admin_listed';

  const defaultCountry: string | null =
    listing_kind === 'admin_listed'
      ? (o?.seller_country_iso ?? 'ID')
      : (o?.seller_country_iso ?? null);
  const defaultEnabled: boolean =
    listing_kind === 'admin_listed'
      ? (o?.whatsapp_enabled ?? true)
      : (o?.whatsapp_enabled ?? false);

  let seller_country_iso: string | null = defaultCountry;
  let whatsapp_enabled: boolean = defaultEnabled;
  let whatsapp_number_e164: string | null = o?.whatsapp_number_e164 ?? null;
  let whatsapp_approved_at_iso: string | null = o?.whatsapp_approved_at_iso ?? null;

  if (listing_kind === 'factory' && o?.associated_factory_id) {
    const proj = input.factory_projection_for(o.associated_factory_id);
    if (proj) {
      if (o?.seller_country_iso === undefined) seller_country_iso = proj.seller_country_iso;
      if (o?.whatsapp_number_e164 === undefined || o?.whatsapp_number_e164 === null) {
        whatsapp_number_e164 = proj.whatsapp_number_e164;
      }
      if (o?.whatsapp_approved_at_iso === undefined || o?.whatsapp_approved_at_iso === null) {
        whatsapp_approved_at_iso = proj.whatsapp_approved_at_iso;
      }
      if (o?.whatsapp_enabled === undefined) whatsapp_enabled = proj.whatsapp_enabled;
    }
  }

  return {
    listing_kind,
    seller_country_iso,
    whatsapp_number_e164,
    whatsapp_approved_at_iso,
    whatsapp_enabled,
  };
}
