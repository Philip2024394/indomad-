// src/lib/im-factory/resolve-associated-products.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Owner authorisation 2026-12-15 — SHARED PRODUCT DISCOVERY.
//
// A factory owns a RELATIONSHIP to products, not copies. When we render
// a factory profile's product gallery, we must show ONLY the products
// a customer could actually reach via `/find-products/[id]` from the
// main product directory. This module is that resolver — an
// intentionally thin loop over `getPublicProductById`, extracted from
// the page so its filtering behaviour is unit-testable without
// rendering React.
//
// Key invariants (owner-sealed):
//   1. The resolver NEVER duplicates a product record. It only returns
//      the merged / public projection via the injected lookup.
//   2. If a product is hidden / unpublished / ineligible, the injected
//      lookup returns null and the product is OMITTED from the gallery.
//      Removing an id from `associated_product_ids` is therefore
//      indistinguishable from the id resolving to null — both drop the
//      product from the gallery WITHOUT deleting the canonical record.
//   3. Unknown ids are skipped silently. A stale association cannot
//      crash the factory page.
// ─────────────────────────────────────────────────────────────────────────

import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';

export interface AssociatedProductTile {
  readonly id: string;
  readonly name: string;
  readonly short_description: string;
  readonly image_url: string | null;
  readonly category_slug: string;
  /**
   * Price-display inputs for `formatProductPrice`. The resolver does
   * NOT invent values — it forwards exactly what the product record
   * declares. `price_basis` + `is_research_sample` + `is_mock` drive
   * whether the tile renders a currency figure or "Price on request"
   * on the gallery card. Added 2026-12-15 so factory-profile tiles
   * can surface price honestly.
   */
  readonly price_minor_en: number;
  readonly currency_en: string;
  readonly price_basis?: ImMockProduct['price_basis'];
  readonly is_research_sample?: boolean;
  readonly is_mock?: boolean;
  /**
   * Pseudonymised supplier identity carried forward so a quick-add
   * cart line on the factory profile uses the SAME opaque id + public
   * display name as a line added from /find-products/[id]. Added
   * 2026-12-16 for Phase E cart activation on factory pages. The
   * values originate from the `pseudonymisePublicProduct` boundary
   * (hq-overrides.ts) — the resolver NEVER inspects the real factory
   * record for this.
   */
  readonly supplier_opaque_id: string;
  readonly supplier_display_name: string;
  readonly weight_grams: number | null;
}

export interface ResolveAssociatedProductsInput {
  readonly ids: ReadonlyArray<string>;
  /** Public visibility gate — same function the canonical detail page uses. */
  readonly public_lookup: (id: string) => ImMockProduct | null;
}

export function resolveAssociatedProducts(
  input: ResolveAssociatedProductsInput,
): ReadonlyArray<AssociatedProductTile> {
  const out: AssociatedProductTile[] = [];
  for (const pid of input.ids) {
    const p = input.public_lookup(pid);
    if (!p) continue;
    const enPrice = p.price_by_locale.en ?? p.price_by_locale.id;
    out.push({
      id: p.id,
      name: p.name,
      short_description: p.short_description,
      image_url: p.image_urls[0] ?? null,
      category_slug: p.category_slug,
      price_minor_en: enPrice?.minor ?? 0,
      currency_en: enPrice?.currency ?? 'GBP',
      price_basis: p.price_basis,
      is_research_sample: p.is_research_sample,
      is_mock: p.is_mock,
      supplier_opaque_id: p.supplier.id,
      supplier_display_name: p.supplier.display_name,
      weight_grams: p.weight_grams ?? null,
    });
  }
  return out;
}
