// src/lib/im-cart/categories.ts
//
// ─────────────────────────────────────────────────────────────────────────
// IndoniseaMade WORLDWIDE PRODUCT CATEGORY REGISTRY
// Owner-sealed expansion directive 2026-12-14.
// ─────────────────────────────────────────────────────────────────────────
//
// Purpose
// -------
// The three launch categories (`workshop-and-tools`, `fashion-and-leather`,
// `furniture-and-interior`) are no longer the permanent limits of this
// platform. IndoniseaMade must be able to list products from virtually
// every product industry worldwide.
//
// This file is the SINGLE SOURCE OF TRUTH for the category taxonomy.
//
// ─────────────────────────────────────────────────────────────────────────
// Design rules (owner-sealed)
// ─────────────────────────────────────────────────────────────────────────
//
//  1. Hierarchy is modelled with `parent_slug`. Roots have `parent_slug:
//     null`. Children point at their parent's slug. Unlimited depth is
//     supported — the tree is reconstructed at read time, not restricted
//     by the shape of the data.
//
//  2. Adding a new category — including categories for product industries
//     we have never encountered before — is done by appending one row to
//     the array below. No application code anywhere else needs to change.
//     This is the owner's explicit requirement:
//
//       "when you discover a product tomorrow that belongs to a completely
//        new industry, HQ can add its category without rebuilding the
//        application."
//
//  3. Three existing leaf slugs are preserved exactly as they were, so
//     every product record that stores `category_slug: 'workshop-and-tools'`
//     (and the two others) keeps its relationship. Those slugs now sit as
//     children under the matching worldwide main category.
//
//  4. Labels are English by default. The optional `i18n_labels` map holds
//     translations keyed by locale code (`id`, `de`, `fr`, …). Resolution
//     falls back to the English `label` when a locale is missing. This
//     keeps the registry safe to add to even before translations exist
//     for a given locale — nothing fakes a translation that has not been
//     done.
//
//  5. Admin controls — `is_active` lets HQ hide a category without
//     deleting it (preserves product→category relationships for history);
//     `sort_order` lets HQ reorder the tree. A real HQ admin UI that
//     writes to a DB is BLOCKED on §44 v1.5 Activation + Workstream A
//     auth. Until that ships, this file IS the admin surface — the owner
//     (and only the owner) edits it directly.
//
//  6. Honesty discipline — we do NOT invent product data to populate new
//     categories. A category can exist in the registry with zero products
//     against it; the directory simply shows an empty state. Mock-values
//     doctrine still binds every listing.
//
// ─────────────────────────────────────────────────────────────────────────
// Type shape
// ─────────────────────────────────────────────────────────────────────────

/**
 * Category slug — string, deliberately not a finite union, so that
 * appending a new row to the registry below is sufficient to declare a
 * new category. Validity is verified at runtime by `getCategoryNode()`
 * and by the integrity check in the mock catalogue.
 *
 * Product records store their category as an `ImCategorySlug`. Legacy
 * code referred to this as `ImProductCategorySlug` — that alias is kept
 * in `mock-catalogue.ts` for backward compatibility.
 */
export type ImCategorySlug = string;

/**
 * One node in the category tree.
 *
 * - `slug`           Stable identifier. Appears in product records,
 *                    JSON-LD, URLs. Never change a slug once products
 *                    reference it — add a new slug and flip `is_active:
 *                    false` on the old one instead.
 * - `parent_slug`    Null for roots (worldwide main categories). Points
 *                    at a parent slug otherwise. The tree is validated
 *                    at module load.
 * - `label`          English display label. Required.
 * - `i18n_labels`    Optional translations. Keys are locale codes.
 * - `is_active`      When false, the category is still valid for existing
 *                    products but is hidden from browse / selection.
 * - `sort_order`     Smaller first. Applied within siblings only.
 * - `description`    Optional short editorial description (used by the
 *                    HQ viewer; may later surface as a category-page hero
 *                    once a category gets a landing surface).
 */
export interface ImCategoryNode {
  readonly slug: ImCategorySlug;
  readonly parent_slug: ImCategorySlug | null;
  readonly label: string;
  readonly i18n_labels?: Readonly<Record<string, string>>;
  readonly is_active: boolean;
  readonly sort_order: number;
  readonly description?: string;
}

// ─────────────────────────────────────────────────────────────────────────
// Registry — EDIT THIS ARRAY TO ADD / REMOVE / RENAME CATEGORIES.
// ─────────────────────────────────────────────────────────────────────────
//
// 17 worldwide main categories dictated by owner on 2026-12-14. Each main
// category has an initial set of representative subcategories — these are
// starting points, not a sealed enumeration. The owner (or a future HQ
// admin) extends the list by appending rows.

export const IM_CATEGORY_REGISTRY: ReadonlyArray<ImCategoryNode> = [
  // ─── 1. Tools & Industrial ────────────────────────────────────────────
  {
    slug: 'tools-and-industrial',
    parent_slug: null,
    label: 'Tools & Industrial',
    is_active: true,
    sort_order: 10,
    description:
      'Hand tools, power tools, workshop equipment and industrial supplies.',
  },
  // PRESERVED launch slug — kept intact so existing product records
  // continue to resolve. Placed as a child of the worldwide main category.
  {
    slug: 'workshop-and-tools',
    parent_slug: 'tools-and-industrial',
    label: 'Workshop & tools',
    is_active: true,
    sort_order: 10,
    description:
      'General workshop equipment, hand-tool kits, tool bags and belts.',
  },
  { slug: 'hand-tools', parent_slug: 'tools-and-industrial', label: 'Hand tools', is_active: true, sort_order: 20 },
  { slug: 'power-tools', parent_slug: 'tools-and-industrial', label: 'Power tools', is_active: true, sort_order: 30 },
  { slug: 'measuring-tools', parent_slug: 'tools-and-industrial', label: 'Measuring & test tools', is_active: true, sort_order: 40 },
  { slug: 'tool-storage', parent_slug: 'tools-and-industrial', label: 'Tool storage', is_active: true, sort_order: 50 },
  { slug: 'safety-equipment', parent_slug: 'tools-and-industrial', label: 'Safety equipment & PPE', is_active: true, sort_order: 60 },
  { slug: 'welding-and-soldering', parent_slug: 'tools-and-industrial', label: 'Welding & soldering', is_active: true, sort_order: 70 },

  // ─── 2. Fashion & Accessories ─────────────────────────────────────────
  {
    slug: 'fashion-and-accessories',
    parent_slug: null,
    label: 'Fashion & Accessories',
    is_active: true,
    sort_order: 20,
    description: 'Clothing, footwear, bags, jewellery and personal accessories.',
  },
  // PRESERVED launch slug.
  {
    slug: 'fashion-and-leather',
    parent_slug: 'fashion-and-accessories',
    label: 'Fashion & leather',
    is_active: true,
    sort_order: 10,
    description:
      'Leather goods — belts, bags, wallets and small leather accessories.',
  },
  { slug: 'clothing-mens', parent_slug: 'fashion-and-accessories', label: "Men's clothing", is_active: true, sort_order: 20 },
  { slug: 'clothing-womens', parent_slug: 'fashion-and-accessories', label: "Women's clothing", is_active: true, sort_order: 30 },
  { slug: 'clothing-kids', parent_slug: 'fashion-and-accessories', label: "Children's clothing", is_active: true, sort_order: 40 },
  { slug: 'footwear', parent_slug: 'fashion-and-accessories', label: 'Footwear', is_active: true, sort_order: 50 },
  { slug: 'bags-and-luggage', parent_slug: 'fashion-and-accessories', label: 'Bags & luggage', is_active: true, sort_order: 60 },
  { slug: 'jewellery-and-watches', parent_slug: 'fashion-and-accessories', label: 'Jewellery & watches', is_active: true, sort_order: 70 },
  { slug: 'hats-and-headwear', parent_slug: 'fashion-and-accessories', label: 'Hats & headwear', is_active: true, sort_order: 80 },
  { slug: 'eyewear', parent_slug: 'fashion-and-accessories', label: 'Eyewear', is_active: true, sort_order: 90 },

  // ─── 3. Home & Furniture ──────────────────────────────────────────────
  {
    slug: 'home-and-furniture',
    parent_slug: null,
    label: 'Home & Furniture',
    is_active: true,
    sort_order: 30,
    description: 'Furniture, home decor, lighting and household textiles.',
  },
  // PRESERVED launch slug.
  {
    slug: 'furniture-and-interior',
    parent_slug: 'home-and-furniture',
    label: 'Furniture & interior',
    is_active: true,
    sort_order: 10,
    description:
      'Teak, rattan and solid-wood furniture together with interior pieces.',
  },
  { slug: 'living-room-furniture', parent_slug: 'home-and-furniture', label: 'Living room furniture', is_active: true, sort_order: 20 },
  { slug: 'bedroom-furniture', parent_slug: 'home-and-furniture', label: 'Bedroom furniture', is_active: true, sort_order: 30 },
  { slug: 'dining-furniture', parent_slug: 'home-and-furniture', label: 'Dining furniture', is_active: true, sort_order: 40 },
  { slug: 'outdoor-furniture', parent_slug: 'home-and-furniture', label: 'Outdoor furniture', is_active: true, sort_order: 50 },
  { slug: 'home-decor', parent_slug: 'home-and-furniture', label: 'Home decor', is_active: true, sort_order: 60 },
  { slug: 'lighting', parent_slug: 'home-and-furniture', label: 'Lighting', is_active: true, sort_order: 70 },
  { slug: 'rugs-and-textiles', parent_slug: 'home-and-furniture', label: 'Rugs & textiles', is_active: true, sort_order: 80 },
  { slug: 'kitchenware', parent_slug: 'home-and-furniture', label: 'Kitchenware & tableware', is_active: true, sort_order: 90 },
  { slug: 'bathroom-fixtures', parent_slug: 'home-and-furniture', label: 'Bathroom fixtures', is_active: true, sort_order: 100 },

  // ─── 4. Beauty & Personal Care ────────────────────────────────────────
  {
    slug: 'beauty-and-personal-care',
    parent_slug: null,
    label: 'Beauty & Personal Care',
    is_active: true,
    sort_order: 40,
  },
  { slug: 'skincare', parent_slug: 'beauty-and-personal-care', label: 'Skincare', is_active: true, sort_order: 10 },
  { slug: 'haircare', parent_slug: 'beauty-and-personal-care', label: 'Haircare', is_active: true, sort_order: 20 },
  { slug: 'makeup-and-cosmetics', parent_slug: 'beauty-and-personal-care', label: 'Makeup & cosmetics', is_active: true, sort_order: 30 },
  { slug: 'fragrance', parent_slug: 'beauty-and-personal-care', label: 'Fragrance', is_active: true, sort_order: 40 },
  { slug: 'personal-hygiene', parent_slug: 'beauty-and-personal-care', label: 'Personal hygiene', is_active: true, sort_order: 50 },
  { slug: 'mens-grooming', parent_slug: 'beauty-and-personal-care', label: "Men's grooming", is_active: true, sort_order: 60 },
  { slug: 'natural-and-herbal', parent_slug: 'beauty-and-personal-care', label: 'Natural & herbal', is_active: true, sort_order: 70 },

  // ─── 5. Electronics ───────────────────────────────────────────────────
  {
    slug: 'electronics',
    parent_slug: null,
    label: 'Electronics',
    is_active: true,
    sort_order: 50,
  },
  { slug: 'mobile-phones-and-accessories', parent_slug: 'electronics', label: 'Mobile phones & accessories', is_active: true, sort_order: 10 },
  { slug: 'computers-and-laptops', parent_slug: 'electronics', label: 'Computers & laptops', is_active: true, sort_order: 20 },
  { slug: 'audio-equipment', parent_slug: 'electronics', label: 'Audio equipment', is_active: true, sort_order: 30 },
  { slug: 'cameras-and-photography', parent_slug: 'electronics', label: 'Cameras & photography', is_active: true, sort_order: 40 },
  { slug: 'home-appliances', parent_slug: 'electronics', label: 'Home appliances', is_active: true, sort_order: 50 },
  { slug: 'smart-home-devices', parent_slug: 'electronics', label: 'Smart home devices', is_active: true, sort_order: 60 },
  { slug: 'gaming-consoles', parent_slug: 'electronics', label: 'Gaming consoles & accessories', is_active: true, sort_order: 70 },
  { slug: 'wearable-tech', parent_slug: 'electronics', label: 'Wearable tech', is_active: true, sort_order: 80 },

  // ─── 6. Automotive & Transport ────────────────────────────────────────
  {
    slug: 'automotive-and-transport',
    parent_slug: null,
    label: 'Automotive & Transport',
    is_active: true,
    sort_order: 60,
  },
  { slug: 'car-parts-and-accessories', parent_slug: 'automotive-and-transport', label: 'Car parts & accessories', is_active: true, sort_order: 10 },
  { slug: 'motorcycle-parts-and-accessories', parent_slug: 'automotive-and-transport', label: 'Motorcycle parts & accessories', is_active: true, sort_order: 20 },
  { slug: 'bicycle-parts-and-accessories', parent_slug: 'automotive-and-transport', label: 'Bicycle parts & accessories', is_active: true, sort_order: 30 },
  { slug: 'car-care-and-maintenance', parent_slug: 'automotive-and-transport', label: 'Car care & maintenance', is_active: true, sort_order: 40 },
  { slug: 'vehicle-electronics', parent_slug: 'automotive-and-transport', label: 'Vehicle electronics', is_active: true, sort_order: 50 },
  { slug: 'tyres-and-wheels', parent_slug: 'automotive-and-transport', label: 'Tyres & wheels', is_active: true, sort_order: 60 },

  // ─── 7. Garden & Outdoor ──────────────────────────────────────────────
  {
    slug: 'garden-and-outdoor',
    parent_slug: null,
    label: 'Garden & Outdoor',
    is_active: true,
    sort_order: 70,
  },
  { slug: 'garden-tools', parent_slug: 'garden-and-outdoor', label: 'Garden tools', is_active: true, sort_order: 10 },
  { slug: 'plants-and-seeds', parent_slug: 'garden-and-outdoor', label: 'Plants & seeds', is_active: true, sort_order: 20 },
  { slug: 'outdoor-cooking', parent_slug: 'garden-and-outdoor', label: 'Outdoor cooking & BBQ', is_active: true, sort_order: 30 },
  { slug: 'camping-and-hiking', parent_slug: 'garden-and-outdoor', label: 'Camping & hiking', is_active: true, sort_order: 40 },
  { slug: 'pool-and-spa', parent_slug: 'garden-and-outdoor', label: 'Pool & spa', is_active: true, sort_order: 50 },
  { slug: 'landscaping', parent_slug: 'garden-and-outdoor', label: 'Landscaping supplies', is_active: true, sort_order: 60 },

  // ─── 8. Food & Grocery ────────────────────────────────────────────────
  {
    slug: 'food-and-grocery',
    parent_slug: null,
    label: 'Food & Grocery',
    is_active: true,
    sort_order: 80,
  },
  { slug: 'fresh-produce', parent_slug: 'food-and-grocery', label: 'Fresh produce', is_active: true, sort_order: 10 },
  { slug: 'pantry-staples', parent_slug: 'food-and-grocery', label: 'Pantry staples', is_active: true, sort_order: 20 },
  { slug: 'snacks-and-confectionery', parent_slug: 'food-and-grocery', label: 'Snacks & confectionery', is_active: true, sort_order: 30 },
  { slug: 'beverages', parent_slug: 'food-and-grocery', label: 'Beverages', is_active: true, sort_order: 40 },
  { slug: 'coffee-and-tea', parent_slug: 'food-and-grocery', label: 'Coffee & tea', is_active: true, sort_order: 50 },
  { slug: 'specialty-foods', parent_slug: 'food-and-grocery', label: 'Specialty & regional foods', is_active: true, sort_order: 60 },
  { slug: 'spices-and-condiments', parent_slug: 'food-and-grocery', label: 'Spices & condiments', is_active: true, sort_order: 70 },

  // ─── 9. Health & Medical ──────────────────────────────────────────────
  {
    slug: 'health-and-medical',
    parent_slug: null,
    label: 'Health & Medical',
    is_active: true,
    sort_order: 90,
  },
  { slug: 'vitamins-and-supplements', parent_slug: 'health-and-medical', label: 'Vitamins & supplements', is_active: true, sort_order: 10 },
  { slug: 'medical-devices', parent_slug: 'health-and-medical', label: 'Medical devices', is_active: true, sort_order: 20 },
  { slug: 'first-aid', parent_slug: 'health-and-medical', label: 'First aid', is_active: true, sort_order: 30 },
  { slug: 'mobility-aids', parent_slug: 'health-and-medical', label: 'Mobility aids', is_active: true, sort_order: 40 },
  { slug: 'traditional-medicine', parent_slug: 'health-and-medical', label: 'Traditional medicine', is_active: true, sort_order: 50 },

  // ─── 10. Sports & Fitness ─────────────────────────────────────────────
  {
    slug: 'sports-and-fitness',
    parent_slug: null,
    label: 'Sports & Fitness',
    is_active: true,
    sort_order: 100,
  },
  { slug: 'exercise-equipment', parent_slug: 'sports-and-fitness', label: 'Exercise equipment', is_active: true, sort_order: 10 },
  { slug: 'team-sports', parent_slug: 'sports-and-fitness', label: 'Team sports', is_active: true, sort_order: 20 },
  { slug: 'water-sports', parent_slug: 'sports-and-fitness', label: 'Water sports', is_active: true, sort_order: 30 },
  { slug: 'cycling', parent_slug: 'sports-and-fitness', label: 'Cycling', is_active: true, sort_order: 40 },
  { slug: 'yoga-and-pilates', parent_slug: 'sports-and-fitness', label: 'Yoga & pilates', is_active: true, sort_order: 50 },
  { slug: 'martial-arts', parent_slug: 'sports-and-fitness', label: 'Martial arts', is_active: true, sort_order: 60 },
  { slug: 'outdoor-sports', parent_slug: 'sports-and-fitness', label: 'Outdoor sports', is_active: true, sort_order: 70 },

  // ─── 11. Toys, Games & Baby ───────────────────────────────────────────
  {
    slug: 'toys-games-and-baby',
    parent_slug: null,
    label: 'Toys, Games & Baby',
    is_active: true,
    sort_order: 110,
  },
  { slug: 'baby-care', parent_slug: 'toys-games-and-baby', label: 'Baby care', is_active: true, sort_order: 10 },
  { slug: 'childrens-toys', parent_slug: 'toys-games-and-baby', label: "Children's toys", is_active: true, sort_order: 20 },
  { slug: 'board-games-and-puzzles', parent_slug: 'toys-games-and-baby', label: 'Board games & puzzles', is_active: true, sort_order: 30 },
  { slug: 'educational-toys', parent_slug: 'toys-games-and-baby', label: 'Educational toys', is_active: true, sort_order: 40 },
  { slug: 'outdoor-toys', parent_slug: 'toys-games-and-baby', label: 'Outdoor toys', is_active: true, sort_order: 50 },
  { slug: 'nursery-furniture', parent_slug: 'toys-games-and-baby', label: 'Nursery furniture', is_active: true, sort_order: 60 },

  // ─── 12. Office & Business Supplies ───────────────────────────────────
  {
    slug: 'office-and-business-supplies',
    parent_slug: null,
    label: 'Office & Business Supplies',
    is_active: true,
    sort_order: 120,
  },
  { slug: 'stationery', parent_slug: 'office-and-business-supplies', label: 'Stationery', is_active: true, sort_order: 10 },
  { slug: 'office-furniture', parent_slug: 'office-and-business-supplies', label: 'Office furniture', is_active: true, sort_order: 20 },
  { slug: 'printers-and-ink', parent_slug: 'office-and-business-supplies', label: 'Printers & ink', is_active: true, sort_order: 30 },
  { slug: 'storage-and-filing', parent_slug: 'office-and-business-supplies', label: 'Storage & filing', is_active: true, sort_order: 40 },
  { slug: 'business-electronics', parent_slug: 'office-and-business-supplies', label: 'Business electronics', is_active: true, sort_order: 50 },

  // ─── 13. Pet Supplies ─────────────────────────────────────────────────
  {
    slug: 'pet-supplies',
    parent_slug: null,
    label: 'Pet Supplies',
    is_active: true,
    sort_order: 130,
  },
  { slug: 'dog-supplies', parent_slug: 'pet-supplies', label: 'Dog supplies', is_active: true, sort_order: 10 },
  { slug: 'cat-supplies', parent_slug: 'pet-supplies', label: 'Cat supplies', is_active: true, sort_order: 20 },
  { slug: 'fish-and-aquarium', parent_slug: 'pet-supplies', label: 'Fish & aquarium', is_active: true, sort_order: 30 },
  { slug: 'bird-supplies', parent_slug: 'pet-supplies', label: 'Bird supplies', is_active: true, sort_order: 40 },
  { slug: 'small-pet-supplies', parent_slug: 'pet-supplies', label: 'Small pet supplies', is_active: true, sort_order: 50 },

  // ─── 14. Arts, Crafts & Collectables ──────────────────────────────────
  {
    slug: 'arts-crafts-and-collectables',
    parent_slug: null,
    label: 'Arts, Crafts & Collectables',
    is_active: true,
    sort_order: 140,
  },
  { slug: 'art-supplies', parent_slug: 'arts-crafts-and-collectables', label: 'Art supplies', is_active: true, sort_order: 10 },
  { slug: 'craft-materials', parent_slug: 'arts-crafts-and-collectables', label: 'Craft materials', is_active: true, sort_order: 20 },
  { slug: 'handmade-goods', parent_slug: 'arts-crafts-and-collectables', label: 'Handmade goods', is_active: true, sort_order: 30 },
  { slug: 'antiques-and-collectables', parent_slug: 'arts-crafts-and-collectables', label: 'Antiques & collectables', is_active: true, sort_order: 40 },
  { slug: 'musical-instruments', parent_slug: 'arts-crafts-and-collectables', label: 'Musical instruments', is_active: true, sort_order: 50 },
  { slug: 'batik-and-textiles', parent_slug: 'arts-crafts-and-collectables', label: 'Batik & textiles', is_active: true, sort_order: 60 },
  { slug: 'wood-carvings', parent_slug: 'arts-crafts-and-collectables', label: 'Wood carvings', is_active: true, sort_order: 70 },

  // ─── 15. Building & Construction Materials ────────────────────────────
  {
    slug: 'building-and-construction-materials',
    parent_slug: null,
    label: 'Building & Construction Materials',
    is_active: true,
    sort_order: 150,
  },
  { slug: 'lumber-and-wood', parent_slug: 'building-and-construction-materials', label: 'Lumber & wood', is_active: true, sort_order: 10 },
  { slug: 'cement-and-concrete', parent_slug: 'building-and-construction-materials', label: 'Cement & concrete', is_active: true, sort_order: 20 },
  { slug: 'tiles-and-flooring', parent_slug: 'building-and-construction-materials', label: 'Tiles & flooring', is_active: true, sort_order: 30 },
  { slug: 'plumbing-materials', parent_slug: 'building-and-construction-materials', label: 'Plumbing materials', is_active: true, sort_order: 40 },
  { slug: 'electrical-materials', parent_slug: 'building-and-construction-materials', label: 'Electrical materials', is_active: true, sort_order: 50 },
  { slug: 'roofing-materials', parent_slug: 'building-and-construction-materials', label: 'Roofing materials', is_active: true, sort_order: 60 },
  { slug: 'doors-and-windows', parent_slug: 'building-and-construction-materials', label: 'Doors & windows', is_active: true, sort_order: 70 },
  { slug: 'paint-and-coatings', parent_slug: 'building-and-construction-materials', label: 'Paint & coatings', is_active: true, sort_order: 80 },

  // ─── 16. Agriculture & Farming ────────────────────────────────────────
  {
    slug: 'agriculture-and-farming',
    parent_slug: null,
    label: 'Agriculture & Farming',
    is_active: true,
    sort_order: 160,
  },
  { slug: 'agricultural-seeds-and-plants', parent_slug: 'agriculture-and-farming', label: 'Seeds & plants', is_active: true, sort_order: 10 },
  { slug: 'fertilisers-and-soil', parent_slug: 'agriculture-and-farming', label: 'Fertilisers & soil', is_active: true, sort_order: 20 },
  { slug: 'farm-equipment', parent_slug: 'agriculture-and-farming', label: 'Farm equipment', is_active: true, sort_order: 30 },
  { slug: 'livestock-supplies', parent_slug: 'agriculture-and-farming', label: 'Livestock supplies', is_active: true, sort_order: 40 },
  { slug: 'irrigation-systems', parent_slug: 'agriculture-and-farming', label: 'Irrigation systems', is_active: true, sort_order: 50 },
  { slug: 'aquaculture-supplies', parent_slug: 'agriculture-and-farming', label: 'Aquaculture supplies', is_active: true, sort_order: 60 },

  // ─── 17. Industrial & Commercial Equipment ────────────────────────────
  {
    slug: 'industrial-and-commercial-equipment',
    parent_slug: null,
    label: 'Industrial & Commercial Equipment',
    is_active: true,
    sort_order: 170,
  },
  { slug: 'heavy-machinery', parent_slug: 'industrial-and-commercial-equipment', label: 'Heavy machinery', is_active: true, sort_order: 10 },
  { slug: 'manufacturing-equipment', parent_slug: 'industrial-and-commercial-equipment', label: 'Manufacturing equipment', is_active: true, sort_order: 20 },
  { slug: 'industrial-automation', parent_slug: 'industrial-and-commercial-equipment', label: 'Industrial automation', is_active: true, sort_order: 30 },
  { slug: 'material-handling', parent_slug: 'industrial-and-commercial-equipment', label: 'Material handling', is_active: true, sort_order: 40 },
  { slug: 'commercial-kitchen-equipment', parent_slug: 'industrial-and-commercial-equipment', label: 'Commercial kitchen equipment', is_active: true, sort_order: 50 },
  { slug: 'industrial-electrical', parent_slug: 'industrial-and-commercial-equipment', label: 'Industrial electrical', is_active: true, sort_order: 60 },
  { slug: 'industrial-safety', parent_slug: 'industrial-and-commercial-equipment', label: 'Industrial safety', is_active: true, sort_order: 70 },
];

// ─────────────────────────────────────────────────────────────────────────
// Integrity validation — runs once at module load.
// ─────────────────────────────────────────────────────────────────────────
//
// Guarantees enforced:
//   • slugs are unique
//   • every `parent_slug` points at a slug that exists
//   • no cycles (walking `parent_slug` always reaches null within N steps)
//   • slugs are lowercase-kebab-case
//
// A violation crashes the module at import time so a broken registry can
// never reach the renderer.

const _SLUG_SHAPE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function _validateRegistry(nodes: ReadonlyArray<ImCategoryNode>): void {
  const bySlug = new Map<string, ImCategoryNode>();
  for (const n of nodes) {
    if (!_SLUG_SHAPE.test(n.slug)) {
      throw new Error(
        `[im-categories] slug "${n.slug}" is not lowercase-kebab-case.`,
      );
    }
    if (bySlug.has(n.slug)) {
      throw new Error(
        `[im-categories] duplicate slug "${n.slug}" in registry.`,
      );
    }
    bySlug.set(n.slug, n);
  }
  for (const n of nodes) {
    if (n.parent_slug !== null && !bySlug.has(n.parent_slug)) {
      throw new Error(
        `[im-categories] node "${n.slug}" references missing parent "${n.parent_slug}".`,
      );
    }
    // Cycle check — walk at most `nodes.length` steps; if we loop that
    // many times without hitting null the parent chain is cyclic.
    let cursor: ImCategoryNode | undefined = n;
    let steps = 0;
    while (cursor && cursor.parent_slug !== null) {
      cursor = bySlug.get(cursor.parent_slug);
      steps += 1;
      if (steps > nodes.length) {
        throw new Error(
          `[im-categories] cycle detected in parent chain starting at "${n.slug}".`,
        );
      }
    }
  }
}
_validateRegistry(IM_CATEGORY_REGISTRY);

// ─────────────────────────────────────────────────────────────────────────
// Public helpers
// ─────────────────────────────────────────────────────────────────────────

/**
 * Lookup a single node by slug. Returns `null` when the slug does not
 * exist in the registry.
 */
export function getCategoryNode(slug: ImCategorySlug): ImCategoryNode | null {
  return IM_CATEGORY_REGISTRY.find((n) => n.slug === slug) ?? null;
}

/**
 * Resolve a category label.
 *
 *   - If `locale` is supplied and the node has a translation for it,
 *     returns that translation.
 *   - Otherwise returns the default English `label`.
 *   - If the slug is not in the registry, returns the slug itself so
 *     legacy data never renders as blank.
 */
export function categoryLabel(
  slug: ImCategorySlug,
  locale?: string,
): string {
  const node = getCategoryNode(slug);
  if (!node) return slug;
  if (locale && node.i18n_labels && node.i18n_labels[locale]) {
    return node.i18n_labels[locale];
  }
  return node.label;
}

/**
 * Only categories currently flagged `is_active: true`. Preferred for
 * public browse / selection surfaces. Inactive slugs still resolve via
 * `getCategoryNode` and `categoryLabel` so historical product records
 * keep rendering.
 */
export function listActiveCategories(): ImCategoryNode[] {
  return IM_CATEGORY_REGISTRY.filter((n) => n.is_active);
}

/** Only the worldwide main categories — the roots. */
export function listRootCategories(): ImCategoryNode[] {
  return IM_CATEGORY_REGISTRY
    .filter((n) => n.parent_slug === null)
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order);
}

/** Direct children of the given parent, active only, sorted. */
export function listChildCategories(
  parentSlug: ImCategorySlug,
): ImCategoryNode[] {
  return IM_CATEGORY_REGISTRY
    .filter((n) => n.parent_slug === parentSlug && n.is_active)
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order);
}

/**
 * Full ancestry chain from root to node, inclusive. Returns `[]` when
 * the slug is unknown. Useful for breadcrumbs.
 */
export function getCategoryAncestry(slug: ImCategorySlug): ImCategoryNode[] {
  const chain: ImCategoryNode[] = [];
  let cursor = getCategoryNode(slug);
  const seen = new Set<string>();
  while (cursor && !seen.has(cursor.slug)) {
    chain.unshift(cursor);
    seen.add(cursor.slug);
    if (cursor.parent_slug === null) break;
    cursor = getCategoryNode(cursor.parent_slug);
  }
  return chain;
}

/**
 * Walks the subtree rooted at `rootSlug` and returns every descendant
 * slug — including the root itself. Used to answer "show me every
 * product under this main category" when a product is tagged at a
 * deeper leaf.
 */
export function listDescendantSlugs(rootSlug: ImCategorySlug): string[] {
  const out: string[] = [];
  const stack: string[] = [rootSlug];
  const seen = new Set<string>();
  while (stack.length > 0) {
    const s = stack.pop()!;
    if (seen.has(s)) continue;
    seen.add(s);
    out.push(s);
    for (const child of IM_CATEGORY_REGISTRY.filter(
      (n) => n.parent_slug === s,
    )) {
      stack.push(child.slug);
    }
  }
  return out;
}

/**
 * Hierarchical tree shape — used by the HQ category viewer and any
 * other surface that wants to render the taxonomy as a tree.
 */
export interface ImCategoryTreeNode extends ImCategoryNode {
  readonly children: ImCategoryTreeNode[];
}

export function buildCategoryTree(): ImCategoryTreeNode[] {
  const byParent = new Map<string | null, ImCategoryNode[]>();
  for (const n of IM_CATEGORY_REGISTRY) {
    const arr = byParent.get(n.parent_slug) ?? [];
    arr.push(n);
    byParent.set(n.parent_slug, arr);
  }
  for (const [, arr] of byParent) {
    arr.sort((a, b) => a.sort_order - b.sort_order);
  }
  function hydrate(node: ImCategoryNode): ImCategoryTreeNode {
    const kids = (byParent.get(node.slug) ?? []).map(hydrate);
    return { ...node, children: kids };
  }
  return (byParent.get(null) ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(hydrate);
}

/**
 * Backward-compat view of the launch registry — kept so legacy code
 * that imported the three launch categories as a flat list keeps
 * working. Prefer `listRootCategories()` for new code.
 */
export const IM_PRODUCT_CATEGORIES: ReadonlyArray<{
  readonly slug: ImCategorySlug;
  readonly label: string;
}> = IM_CATEGORY_REGISTRY.map((n) => ({ slug: n.slug, label: n.label }));
