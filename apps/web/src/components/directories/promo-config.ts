/**
 * Promotional card registry for the Product + Factory directories.
 *
 * Controlled, HQ-set list. No sponsored advertisers invented. Three
 * variants per PINTEREST build directive §4:
 *
 *   A. sponsored    — a paid product/factory promo. We DO NOT seed any
 *                     entries here. If marketing adds campaigns later,
 *                     set { kind: 'sponsored', ... } via the HQ admin.
 *                     Until then, this array holds `kind: 'service'` and
 *                     `kind: 'collection'` entries only.
 *   B. service      — IndoniseaMade internal service page (sourcing /
 *                     inspection / container supervision / consolidation
 *                     / export + freight). Links to the existing route.
 *   C. collection   — Featured product collection or region. Links into
 *                     a filtered Product Directory query.
 *
 * Every entry carries:
 *   - `audiences`       — which directory it may appear on.
 *   - `positions`       — controlled fixed positions (0-indexed) in the
 *                         merged grid. "Controlled placement rather than
 *                         reshuffling on every refresh" per §4.
 *   - `active`          — toggle to hide without deleting.
 *
 * We DO NOT shuffle on refresh. The directory renderer just injects each
 * active promo at its declared position.
 */

export type PromoAudience = 'products' | 'factories';

export interface PromoCardSpec {
  readonly id: string;
  readonly kind: 'sponsored' | 'service' | 'collection';
  readonly title: string;
  readonly body: string;
  readonly ctaLabel: string;
  readonly href: string;
  /** Tailwind gradient utilities applied to the placeholder visual. */
  readonly tint: string;
  /** Visual shape of the promo card's hero block. `square` renders a
   *  small 1:1 slot (for scattered ad placements in the directory grid);
   *  the default `tall` mirrors the regular 4:5 listing-card shape. */
  readonly shape?: 'tall' | 'square';
  /** Which directory(ies) the promo may appear on. */
  readonly audiences: ReadonlyArray<PromoAudience>;
  /** Fixed insertion indices in the merged grid (both directories share
   *  the key but the renderer only uses it on the directory the promo
   *  targets). Promo cards are smaller than listing cards (§4). */
  readonly positions: Readonly<Record<PromoAudience, number | null>>;
  readonly active: boolean;
}

export const PROMO_CARDS: ReadonlyArray<PromoCardSpec> = [
  // ─ IndoniseaMade services ─────────────────────────────────────
  // Owner authorisation 2026-12-15 — FACTORY-ONLY DIRECTORY RULE.
  // The four service promos below belong on `/find-products` only.
  // They are REMOVED from the Factory Directory presentation:
  //   - `audiences` no longer contains 'factories'
  //   - `positions.factories` is nulled so `getActivePromosFor('factories')`
  //     skips them even if some code path forgets the audience gate.
  // The service pages themselves are NOT deleted — this change is
  // presentation-only. See /request-quotation, /secure-trade,
  // /container-supervision, /global-delivery routes for the services.
  {
    id: 'svc-sourcing',
    kind: 'service',
    title: 'Product sourcing',
    body: 'Tell us what you need. We find Indonesian makers who can supply it.',
    ctaLabel: 'Request sourcing',
    href: '/request-quotation',
    tint: 'from-amber-700/90 to-amber-900',
    audiences: ['products'],
    positions: { products: 4, factories: null },
    active: true,
  },
  {
    id: 'svc-inspection',
    kind: 'service',
    title: 'Quality inspection',
    body: 'Independent pre-shipment inspection on your behalf at the factory.',
    ctaLabel: 'Learn more',
    href: '/secure-trade',
    tint: 'from-emerald-700/90 to-slate-900',
    audiences: ['products'],
    positions: { products: 10, factories: null },
    active: true,
  },
  {
    id: 'svc-container',
    kind: 'service',
    title: 'Container supervision',
    body: 'Loading supervised. Photos on request. No surprises at destination.',
    ctaLabel: 'Learn more',
    href: '/container-supervision',
    tint: 'from-sky-700/90 to-slate-900',
    audiences: ['products'],
    positions: { products: 16, factories: null },
    active: true,
  },
  {
    id: 'svc-freight',
    kind: 'service',
    title: 'Export & freight',
    body: 'From workshop to your warehouse. We quote the whole lane.',
    ctaLabel: 'Learn more',
    href: '/global-delivery',
    tint: 'from-indigo-700/90 to-slate-900',
    audiences: ['products'],
    positions: { products: 7, factories: null },
    active: true,
  },

  // ─ Factory directory — small square ad slots ─────────────────
  // Owner direction 2026-12-15: "small square containers for ads" on
  // /factories, scattered randomly through the grid. These entries
  // reserve the placements; copy is deliberately generic + honest
  // (no fabricated advertiser) per the "No sponsored advertisers
  // invented" rule above. HQ swaps the title/body/href when a real
  // promotional slot is booked. `shape: 'square'` renders a 1:1 hero
  // block so these cards read visually distinct from factory tiles.
  {
    id: 'ad-factories-slot-1',
    kind: 'sponsored',
    title: 'Ad space available',
    body: 'Promote your factory, service or collection to buyers.',
    ctaLabel: 'Enquire',
    href: '/contact',
    tint: 'from-amber-700/90 to-amber-900',
    shape: 'square',
    audiences: ['factories'],
    positions: { products: null, factories: 3 },
    active: true,
  },
  {
    id: 'ad-factories-slot-2',
    kind: 'sponsored',
    title: 'Ad space available',
    body: 'Reach verified export buyers browsing Indonesian makers.',
    ctaLabel: 'Enquire',
    href: '/contact',
    tint: 'from-emerald-700/90 to-slate-900',
    shape: 'square',
    audiences: ['factories'],
    positions: { products: null, factories: 9 },
    active: true,
  },
  {
    id: 'ad-factories-slot-3',
    kind: 'sponsored',
    title: 'Ad space available',
    body: 'Feature a capability or collection in this slot.',
    ctaLabel: 'Enquire',
    href: '/contact',
    tint: 'from-sky-700/90 to-slate-900',
    shape: 'square',
    audiences: ['factories'],
    positions: { products: null, factories: 15 },
    active: true,
  },
  {
    id: 'ad-factories-slot-4',
    kind: 'sponsored',
    title: 'Ad space available',
    body: 'Scroll-in placement on the Factory Directory.',
    ctaLabel: 'Enquire',
    href: '/contact',
    tint: 'from-indigo-700/90 to-slate-900',
    shape: 'square',
    audiences: ['factories'],
    positions: { products: null, factories: 22 },
    active: true,
  },

  // ─ Featured collections ──────────────────────────────────────
  {
    id: 'col-workshop-tools',
    kind: 'collection',
    title: 'Workshop & tools',
    body: 'Hand tools, soldering, metrology from Indonesian workshops.',
    ctaLabel: 'Browse collection',
    href: '/find-products?category=workshop-and-tools',
    tint: 'from-slate-700/90 to-slate-900',
    audiences: ['products'],
    positions: { products: 13, factories: null },
    active: true,
  },
  {
    id: 'col-fashion-leather',
    kind: 'collection',
    title: 'Fashion & leather',
    body: 'Premium hand-finished leather and batik textiles.',
    ctaLabel: 'Browse collection',
    href: '/find-products?category=fashion-and-leather',
    tint: 'from-amber-800/90 to-orange-900',
    audiences: ['products'],
    positions: { products: 19, factories: null },
    active: true,
  },
];

/** Returns only the active promos for a given directory, sorted by
 *  insertion position. Deterministic — no shuffle. */
export function getActivePromosFor(audience: PromoAudience): ReadonlyArray<{
  position: number;
  promo: PromoCardSpec;
}> {
  return PROMO_CARDS.filter((p) => p.active && p.audiences.includes(audience))
    .map((promo) => ({ position: promo.positions[audience] ?? -1, promo }))
    .filter((entry) => entry.position >= 0)
    .sort((a, b) => a.position - b.position);
}
