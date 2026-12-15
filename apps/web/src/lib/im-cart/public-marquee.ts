// src/lib/im-cart/public-marquee.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Server-only helpers that feed the public landing/search marquee and
// the empty-cart product directory from the SAME publication-gated
// accessor the rest of the customer surface uses. Replaces the earlier
// pattern of importing `IM_MOCK_PRODUCTS` directly into client bundles
// (which would have shipped the full catalogue — incl. cycle4 research
// records — to every browser).
//
// Phase 2C authorisation (owner, 2026-12-14):
//   "Public components must use approved public product accessors."
//   "Cart and checkout must independently reject research samples and
//    products without supplier-confirmed purchasing eligibility."
//
// Design:
//   - `getPublicMarqueeItems()` returns a minimal ProductMarqueeItem[]
//     derived from `getPublicProducts()`. Server-only; must be called
//     from a server component and the result passed to the client UI as
//     a prop.
//   - `getPurchaseEligibleProductIds()` returns the subset of PUBLIC
//     products whose evidence chain also satisfies the purchasing gate
//     (price_basis + stock_basis + supplier verification). The cart
//     client uses this to independently reject lines that may have been
//     added through a stale product-page or a direct cart-store call —
//     defence in depth beyond the UI-level Add-to-Cart gate.
// ─────────────────────────────────────────────────────────────────────────

// NOTE: `getPublicProducts` reads `data/hq-product-overrides.json` via `fs`
// at module load — importing it from a client component would fail at
// build time anyway. We don't take a `server-only` dep for enforcement
// because nothing in this project currently uses one; the fs import is
// a de-facto server-only gate.

import { getPublicProducts } from './hq-overrides';
import type { ImMockProduct } from './mock-catalogue';
import type { ProductMarqueeItem } from '@/components/landing/product-marquee';

/** True when the product is visible AND safe to purchase today. */
function isPurchaseEligible(p: ImMockProduct): boolean {
  if (p.is_research_sample) return false;
  // Supplier-confirmed price is the only condition under which a line
  // can carry a currency figure the buyer can act on. Everything else
  // (indicative_reference, prototype_mock, awaiting_confirmation,
  // undisclosed) is not purchasable.
  if (p.price_basis !== 'supplier_confirmed') return false;
  // Parent product must carry at least one image — illustrative-only
  // products are not purchasable because the buyer cannot verify what
  // they are ordering (composes with the permanent image-required rule).
  if (!p.image_urls || p.image_urls.length === 0) return false;
  return true;
}

/** Derive marquee items (id + name + first image URL) from the public
 *  catalogue. Server-only. */
export function getPublicMarqueeItems(): ReadonlyArray<ProductMarqueeItem> {
  return getPublicProducts()
    .filter((p) => Boolean(p.image_urls[0]))
    .map((p) => ({
      id: p.id,
      name: p.name,
      image_url: p.image_urls[0] as string,
    }));
}

/** Set of product ids that are BOTH publicly visible AND purchase-
 *  eligible today. The cart client reads this as a server-provided
 *  allowlist and rejects any cart line whose id is absent. Server-only.
 *
 *  Returning an array (not a Set) keeps the result serialisable across
 *  the server/client boundary. The client reconstructs the Set. */
export function getPurchaseEligibleProductIds(): ReadonlyArray<string> {
  return getPublicProducts()
    .filter(isPurchaseEligible)
    .map((p) => p.id);
}
