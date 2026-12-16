'use client';

// src/app/find-products/[productId]/_product-page-client.tsx
//
// Premium product-detail layout for IndonesianMade.
//
// Design direction (owner-approved 2026-12-12 "premium pass"):
//   - one unified surface (warm charcoal glass + 1px brass hairline)
//   - champagne + brass gold instead of the earlier bright lemon yellow
//   - system-serif display for product name + price ("PRICE" eyebrow)
//   - cream body text; warm charcoal ink (not pure black)
//   - round ink thumbnail arrows with brass hairline + brass chevron
//   - ghost quantity stepper with brass hairline + cream glyph
//   - "Ask Supplier" ink-fill-on-brass-hairline-with-brass-text (classic
//     luxury cue); "Add to cart" outlined, fills brass on hover
//   - long low-opacity shadows + brass hairline dividers instead of
//     chunky borders
//
// No webfont added — uses the system serif stack to keep the network
// cost at zero. Swap to a Google-hosted serif later if desired.
//
// Enquiry-first: no payment is captured anywhere on this page.

import * as React from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  FileText,
  Layers,
  Tag,
  Hash,
  Package,
  Wrench,
  Boxes,
  Ruler,
  PlusCircle,
  Palette,
  Lock,
  Weight,
  Maximize2,
  Scale,
  Globe,
  CircleDot,
  Info,
  HelpCircle,
  MessageCircle,
  ListChecks,
  Boxes as BoxesIcon,
  X as XIcon,
  Menu,
  Search,
  ShoppingBag,
  User,
  Play,
  type LucideIcon,
} from 'lucide-react';
import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import { formatPrice, formatPriceParts } from '@/lib/im-cart/format-price';
import { formatProductPrice } from '@/lib/im-cart/format-product-price';
import { toCustomerSpecValue } from '@/lib/im-cart/spec-display';
import {
  addToCart,
  getCartCount,
  subscribe as subscribeCart,
} from '@/lib/im-cart/cart-store';
import { FloatingCartPill } from '@/components/cart/floating-cart-pill';
import { useCartDrawer } from '@/components/cart/cart-drawer-provider';
import { findImTemplate } from '@/lib/im-variants/templates';
import { resolveRenderableVariantGroup } from '@/lib/im-variants/matrix-to-group-adapter';
import {
  ProductFaq,
  type ProductFaqEntry,
} from '@/components/products/product-faq';
import { AskSellerDialog } from '@/components/chat/ask-seller-dialog';

/* ──────────────────────────────── palette ─────────────────────────────── */

// Champagne — the primary filled-button/accent gold. Warmer and darker
// than the earlier lemon #F4C842; reads expensive rather than cheerful.
const CHAMPAGNE = '#E6C27A';
// Yellow rim — hairlines, secondary accent, eyebrow micro-text. Owner
// requested yellow theme for all rim/border tones (2026-12-12 refine).
const BRASS = '#F4C842';
// Deeper brass — used for high-contrast micro-text on white surfaces
// (header tagline, muted brass labels). Matches the Tailwind
// `brand-gold-deep` token.
const BRASS_DEEP = '#D4A017';
// Translucent yellow for 1-px card borders (rims).
const BRASS_HAIRLINE = 'rgba(244,200,66,0.55)';
// Lower-opacity yellow for in-card row dividers.
const BRASS_RULE = 'rgba(244,200,66,0.32)';
// Warm charcoal — not pure black. Slightly bluer than coffee, less
// clinical than #000, and matches the navy brand tokens.
const CHARCOAL = '#141821';
// Page + card surfaces. Dark navy theme (owner direction 2026-12-14 —
// product detail page must share the same colour theme as the directory
// pages and landing page). Page-surface = brand-navy, cards = brand-navy-card.
const PAGE_NAVY = '#0B1220';     // Tailwind `brand-navy` — whole-page surface.
const CARD_WHITE = '#1A2234';    // Tailwind `brand-navy-card` — card surface.
                                 // Name retained for minimal churn; the token
                                 // is a dark card after the 2026-12-14 flip.
const CREAM = '#FAF6EC';         // Body text on dark surfaces.
const CREAM_SOFT = 'rgba(250,246,236,0.72)'; // Muted body text on dark.
// Cream tokens for text that stays INSIDE still-dark modal surfaces
// (lightbox over image, buyers guide modal). Owner directive
// 2026-12-13 M: modals over dark imagery keep cream text.
const MODAL_CREAM = '#FAF6EC';
const MODAL_CREAM_SOFT = 'rgba(250,246,236,0.72)';
// Warm alert red — used for "Supplier unconfirmed" and other buyer-
// visible trust warnings (owner direction 2026-12-12 PM). Not a
// destructive-action red; just a clear warm warning tone that reads
// well on the dark charcoal surface.
const ALERT_RED = '#E85C56';
// Deep red — close buttons / dismiss affordances inside lightboxes.
// Owner direction 2026-12-13 "close button should be dark red colour".
// Deeper and cooler than ALERT_RED so it reads as "dismiss" rather than
// "warning".
const DARK_RED = '#8B1E1E';
// In-stock dot green + its translucent pulse ring. Owner direction
// 2026-12-13 "the in-stock dot should be green colour and have a ping
// - green". Matches the brand green used on the admin-verified tick
// (#2FBF71) for a consistent "all good" signal.
const STOCK_GREEN = '#2FBF71';
const STOCK_GREEN_SOFT = 'rgba(47,191,113,0.55)';
// Soft, long shadow — reads as atmosphere, not as a hard drop.
const LONG_SHADOW = '0 24px 48px -16px rgba(0,0,0,0.55)';

// Font stack — Arial globally, per owner rule 2026-12-12 ("arial font is
// rule for all app"). Single stack for every surface on this page; no
// serif, no Inter-first override.
const SANS = 'Arial, Helvetica, system-ui, sans-serif';
// Neutral gray glyph colour for the quantity +/- buttons (display-only,
// owner request 2026-12-12).
const GRAY_GLYPH = '#8A8E97';

/* ──────────────────────────────── component ───────────────────────────── */

export function ProductPageClient({
  product,
  locale,
  faqs = [],
}: {
  product: ImMockProduct;
  locale: 'en' | 'id';
  /** Server-shuffled editorial Q&A list — now rendered inside the
   *  FAQ side-panel modal driven by `faqPanelOpen`. */
  faqs?: ReadonlyArray<ProductFaqEntry>;
}) {
  const priceEntry =
    product.price_by_locale[locale] ?? product.price_by_locale.en;
  // Owner directive 2026-12-14: unknown-basis prices must never render
  // as currency. `priceDisplay.kind === 'formatted'` is the only state
  // where monetary rendering is permitted; other states carry a
  // non-monetary human label ("Price on request" / "Price unavailable").
  const priceDisplay = formatProductPrice({
    product,
    priceMinor: priceEntry.minor,
    currency: priceEntry.currency,
    locale,
  });
  // Separated currency marker + amount for the single-row product-page
  // price render (currency smaller, amount larger). Only consulted
  // when `priceDisplay.kind === 'formatted'`.
  const priceParts = formatPriceParts({
    priceMinor: priceEntry.minor,
    currency: priceEntry.currency,
    locale,
  });

  const images = product.image_urls;
  // Unified media strip — all image_urls followed by an optional single
  // video (schema caps at one). The same `activeIndex` navigates both
  // the hero slot and the thumbnail strip. Video thumbnails show the
  // poster image with a play-triangle overlay; the hero slot swaps to a
  // muted autoplay <video> when the active entry is kind:'video'.
  type MediaEntry =
    | { kind: 'image'; url: string }
    | {
        kind: 'video';
        url: string;
        posterUrl: string;
        caption: string;
        durationSeconds: number;
      };
  const media: ReadonlyArray<MediaEntry> = React.useMemo(() => {
    const entries: MediaEntry[] = images.map((url) => ({
      kind: 'image' as const,
      url,
    }));
    if (product.video) {
      entries.push({
        kind: 'video',
        url: product.video.url,
        posterUrl: product.video.thumbnail_url,
        caption: product.video.caption,
        durationSeconds: product.video.duration_seconds,
      });
    }
    return entries;
  }, [images, product.video]);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const activeMedia = media[activeIndex] ?? null;
  const activeImage =
    activeMedia && activeMedia.kind === 'image' ? activeMedia.url : null;
  const activeVideo =
    activeMedia && activeMedia.kind === 'video' ? activeMedia : null;
  const [quantity, setQuantity] = React.useState(1);

  // Live cart count for the header cart icon's yellow badge. Reads
  // from the central cart-store via useSyncExternalStore so the badge
  // stays in sync across tabs + after Add-to-Cart within this page.
  // Returns 0 during SSR (store reads safely on the client only).
  const cartCount = React.useSyncExternalStore(
    subscribeCart,
    getCartCount,
    () => 0,
  );

  // Variant state — one qty entry per variant row. Absent from the
  // map means "not selected" (effective qty 0). The buyer sets a qty
  // per size and every entry with qty>0 becomes its own cart line.
  // Direct owner command 2026-12-12 — "buyer can add quantity for
  // each if need and then add to cart".
  // Resolve the variant group to render. Single-axis products use the
  // legacy `product.variants` field verbatim; multi-axis cycle4
  // recoveries live on `product.variants_matrix` and are flattened to
  // the same ImVariantGroup shape via the adapter. Memoised so the
  // flattened rows keep stable identity across renders — otherwise the
  // qty map and the stepper's row ids would churn.
  const resolvedVariants = React.useMemo(
    () => resolveRenderableVariantGroup(product),
    [product],
  );
  const variantGroup = resolvedVariants?.group ?? null;
  const variantMatrix = resolvedVariants?.matrix ?? null;
  const unresolvedAxisKeys =
    variantMatrix?.source_provenance.unresolved_axis_keys ?? [];
  const [variantQty, setVariantQty] = React.useState<Record<string, number>>(
    {},
  );
  const sizeTemplate = variantGroup?.template_key
    ? findImTemplate(variantGroup.template_key)
    : null;
  const showSizeChart = !!(sizeTemplate && sizeTemplate.wantsSizeChart);
  const [sizeChartOpen, setSizeChartOpen] = React.useState(false);

  /** Effective minor-unit price for a variant row — falls back to the
   *  parent product's price when no override is set. */
  const variantPriceMinor = (rowId: string): number => {
    const row = variantGroup?.rows.find((r) => r.id === rowId);
    const override = row?.price_minor_override;
    if (typeof override === 'number' && override > 0) return override;
    return priceEntry.minor;
  };
  const [cartState, setCartState] = React.useState<'idle' | 'added'>('idle');
  // Side-drawer handle — opened right after every successful addToCart
  // so buyers see the item land in the cart without navigating away.
  const { openCart } = useCartDrawer();
  // Double-click guard — React state updates batch, so cartState alone
  // isn't a reliable re-entry block when a user mashes the button. A
  // ref is synchronous, flips to true at the top of the handler, and
  // releases on the same 1600ms timeout that dismisses the "Added"
  // feedback state.
  const addingRef = React.useRef(false);
  // Ask Seller a Question dialog state — owner 2026-12-15 guest-first journey.
  const [askSellerOpen, setAskSellerOpen] = React.useState(false);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [catalogueModalOpen, setCatalogueModalOpen] = React.useState(false);
  const [buyersGuideOpen, setBuyersGuideOpen] = React.useState(false);
  // Variant-lightbox: clicking a variant row image opens this modal
  // with that variant's image + name + price + qty stepper + add-to-cart
  // (owner direction 2026-12-13).
  const [variantLightboxId, setVariantLightboxId] = React.useState<
    string | null
  >(null);
  // Accordion open set — section 6 of the mockup. Keyed by panel id.
  // Multi-open (not a radio) so buyers can compare panels side-by-side.
  type AccordionKey = 'info' | 'specs';
  const [accordionOpen, setAccordionOpen] = React.useState<
    Record<AccordionKey, boolean>
  >({ info: false, specs: false });
  const toggleAccordion = (key: AccordionKey) =>
    setAccordionOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  // Right-side FAQ panel modal (section 7 of the mockup). Opened from the
  // "Questions & Answers" accordion header. Reuses the existing
  // `<ProductFaq>` component inside the drawer.
  const [faqPanelOpen, setFaqPanelOpen] = React.useState(false);
  const specsRef = React.useRef<HTMLDivElement | null>(null);
  const thumbRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  // Keep the active thumbnail scrolled into view whenever the carousel
  // advances (so arrow-navigating off-screen does not strand the user).
  React.useEffect(() => {
    const el = thumbRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [activeIndex]);

  // Lightbox: Escape to close + lock body scroll while open.
  React.useEffect(() => {
    if (!lightboxOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxOpen]);

  // Catalogue paywall modal: same Escape + body-scroll pattern.
  React.useEffect(() => {
    if (!catalogueModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCatalogueModalOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [catalogueModalOpen]);

  // Variant-lightbox: Escape to close + body-scroll lock.
  React.useEffect(() => {
    if (variantLightboxId === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVariantLightboxId(null);
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [variantLightboxId]);

  // FAQ side-panel modal (section 7 of the mockup): Escape to close +
  // body scroll lock while open. Mirrors the lightbox + buyers-guide
  // pattern so the three modals cannot double-lock scroll.
  React.useEffect(() => {
    if (!faqPanelOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFaqPanelOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [faqPanelOpen]);

  // Buyers Guide modal: same Escape + body-scroll pattern. Opens from
  // the top-nav "Buyers Guide" link where the Seller #N badge used to
  // sit (owner direction 2026-12-12 PM).
  React.useEffect(() => {
    if (!buyersGuideOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBuyersGuideOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [buyersGuideOpen]);

  // Owner direction 2026-12-14: every listing reads "In stock" by
  // default. Only when admin flips `stock_status` to `made_to_order`
  // (or `sold_out`) does the pill show the non-default state. The
  // 2026-12-13 I rule ("declared count ⇒ In stock") still holds — it
  // is subsumed by this default.
  const hasDeclaredCount =
    (product.stock.basis === 'seller_declared' ||
      product.stock.basis === 'independently_verified') &&
    typeof product.stock.count === 'number';
  const stockLabel =
    product.stock_status === 'sold_out'
      ? 'Sold out'
      : product.stock_status === 'made_to_order'
        ? 'Made to order'
        : 'In stock';

  // Lead-time pulled from the spec sheet when present so the stock line
  // reads "● Made to order · 6–8 weeks" rather than a naked label.
  const leadTimeEntry = product.spec.find((s) =>
    /lead[-\s]?time/i.test(s.label),
  );
  const stockDotColor =
    product.stock_status === 'sold_out'
      ? '#A26B6B'
      : product.stock_status === 'made_to_order'
        ? CHAMPAGNE
        : STOCK_GREEN;
  // Pulse whenever the pill is anything other than sold_out —
  // in-stock-by-default + explicit made_to_order both pulse.
  const stockPulses = product.stock_status !== 'sold_out';

  const incrementQty = () => setQuantity((q) => Math.min(99, q + 1));
  const decrementQty = () => setQuantity((q) => Math.max(1, q - 1));

  // Soft stock warning — set when the buyer requests more than the
  // seller-declared stock on any variant. Never blocks add-to-cart.
  // Honours the qty-vs-stock doctrine 2026-12-12: "the user can always
  // add more quantity than available on the stock. notification will
  // appear telling the user they have added more than stock available."
  const [stockWarning, setStockWarning] = React.useState<string | null>(null);

  const handleAddToCart = () => {
    // Re-entry guard — swallow rapid-fire double-clicks so one tap
    // can never produce two cart lines.
    if (addingRef.current) return;
    // Variant path — fan out one cart line per selected row with qty>0.
    if (variantGroup) {
      const selected = variantGroup.rows
        .map((r) => ({ row: r, qty: variantQty[r.id] ?? 0 }))
        .filter((s) => s.qty > 0);
      if (selected.length === 0) {
        setStockWarning(
          `Select at least one ${variantGroup.label.toLowerCase()} and set a quantity before adding to cart.`,
        );
        window.setTimeout(() => setStockWarning(null), 4200);
        return;
      }
      // Check each selected row against seller-declared stock.
      const overshoots = selected.filter((s) => {
        const declared = s.row.stock_count;
        return (
          typeof declared === 'number' &&
          declared >= 0 &&
          s.qty > declared
        );
      });
      for (const s of selected) {
        addToCart({
          kind: 'product',
          id: product.id,
          supplier_id: product.supplier.id,
          supplier_slug: product.supplier.slug,
          supplier_display_name: product.supplier.display_name,
          name: product.name,
          price_minor: variantPriceMinor(s.row.id),
          currency: priceEntry.currency,
          image_url: images[0] ?? null,
          quantity: s.qty,
          variants: [`${variantGroup.label}: ${s.row.name}`],
          description: product.short_description,
          // Freight Data Foundation Gate 1 (2026-12-15) — capture
          // measurement + provenance + scope at add-time so the cart
          // never has to re-resolve a stale record. The trio travels
          // together: value, basis (supplier_declared/estimated/
          // physically_verified) and scope (product_only/packed_shipping).
          // Missing fields on legacy records flow through as null and
          // render as UNCONFIRMED in the cart UI.
          weight_grams: product.weight_grams ?? null,
          weight_basis: product.weight_basis ?? null,
          weight_scope: product.weight_scope ?? null,
          dim_basis: product.dim_basis ?? null,
          dim_scope: product.dim_scope ?? null,
        });
      }
      if (overshoots.length > 0) {
        setStockWarning(
          "You've added more than our current stock figure. The seller will process your request and get back to you with confirmation and any lead-time adjustment.",
        );
      } else {
        setStockWarning(null);
      }
      // Reset variant selection so the picker is ready for another
      // add-to-cart pass without stacking the same quantities again.
      setVariantQty({});
      addingRef.current = true;
      setCartState('added');
      // Open the side-drawer so the buyer sees the newly-added line
      // land in the cart without leaving the product page. The drawer
      // subscribes to the same cart store via useSyncExternalStore and
      // picks up the writes we just performed.
      openCart();
      window.setTimeout(() => {
        setCartState('idle');
        addingRef.current = false;
      }, 1600);
      return;
    }

    // Non-variant path — original single-line behaviour, now also
    // honours the soft stock warning when the parent product carries
    // a seller-declared count.
    const parentDeclared =
      product.stock.basis === 'seller_declared' &&
      typeof product.stock.count === 'number'
        ? product.stock.count
        : null;
    addToCart({
      kind: 'product',
      id: product.id,
      supplier_id: product.supplier.id,
      supplier_slug: product.supplier.slug,
      supplier_display_name: product.supplier.display_name,
      name: product.name,
      price_minor: priceEntry.minor,
      currency: priceEntry.currency,
      image_url: images[0] ?? null,
      quantity,
      variants: [],
      description: product.short_description,
      // Freight Data Foundation Gate 1 (2026-12-15) — provenance trio.
      weight_grams: product.weight_grams ?? null,
      weight_basis: product.weight_basis ?? null,
      weight_scope: product.weight_scope ?? null,
      dim_basis: product.dim_basis ?? null,
      dim_scope: product.dim_scope ?? null,
    });
    if (parentDeclared !== null && quantity > parentDeclared) {
      setStockWarning(
        "You've added more than our current stock figure. The seller will process your request and get back to you with confirmation and any lead-time adjustment.",
      );
    } else {
      setStockWarning(null);
    }
    addingRef.current = true;
    setCartState('added');
    // Open the side-drawer so the newly-added line is immediately
    // visible — matches the variant path's behaviour.
    openCart();
    window.setTimeout(() => {
      setCartState('idle');
      addingRef.current = false;
    }, 1600);
  };

  const setRowQty = (rowId: string, next: number) => {
    const clamped = Math.max(0, Math.min(99, Math.floor(next)));
    setVariantQty((prev) => {
      const copy = { ...prev };
      if (clamped === 0) {
        delete copy[rowId];
      } else {
        copy[rowId] = clamped;
      }
      return copy;
    });
  };

  /** Total price across every selected variant in minor units. Drives
   *  the "Total Price" display under the variant list (owner direction
   *  2026-12-13). Computed lazily each render — small N, O(variants). */
  const totalSelectedPriceMinor = variantGroup
    ? variantGroup.rows.reduce((sum, r) => {
        const qty = variantQty[r.id] ?? 0;
        if (qty <= 0) return sum;
        return sum + variantPriceMinor(r.id) * qty;
      }, 0)
    : 0;

  // Plain-English stock line — honours the mock-values-as-facts doctrine:
  // when the basis is `awaiting_supplier_confirmation` we render the
  // status text, not a fabricated figure.
  const stockQuantityDisplay = (() => {
    const s = product.stock;
    if (s.basis === 'awaiting_supplier_confirmation' || s.count === null) {
      return 'Awaiting supplier confirmation';
    }
    const basisSuffix =
      s.basis === 'independently_verified'
        ? ' (verified)'
        : ' (seller-declared)';
    return `${s.count} available${basisSuffix}`;
  })();

  const conditionDisplay = product.condition
    ? product.condition === 'new'
      ? 'New'
      : 'Used'
    : 'Awaiting seller declaration';

  // Owner spec 2026-12-15 user add-on — Weight + Dimensions rows.
  // Owner follow-up 2026-12-15: these rows are STANDARD on every product
  // page. When a product hasn't yet attested a value we render the same
  // "Awaiting supplier confirmation" placeholder used by the Stock row —
  // honours the honesty doctrine: absent = unknown, never fabricated.
  //
  // Weight: under 1000 g rendered as "N g"; at or above 1 kg as "N.NN kg".
  // Dimensions: require all three axes to render a figure; a partial
  // measurement also falls through to the awaiting-confirmation
  // placeholder so a half-measured product never ships misleading dims.
  const AWAITING_SPEC_VALUE = 'Awaiting supplier confirmation';
  const weightGrams =
    typeof product.weight_grams === 'number' && product.weight_grams > 0
      ? product.weight_grams
      : null;
  const weightDisplay =
    weightGrams !== null
      ? weightGrams < 1000
        ? `${weightGrams} g`
        : `${(weightGrams / 1000).toFixed(2)} kg`
      : AWAITING_SPEC_VALUE;
  const dims = product.dimensions_cm ?? null;
  const dimsAllPresent =
    dims &&
    typeof dims.length === 'number' &&
    typeof dims.width === 'number' &&
    typeof dims.height === 'number';
  const dimsDisplay = dimsAllPresent
    ? `${dims!.length} × ${dims!.width} × ${dims!.height} cm`
    : AWAITING_SPEC_VALUE;

  // Owner directive 2026-12-15 — brand sits at the top of the specs
  // table when attested. Keeps brand distinct from the product name so
  // long marketplace titles can be shortened without losing the brand.
  // `null`/absent brand is omitted silently (never rendered as "----").
  const brandRow =
    typeof product.brand === 'string' && product.brand.trim().length > 0
      ? [{ label: 'Brand', value: product.brand.trim() }]
      : [];

  const specEntries = [
    ...brandRow,
    { label: 'Item Ref', value: product.sku },
    { label: 'Condition', value: conditionDisplay },
    { label: 'Availability', value: stockLabel },
    { label: 'Stock', value: stockQuantityDisplay },
    { label: 'Weight', value: weightDisplay },
    { label: 'Dimensions (L × W × H)', value: dimsDisplay },
    ...product.spec.map((s) => ({ label: s.label, value: s.value })),
  ];

  // Map a spec row's label to a lucide icon. Keeps the spec chart
  // readable at a glance — brand/model/weight/dimensions each get a
  // glyph that matches the field. Case-insensitive; falls back to a
  // neutral `Info` glyph for any unmapped label so the layout stays
  // uniform. Order matters — more specific matches come first.
  const iconForSpecLabel = (label: string): LucideIcon => {
    const l = label.toLowerCase();
    if (l.includes('availability') || l.includes('stock')) return CircleDot;
    if (l.includes('brand')) return Tag;
    if (l.includes('model') || l.includes('sku')) return Hash;
    if (l.includes('product type') || l.includes('category')) return Package;
    if (l.includes('construction') || l.includes('build')) return Wrench;
    if (l.includes('pocket') || l.includes('compartment')) return Boxes;
    if (l.includes('size')) return Ruler;
    if (l.includes('accessory') || l.includes('option')) return PlusCircle;
    if (l.includes('material') || l.includes('fabric')) return Layers;
    if (l.includes('colour') || l.includes('color')) return Palette;
    if (l.includes('closure') || l.includes('lock')) return Lock;
    if (l.includes('weight')) return Weight;
    if (l.includes('dimension') || l.includes('length') || l.includes('width'))
      return Maximize2;
    if (l.includes('capacity') || l.includes('load')) return Scale;
    if (l.includes('country') || l.includes('origin')) return Globe;
    if (l.includes('carrying') || l.includes('style')) return Package;
    return Info;
  };

  // Shared surface for every card on the page. Navy flip 2026-12-14 —
  // card = brand-navy-card (`CARD_WHITE` token kept as-is for minimal
  // churn), shadow deepened so the card lifts off the brand-navy page.
  const cardSurface: React.CSSProperties = {
    background: CARD_WHITE,
    border: `1px solid ${BRASS_HAIRLINE}`,
    borderLeft: `3px solid ${BRASS}`,
    borderRadius: 14,
    boxShadow: '0 8px 24px -12px rgba(0,0,0,0.55)',
  };

  return (
    <main
      className="relative min-h-dvh w-full"
      style={{
        // Navy page surface (owner direction 2026-12-14 — product
        // detail page must share the same colour theme as the directory
        // pages and landing page). `PAGE_NAVY` matches Tailwind
        // `brand-navy` used by `<main className="bg-brand-navy">` on the
        // landing + directory routes, so the three surfaces read as one
        // continuous theme.
        background: PAGE_NAVY,
        backgroundAttachment: 'scroll',
      }}
    >
      {/* Keyframes for the in-stock dot ping. Inlined because the
          project has no global stylesheet; scoped by a page-unique
          animation name so it cannot leak into other surfaces. */}
      <style>{`
        @keyframes im-stock-ping {
          0%   { transform: scale(1);   opacity: 0.75; }
          75%  { transform: scale(2.2); opacity: 0;    }
          100% { transform: scale(2.2); opacity: 0;    }
        }
        /* Thumbnail strip keeps its horizontal scroll behaviour (the
           carousel buttons + scrollIntoView rely on it) but hides the
           visible scrollbar across every engine — owner direction
           2026-12-13. */
        .im-no-scrollbar { scrollbar-width: none; -ms-overflow-style: none; }
        .im-no-scrollbar::-webkit-scrollbar { width: 0; height: 0; display: none; }
        /* Soft hairline between flat sections — replaces the glass
           card borders removed in the no-containers redesign
           (owner direction 2026-12-13 L). */
        .im-section-rule {
          height: 1px;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(244,200,66,0.18),
            transparent
          );
          margin: 0;
          border: 0;
        }
      `}</style>

      {/* 0. PRODUCT-PAGE HEADER — owner directive 2026-12-13 M mockup.
           Burger (left) · IndoniseaMade wordmark + tagline (centre) ·
           search / cart (with live yellow count badge) / account (right).
           Edge-to-edge white bar with a 1px brass hairline bottom. Sits
           ABOVE the padded content column; the global LandingHeader is
           suppressed for this route (see page.tsx). */}
      <header
        role="banner"
        aria-label="Product page header"
        style={{
          position: 'relative',
          zIndex: 20,
          width: '100%',
          background: PAGE_NAVY,
          borderBottom: `1px solid ${BRASS_HAIRLINE}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 14px',
          paddingTop: 'max(12px, env(safe-area-inset-top))',
          fontFamily: SANS,
        }}
      >
        {/* Burger — opens the Buyers-Guide modal as the closest existing
             in-page menu affordance. The shared drawer lives outside this
             client, so routing the burger to Buyers Guide keeps a single
             source of truth without duplicating the drawer component. */}
        <button
          type="button"
          onClick={() => setBuyersGuideOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={buyersGuideOpen}
          aria-label="Open menu"
          style={{
            background: 'transparent',
            border: 'none',
            padding: 6,
            margin: 0,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: CHARCOAL,
            cursor: 'pointer',
            borderRadius: 6,
          }}
        >
          <Menu size={22} strokeWidth={2.2} aria-hidden="true" />
        </button>

        {/* Wordmark + tagline — centre column. Links back to /find-products
             (closest to Back-to-directory the removed nav row provided). */}
        <Link
          href="/find-products"
          aria-label="Back to directory"
          style={{
            textDecoration: 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
            lineHeight: 1,
          }}
        >
          <span
            style={{
              fontFamily: SANS,
              fontSize: 17,
              fontWeight: 800,
              letterSpacing: '0.01em',
              color: CHARCOAL,
            }}
          >
            IndoniseaMade
          </span>
          <span
            style={{
              fontFamily: SANS,
              fontSize: 8,
              fontWeight: 700,
              letterSpacing: '0.22em',
              color: BRASS_DEEP,
              textTransform: 'uppercase',
            }}
          >
            Source &middot; Connect &middot; Grow
          </span>
        </Link>

        {/* Right icon cluster — search, cart (with live count badge),
             account. Cart badge is HIDDEN when count is 0 (honest — no
             fake "0" bubble). */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Link
            href="/search"
            aria-label="Search"
            style={{
              color: CHARCOAL,
              padding: 4,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 6,
            }}
          >
            <Search size={20} strokeWidth={2} aria-hidden="true" />
          </Link>
          <Link
            href="/cart"
            aria-label={
              cartCount > 0
                ? `Cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`
                : 'Cart'
            }
            style={{
              color: CHARCOAL,
              padding: 4,
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 6,
            }}
          >
            <ShoppingBag size={20} strokeWidth={2} aria-hidden="true" />
            {cartCount > 0 ? (
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: -2,
                  right: -2,
                  minWidth: 16,
                  height: 16,
                  padding: '0 4px',
                  borderRadius: 999,
                  background: BRASS,
                  color: CHARCOAL,
                  fontFamily: SANS,
                  fontSize: 10,
                  fontWeight: 800,
                  lineHeight: '16px',
                  textAlign: 'center',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.25)',
                }}
              >
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            ) : null}
          </Link>
          <Link
            href="/account"
            aria-label="Account"
            style={{
              color: CHARCOAL,
              padding: 4,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 6,
            }}
          >
            <User size={20} strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <div
        className="relative z-10 mx-auto w-full"
        data-im-product-page
        style={{
          maxWidth: 460,
          color: CHARCOAL,
          paddingLeft: 14,
          paddingRight: 14,
          paddingTop: 14,
          paddingBottom: 32,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          fontFamily: SANS,
        }}
      >

        {/* 1. HERO IMAGE 4:3 landscape — matches the owner's 2026-12-13 M
             mockup (`Rattan Bag Shop.png`). Carries a script "Authentic
             Indonesian Craftsmanship" overlay top-left + a yellow
             "Watch Video" pill bottom-left when the product has a video
             clip. The NEW/USED condition badge now sits top-RIGHT so it
             does not collide with the script. */}
        <section
          aria-label="Product images"
          style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
        >
          <div
            style={{
              border: `1px solid ${BRASS_HAIRLINE}`,
              borderRadius: 10,
              width: '100%',
              aspectRatio: '4 / 3',
              overflow: 'hidden',
              display: 'grid',
              placeItems: 'center',
              position: 'relative',
              background: '#FFFFFF',
            }}
          >
            {activeImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeImage}
                alt={product.name}
                onClick={() => setLightboxOpen(true)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                  cursor: 'zoom-in',
                }}
              />
            ) : activeVideo ? (
              // Muted autoplay-loop video in the main image slot; clicking
              // opens the fullscreen lightbox with full playback controls.
              // `playsInline` keeps iOS Safari from forcing fullscreen
              // playback on the inline hero preview. Silent by design —
              // the source clip has no audio track and `muted` is also
              // set so autoplay is allowed on every browser.
              <video
                key={activeVideo.url}
                src={activeVideo.url}
                poster={activeVideo.posterUrl}
                aria-label={activeVideo.caption}
                onClick={() => setLightboxOpen(true)}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                  cursor: 'zoom-in',
                  background: '#FFFFFF',
                }}
              />
            ) : (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: CREAM_SOFT,
                }}
              >
                Image pending
              </span>
            )}
            {/* Owner direction 2026-12-15 — removed the "Authentic
                Indonesian Craftsmanship / Timeless style. Lasting
                quality." script overlay so the hero image reads clean.
                Functional controls (Watch Video pill + NEW/USED badge)
                stay. */}
            {/* Watch Video pill — bottom-left. Only renders when a video
                is present in the product media. Clicking opens the
                fullscreen lightbox, same as clicking the hero itself. */}
            {media.some((m) => m.kind === 'video') ? (
              <button
                type="button"
                onClick={() => {
                  const vIndex = media.findIndex((m) => m.kind === 'video');
                  if (vIndex >= 0) setActiveIndex(vIndex);
                  setLightboxOpen(true);
                }}
                aria-label="Watch product video"
                style={{
                  position: 'absolute',
                  bottom: 14,
                  left: 14,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 999,
                  background: BRASS,
                  color: CHARCOAL,
                  fontFamily: SANS,
                  fontSize: 12,
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px -2px rgba(0,0,0,0.35)',
                }}
              >
                <Play size={12} strokeWidth={2.5} fill={CHARCOAL} aria-hidden="true" />
                Watch Video
              </button>
            ) : null}
            {/* NEW/USED condition badge — top-RIGHT of hero (moved from
                top-left to make room for the script overlay). Only
                renders when the seller has declared the condition. */}
            {product.condition ? (
              <span
                aria-label={`Product condition: ${product.condition}`}
                style={{
                  position: 'absolute',
                  top: 10,
                  right: 10,
                  padding: '4px 10px',
                  borderRadius: 4,
                  background: BRASS,
                  color: CHARCOAL,
                  fontFamily: SANS,
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  pointerEvents: 'none',
                  boxShadow: '0 4px 10px -4px rgba(0,0,0,0.5)',
                }}
              >
                {product.condition === 'new' ? 'New' : 'Used'}
              </span>
            ) : null}
          </div>

          {/* 2. THUMB STRIP — flat 4-tile grid matching the owner's
               2026-12-13 M mockup. Up to 4 visible thumbnails sit flush
               under the hero. When there are more than 4 media entries,
               a 5th "+N" overflow tile shows the next image behind a
               dark scrim and opens the lightbox on click so the buyer
               can see every image. No arrow buttons — row stays static
               and the buyer promotes any tile to the hero by tapping it.
               Preserves `activeIndex`/`setActiveIndex`/`thumbRefs` so
               the lightbox + condition-badge logic are unaffected. */}
          {media.length > 1 ? (
            <div
              style={{
                display: 'flex',
                gap: 8,
                width: '100%',
              }}
            >
              {media.slice(0, 4).map((entry, i) => {
                const isActive = i === activeIndex;
                const thumbSrc =
                  entry.kind === 'image' ? entry.url : entry.posterUrl;
                const isVideo = entry.kind === 'video';
                return (
                  <button
                    key={entry.url + i}
                    ref={(el) => {
                      thumbRefs.current[i] = el;
                    }}
                    type="button"
                    onClick={() => setActiveIndex(i)}
                    aria-label={
                      isVideo
                        ? 'Play product video'
                        : `Show image ${i + 1}`
                    }
                    aria-current={isActive ? 'true' : undefined}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      aspectRatio: '1 / 1',
                      borderRadius: 10,
                      border: isActive
                        ? `1.5px solid ${CHAMPAGNE}`
                        : `1px solid ${BRASS_HAIRLINE}`,
                      background: '#FFFFFF',
                      padding: 0,
                      overflow: 'hidden',
                      cursor: 'pointer',
                      position: 'relative',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbSrc}
                      alt=""
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        display: 'block',
                      }}
                    />
                    {isVideo ? (
                      <span
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'grid',
                          placeItems: 'center',
                          background: 'rgba(0,0,0,0.35)',
                          color: '#FFFFFF',
                          fontSize: 18,
                          lineHeight: 1,
                          textShadow: '0 1px 2px rgba(0,0,0,0.6)',
                          pointerEvents: 'none',
                        }}
                      >
                        ▶
                      </span>
                    ) : null}
                  </button>
                );
              })}
              {media.length > 4 ? (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={`Show all ${media.length} images`}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    aspectRatio: '1 / 1',
                    borderRadius: 10,
                    border: `1px solid ${BRASS_HAIRLINE}`,
                    padding: 0,
                    overflow: 'hidden',
                    cursor: 'pointer',
                    position: 'relative',
                    background: '#FFFFFF',
                  }}
                >
                  {/* Show the next image behind a dark scrim so the tile
                      still previews content rather than a blank chip. */}
                  {media[4] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={
                        media[4].kind === 'image'
                          ? media[4].url
                          : media[4].posterUrl
                      }
                      alt=""
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        display: 'block',
                        opacity: 0.6,
                      }}
                    />
                  ) : null}
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'grid',
                      placeItems: 'center',
                      background: 'rgba(0,0,0,0.55)',
                      color: '#FFFFFF',
                      fontFamily: SANS,
                      fontSize: 18,
                      fontWeight: 800,
                      letterSpacing: '0.02em',
                      pointerEvents: 'none',
                    }}
                  >
                    +{media.length - 4}
                  </span>
                </button>
              ) : null}
            </div>
          ) : null}

          {/* "View Catalogue" entry — renders ONLY when the seller has
              uploaded a PDF catalogue. Opens a paywall modal explaining
              the download fee + seller-contact disclosure. Hidden until a
              catalogue is uploaded to avoid implying one exists. */}
          {product.catalogue_pdf ? (
            <button
              type="button"
              onClick={() => setCatalogueModalOpen(true)}
              style={{
                alignSelf: 'center',
                marginTop: 2,
                padding: '8px 14px',
                borderRadius: 999,
                background: 'transparent',
                border: `1px solid ${BRASS}`,
                color: BRASS,
                fontFamily: SANS,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                cursor: 'pointer',
              }}
            >
              View Catalogue
            </button>
          ) : null}
        </section>

        {/* 3. IDENTITY BLOCK — mockup §3 (redesign 2026-12-13 M).
             Category pill (honest — hidden when no category), title +
             "In Stock" badge side-by-side, ships-from-Indonesia line,
             then the price block below. Reviews are NOT rendered here:
             until a real review system exists the UI never fabricates
             ★ stars or a count (owner honesty doctrine). */}
        <header
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            padding: '2px 0',
          }}
        >
          {/* Category pill removed 2026-12-14 per owner direction
              ("remove this badge from product page Workshop & tools ·
              Indonesia"). Category is still used internally for routing,
              taxonomy + similar-products matching; `Country of
              manufacture: Indonesia` remains in the spec sheet. */}

          {/* Title row: product name on the left, "In Stock" pill on
              the right. The pill mirrors the live stockLabel + colour
              computed above so Sold Out / Made to order variants are
              honest. */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <h1
              style={{
                margin: 0,
                flex: '1 1 auto',
                minWidth: 0,
                fontFamily: SANS,
                fontSize: 26,
                fontWeight: 600,
                lineHeight: 1.15,
                letterSpacing: '-0.005em',
                color: CREAM,
                wordBreak: 'break-word',
              }}
            >
              {product.name}
            </h1>
            <span
              aria-label={`Availability: ${stockLabel}`}
              style={{
                flexShrink: 0,
                marginTop: 4,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 9px',
                borderRadius: 999,
                background:
                  product.stock_status === 'sold_out'
                    ? 'rgba(162,107,107,0.14)'
                    : product.stock_status === 'made_to_order'
                      ? 'rgba(244,200,66,0.14)'
                      : 'rgba(47,191,113,0.14)',
                border: `1px solid ${stockDotColor}`,
                color: stockDotColor,
                fontFamily: SANS,
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              <span aria-hidden="true" style={{ fontSize: 12, lineHeight: 1 }}>
                {product.stock_status === 'sold_out' ? '×' : '✓'}
              </span>
              {stockLabel}
            </span>
          </div>

          {/* Ships from Indonesia — platform constant (country of
              manufacture always Indonesia). The flag glyph uses a
              Unicode regional-indicator sequence so there's no image
              dependency. */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontFamily: SANS,
              fontSize: 12,
              color: CREAM_SOFT,
              letterSpacing: '0.02em',
            }}
          >
            <span aria-hidden="true" style={{ fontSize: 14 }}>
              🇮🇩
            </span>
            <span>Ships from Indonesia</span>
          </div>

          {/* "Why this product" — up to 3 short HQ-authored reasons shown
              directly above the price. Only renders when at least one
              non-empty entry is present; honest fallback: never fabricated
              and never machine-derived from specs. Slice to 3 defensively
              in case the override holds a longer array for a prior
              revision. */}
          {product.selling_points && product.selling_points.length > 0 ? (
            <ul
              data-im-selling-points
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              {product.selling_points.slice(0, 3).map((reason, idx) => (
                <li
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    fontFamily: SANS,
                    fontSize: 13,
                    fontWeight: 700,
                    color: CREAM_SOFT,
                    lineHeight: 1.4,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      color: BRASS,
                      fontSize: 14,
                      lineHeight: 1.4,
                      flexShrink: 0,
                    }}
                  >
                    ✓
                  </span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          ) : null}

          {/* Price block — full-width column. Owner direction 2026-12-13
              PM: price larger (48px amount). Qty stepper moved to its
              own row below, pinned bottom-right of the header card. */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span
              style={{
                fontFamily: SANS,
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: BRASS,
                marginBottom: 2,
              }}
            >
              Price
            </span>
            {/* Single-row price: small currency marker + large amount
                per owner direction 2026-12-12 PM ("1 row line — with
                currency smaller · IDR 35,000"). Currency and amount
                are kept as separate spans so each can be styled
                independently; a flex row aligns them on the amount
                baseline so the smaller currency marker sits nicely
                against the digits. */}
            {priceDisplay.kind === 'formatted' ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'baseline',
                  gap: 6,
                  fontFamily: SANS,
                  color: BRASS,
                  lineHeight: 1,
                }}
              >
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                  }}
                >
                  {priceParts.currencyText}
                </span>
                <span
                  style={{
                    fontSize: 48,
                    fontWeight: 700,
                    letterSpacing: '-0.01em',
                  }}
                >
                  {priceParts.amountText}
                </span>
              </span>
            ) : (
              /* Owner directive 2026-12-14: never render a monetary
                 amount (incl. a formatted zero) when the price basis
                 is `prototype_mock` / `indicative_reference` or the
                 listing is an explicit research sample. The chosen
                 label comes from `formatProductPrice`; this surface
                 only picks the visual treatment. */
              <span
                data-im-price-state={priceDisplay.kind}
                style={{
                  display: 'inline-block',
                  fontFamily: SANS,
                  color: BRASS,
                  fontSize: 22,
                  fontWeight: 700,
                  letterSpacing: '0.01em',
                  lineHeight: 1.2,
                }}
              >
                {priceDisplay.text}
              </span>
            )}
            {/* Owner direction 2026-12-13: suppress the `price_note`
                 on the product page (it remains in data for the
                 directory card + cart surfaces) and render a short
                 delivery caveat beneath the price instead. */}
            <span
              style={{
                marginTop: 6,
                fontFamily: SANS,
                fontSize: 11,
                lineHeight: 1.4,
                color: CREAM_SOFT,
                letterSpacing: '0.02em',
              }}
            >
              Delivery calculated on final cart
            </span>
          </div>

          {/* Availability + ghost quantity stepper on a single row —
              stock label on the left, stepper on the right. Owner
              direction 2026-12-13 H: "under Delivery calculated on
              final cart, same row as +/- quantity should be the
              in-stock 536." Replaces the previous standalone
              availability block further down the header card. When
              variants are present the per-variant stepper below
              handles quantity; the whole-product stepper here is
              suppressed to avoid ambiguous input. */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              rowGap: 8,
            }}
          >
            {/* In stock · N units */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: CREAM_SOFT,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  position: 'relative',
                  display: 'inline-flex',
                  width: 10,
                  height: 10,
                  flexShrink: 0,
                }}
              >
                {stockPulses ? (
                  <span
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: 999,
                      background: STOCK_GREEN_SOFT,
                      animation:
                        'im-stock-ping 1.6s cubic-bezier(0,0,0.2,1) infinite',
                    }}
                  />
                ) : null}
                <span
                  style={{
                    position: 'relative',
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: stockDotColor,
                    boxShadow: stockPulses
                      ? `0 0 0 2px ${STOCK_GREEN}55`
                      : `0 0 0 3px ${stockDotColor}22`,
                  }}
                />
              </span>
              <span>
                {stockLabel}
                {hasDeclaredCount && typeof product.stock.count === 'number'
                  ? (() => {
                      // Live-decrement the displayed in-stock figure as
                      // the user raises the stepper quantity (owner
                      // direction 2026-12-13 I). Only applies when the
                      // whole-product stepper is in play — variant
                      // products track per-row quantities separately.
                      // Baseline is 1 (the stepper's initial value), so
                      // the first increment to 2 drops the figure by 1.
                      const draft = variantGroup ? 0 : Math.max(0, quantity - 1);
                      const remaining = Math.max(0, product.stock.count - draft);
                      return ` · ${remaining} units`;
                    })()
                  : ''}
                {leadTimeEntry ? ` · ${leadTimeEntry.value}` : ''}
              </span>
            </div>

            {/* "In stock" semantics microcopy (owner-sealed 2026-12-14,
                tightened 2026-12-14 per owner feedback): must NEVER
                suggest the quantity is confirmed unless basis is
                independently_verified. */}
            {product.stock_status === 'in_stock' &&
            product.stock.basis !== 'independently_verified' ? (
              <p
                style={{
                  flexBasis: '100%',
                  margin: 0,
                  fontSize: 10.5,
                  lineHeight: 1.5,
                  color: CREAM_SOFT,
                  opacity: 0.75,
                  fontFamily: SANS,
                }}
              >
                &quot;In stock&quot; means IndoniseaMade is accepting
                orders now — it does <strong>not</strong> mean the
                quantity has been independently verified. Final
                quantity confirmation comes from the supplier after you
                place your order.
              </p>
            ) : null}

            {/* Ghost quantity stepper — only when no variants. */}
            {variantGroup ? null : (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 2,
                  padding: 2,
                  borderRadius: 999,
                  border: `1px solid ${BRASS_HAIRLINE}`,
                  background: 'rgba(20,24,33,0.05)',
                }}
              >
                <GhostQtyButton
                  label="Decrease quantity"
                  onClick={decrementQty}
                >
                  −
                </GhostQtyButton>
                <span
                  aria-live="polite"
                  style={{
                    minWidth: 28,
                    textAlign: 'center',
                    fontFamily: SANS,
                    fontSize: 16,
                    fontWeight: 600,
                    color: CREAM,
                  }}
                >
                  {quantity}
                </span>
                <GhostQtyButton
                  label="Increase quantity"
                  onClick={incrementQty}
                >
                  +
                </GhostQtyButton>
              </div>
            )}
          </div>

          {/* Supplier provenance — Row 1 always carries Ref + Seller #N
              + (when confirmed) city/region. Row 2 is ONLY rendered
              when the supplier identity is unconfirmed, in warm alert
              red, meaning: our admin team has not verified this seller
              yet AND/OR the seller has no buyer reviews yet (owner
              direction 2026-12-12 PM). */}
          <div
            style={{
              borderTop: `1px solid ${BRASS_RULE}`,
              paddingTop: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              fontFamily: SANS,
              fontSize: 11.5,
              letterSpacing: '0.02em',
            }}
          >
            <div style={{ color: CREAM_SOFT, fontWeight: 500 }}>
              Ref&nbsp;{product.sku} · Seller&nbsp;#{product.seller_number}
              {product.supplier.city !== '—' &&
              product.supplier.region !== '—' ? (
                <> · {product.supplier.city}, {product.supplier.region}</>
              ) : null}
            </div>
            {product.supplier.verified ? (
              <div
                style={{
                  color: '#2FBF71',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
                title="Admin-verified supplier."
              >
                <span
                  aria-hidden="true"
                  style={{
                    display: 'inline-grid',
                    placeItems: 'center',
                    width: 14,
                    height: 14,
                    borderRadius: 999,
                    background: '#2FBF71',
                    color: '#0B1220',
                    fontSize: 10,
                    fontWeight: 900,
                    lineHeight: 1,
                  }}
                >
                  ✓
                </span>
                Verified supplier
              </div>
            ) : (
              <div
                style={{
                  color: ALERT_RED,
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                }}
                title="Admin has not verified this seller yet, or the seller has no buyer reviews yet."
              >
                Supplier unconfirmed
              </div>
            )}
          </div>

        </header>

        {/* 4. ACCORDION PANELS — mockup §6 (redesign 2026-12-13 M).
             Four rows: Product Information · Questions & Answers ·
             Specifications · Similar Products. Each row has a gold
             left border, an icon, title, and a chevron. The first and
             third rows expand inline; the Q&A row opens the FAQ side-
             panel modal; the Similar row scrolls down to the carousel
             that is rendered by the server component just below this
             client component. */}
        <section
          aria-label="Product information panels"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          {/* 4.1 — Product Information (expands inline) */}
          <AccordionRow
            icon={FileText}
            title="Product Information"
            open={accordionOpen.info}
            onToggle={() => toggleAccordion('info')}
          >
            <p
              style={{
                margin: 0,
                fontFamily: SANS,
                fontSize: 14,
                lineHeight: 1.6,
                color: CREAM,
              }}
            >
              {product.long_description}
            </p>
          </AccordionRow>

          {/* 4.2 — Questions & Answers (opens side-panel modal) */}
          <AccordionRow
            icon={HelpCircle}
            title="Questions & Answers"
            badge={faqs.length > 0 ? `${faqs.length}` : undefined}
            onToggle={() => setFaqPanelOpen(true)}
            chevron="open"
          />

          {/* 4.3 — Specifications (expands inline) */}
          <AccordionRow
            icon={ListChecks}
            title="Specifications"
            open={accordionOpen.specs}
            onToggle={() => toggleAccordion('specs')}
          >
            <div
              ref={specsRef}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr',
                rowGap: 0,
              }}
            >
              {specEntries.map((entry, i) => {
                const isLast = i === specEntries.length - 1;
                const RowIcon = iconForSpecLabel(entry.label);
                return (
                  <div
                    key={`${entry.label}-${i}`}
                    style={{
                      display: 'flex',
                      gap: 10,
                      alignItems: 'flex-start',
                      paddingTop: i === 0 ? 0 : 10,
                      paddingBottom: isLast ? 0 : 10,
                      borderBottom: isLast
                        ? 'none'
                        : `1px solid ${BRASS_RULE}`,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 24,
                        height: 24,
                        flexShrink: 0,
                        borderRadius: 999,
                        border: `1px solid ${BRASS_HAIRLINE}`,
                        background: 'rgba(244,200,66,0.08)',
                        color: BRASS,
                        display: 'grid',
                        placeItems: 'center',
                        marginTop: 1,
                      }}
                    >
                      <RowIcon size={12} strokeWidth={2} />
                    </span>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        minWidth: 0,
                        flex: 1,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: SANS,
                          fontSize: 9.5,
                          fontWeight: 700,
                          color: BRASS,
                          textTransform: 'uppercase',
                          letterSpacing: '0.14em',
                        }}
                      >
                        {entry.label}
                      </span>
                      <span
                        style={{
                          fontFamily: SANS,
                          fontSize: 13.5,
                          fontWeight: 500,
                          color: CREAM,
                          lineHeight: 1.35,
                        }}
                      >
                        {/* Honesty transform — missing / unconfirmed
                            values render as `----`. Never surfaces
                            internal "Supplier confirmation required"
                            phrases to customers. */}
                        {toCustomerSpecValue(entry.value)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </AccordionRow>

          {/* 4.4 — Similar Products (scrolls to carousel below) */}
          <AccordionRow
            icon={BoxesIcon}
            title="Similar Products"
            onToggle={() => {
              // Scroll to the carousel rendered by the server page
              // just below this client component. The carousel's
              // outer <section> carries the same aria-label so we
              // can find it without a prop.
              if (typeof document === 'undefined') return;
              const target = document.querySelector(
                '[data-im-similar-products]',
              );
              if (target && 'scrollIntoView' in target) {
                (target as HTMLElement).scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }
            }}
            chevron="open"
          />
        </section>

        {/* 5b. VARIANT PICKER — rendered only when the listing has a
             variant group. Each row has its own ghost qty stepper; a
             running "N selected" line sits below the list. A dedicated
             "Size chart" button opens the template-driven chart when
             the group's template is a sized one. Direct owner command
             2026-12-12 — "activate the variant section so buyer can
             add quantity for each if need and then add to cart". */}
        {variantGroup ? (
          <section
            data-im-variant-picker
            data-template-key={variantGroup.template_key ?? ''}
            style={{
              ...cardSurface,
              padding: 16,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: 10,
                borderBottom: `1px solid ${BRASS_RULE}`,
                paddingBottom: 6,
                marginBottom: 12,
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontFamily: SANS,
                  fontSize: 13,
                  fontWeight: 700,
                  color: BRASS,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Layers size={14} strokeWidth={2} aria-hidden="true" />
                <span>{variantGroup.label}</span>
              </h2>
              {showSizeChart ? (
                <button
                  type="button"
                  onClick={() => setSizeChartOpen((v) => !v)}
                  aria-expanded={sizeChartOpen}
                  style={{
                    background: 'transparent',
                    border: `1px solid ${BRASS_HAIRLINE}`,
                    borderRadius: 999,
                    padding: '4px 10px',
                    color: BRASS,
                    fontFamily: SANS,
                    fontSize: 10.5,
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                  }}
                >
                  {sizeChartOpen ? 'Hide size chart' : 'Size chart'}
                </button>
              ) : null}
            </div>

            {/* HQ-reviewer notice: an axis label from the source record
                could not be resolved against the controlled Indonesian→
                English map. Owner directive 2026-12-14 P2C.4 — retain
                unknown labels unchanged and flag for review. Only
                rendered when a matrix-sourced product has at least one
                unresolved axis; publication gate already keeps these
                products out of public discovery. */}
            {variantMatrix && unresolvedAxisKeys.length > 0 ? (
              <div
                data-im-variant-unresolved-axes
                style={{
                  marginBottom: 12,
                  padding: '8px 10px',
                  background: 'rgba(232,92,86,0.08)',
                  border: `1px solid rgba(232,92,86,0.45)`,
                  borderRadius: 10,
                  display: 'flex',
                  gap: 8,
                  alignItems: 'flex-start',
                }}
              >
                <Info
                  size={14}
                  strokeWidth={2}
                  aria-hidden="true"
                  style={{ color: ALERT_RED, flexShrink: 0, marginTop: 2 }}
                />
                <p
                  style={{
                    margin: 0,
                    fontFamily: SANS,
                    fontSize: 11.5,
                    lineHeight: 1.5,
                    color: CREAM,
                  }}
                >
                  HQ review needed — the following axis label(s) have no
                  curated English translation and are shown in the
                  original source wording:{' '}
                  <strong>{unresolvedAxisKeys.join(', ')}</strong>.
                </p>
              </div>
            ) : null}

            {showSizeChart && sizeChartOpen ? (
              <div
                data-im-variant-size-chart
                style={{
                  marginBottom: 12,
                  padding: 10,
                  background: 'rgba(20,24,33,0.05)',
                  border: `1px solid ${BRASS_RULE}`,
                  borderRadius: 10,
                }}
              >
                <div
                  style={{
                    fontFamily: SANS,
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: BRASS,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    marginBottom: 6,
                  }}
                >
                  {sizeTemplate?.label ?? 'Size chart'}
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 6,
                  }}
                >
                  {variantGroup.rows.map((r) => (
                    <span
                      key={`chart-${r.id}`}
                      style={{
                        fontFamily: SANS,
                        fontSize: 12,
                        color: CREAM,
                        padding: '3px 8px',
                        borderRadius: 999,
                        background: 'rgba(244,200,66,0.08)',
                        border: `1px solid ${BRASS_HAIRLINE}`,
                      }}
                    >
                      {r.name}
                    </span>
                  ))}
                </div>
                <p
                  style={{
                    margin: '8px 0 0',
                    fontFamily: SANS,
                    fontSize: 10.5,
                    lineHeight: 1.5,
                    color: CREAM_SOFT,
                    fontStyle: 'italic',
                  }}
                >
                  Size values are seller-declared. If you need measurement
                  confirmation ask the supplier before placing a sourcing
                  enquiry.
                </p>
              </div>
            ) : null}

            <ul
              style={{
                margin: 0,
                padding: 0,
                listStyle: 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {variantGroup.rows.map((r) => {
                const rowQty = variantQty[r.id] ?? 0;
                const declared = r.stock_count;
                const soldOut =
                  typeof declared === 'number' && declared === 0;
                const overshoot =
                  typeof declared === 'number' &&
                  declared > 0 &&
                  rowQty > declared;
                const rowPriceMinor = variantPriceMinor(r.id);
                // Owner directive 2026-12-14: variant rows share the
                // parent product's price basis. Never render currency
                // for a parent whose basis is prototype_mock /
                // indicative_reference / research-sample.
                const rowPriceDisplay = formatProductPrice({
                  product,
                  priceMinor: rowPriceMinor,
                  currency: priceEntry.currency,
                  locale,
                });
                const rowPriceLabel = rowPriceDisplay.text;
                return (
                  <li
                    key={r.id}
                    data-im-variant-row={r.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '6px 10px',
                      borderRadius: 10,
                      background: 'rgba(20,24,33,0.04)',
                      border: `1px solid ${
                        rowQty > 0 ? BRASS : BRASS_HAIRLINE
                      }`,
                      opacity: soldOut ? 0.55 : 1,
                    }}
                  >
                    {/* Left: small variant thumbnail. Reuses the parent
                         product image under the truthful-reuse clause of
                         the four-state listing-honesty framework. Click
                         opens the variant lightbox (owner direction
                         2026-12-13). */}
                    {r.image_url ? (
                      <button
                        type="button"
                        onClick={() => setVariantLightboxId(r.id)}
                        aria-label={`Enlarge ${r.name} image`}
                        style={{
                          width: 34,
                          height: 34,
                          padding: 0,
                          border: `1px solid ${BRASS_HAIRLINE}`,
                          borderRadius: 6,
                          background: 'transparent',
                          cursor: 'zoom-in',
                          flexShrink: 0,
                          display: 'block',
                          overflow: 'hidden',
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={r.image_url}
                          alt=""
                          aria-hidden="true"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                            display: 'block',
                          }}
                        />
                      </button>
                    ) : null}

                    {/* Middle: variant header name on top, price under
                         (owner direction 2026-12-13 "variant cards must
                         show product header name with price under"). */}
                    <div
                      style={{
                        flex: '1 1 auto',
                        minWidth: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                      }}
                      title={
                        overshoot
                          ? 'Requested qty above current stock — seller will confirm.'
                          : undefined
                      }
                    >
                      <span
                        style={{
                          fontFamily: SANS,
                          fontSize: 13,
                          fontWeight: 700,
                          color: CREAM,
                          letterSpacing: '0.02em',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {r.name}
                      </span>
                      <span
                        style={{
                          fontFamily: SANS,
                          fontSize: 11,
                          color: CREAM_SOFT,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {rowPriceLabel}
                        {soldOut ? ' · Sold out' : ''}
                      </span>
                    </div>

                    {/* Right: small round yellow +/- stepper. Owner
                         request 2026-12-12 "reduce the quantity + - on
                         each card and change to yellow colour button
                         style round small for +-". */}
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        flexShrink: 0,
                      }}
                    >
                      <YellowQtyButton
                        label={`Decrease ${r.name} quantity`}
                        onClick={() => setRowQty(r.id, rowQty - 1)}
                      >
                        −
                      </YellowQtyButton>
                      <span
                        aria-live="polite"
                        style={{
                          minWidth: 20,
                          textAlign: 'center',
                          fontFamily: SANS,
                          fontSize: 13,
                          fontWeight: 700,
                          color: rowQty > 0 ? CREAM : GRAY_GLYPH,
                        }}
                      >
                        {rowQty}
                      </span>
                      <YellowQtyButton
                        label={`Increase ${r.name} quantity`}
                        onClick={() => setRowQty(r.id, rowQty + 1)}
                      >
                        +
                      </YellowQtyButton>
                    </div>
                  </li>
                );
              })}
            </ul>

            <p
              style={{
                margin: '10px 0 0',
                fontFamily: SANS,
                fontSize: 11,
                color: CREAM_SOFT,
                letterSpacing: '0.02em',
              }}
            >
              Total Price:{' '}
              <span
                style={{
                  color: BRASS,
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                }}
                data-im-price-state={priceDisplay.kind}
              >
                {/* Owner directive 2026-12-14: do not render a
                    total as currency when the parent product's price
                    basis is unknown. When basis is known but nothing
                    is selected (total === 0), show a selection prompt
                    rather than a formatted zero — a zero total is a
                    "no selection" state, not a confirmed price. */}
                {priceDisplay.kind === 'formatted'
                  ? totalSelectedPriceMinor > 0
                    ? formatPrice({
                        priceMinor: totalSelectedPriceMinor,
                        currency: priceEntry.currency,
                        locale,
                      })
                    : 'Select a variant'
                  : priceDisplay.text}
              </span>
            </p>
          </section>
        ) : null}

        {/* 5. PURCHASE CONTROLS — mockup §5 (redesign 2026-12-13 M).
             Qty stepper + primary "Add to Cart" live on the same row.
             Below: full-width outline "Enquire About This Product".
             The stepper is hidden when variants are present (variant
             rows carry their own steppers). */}
        <section
          aria-label="Purchase controls"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          {/* Owner directive 2026-12-15 — the research-sample
               "Supplier terms not yet confirmed" notice was removed in
               favour of the standard Add-to-Cart + Ask Seller pair for
               every product. Products still flagged
               `is_research_sample: true` therefore now display the
               primary Add-to-Cart button; HQ should flip that flag to
               `false` once supplier terms are confirmed so the stock /
               price semantics shown on the page match reality. */}
          <>
          <div
            style={{
              display: 'flex',
              alignItems: 'stretch',
              gap: 10,
            }}
          >
            {variantGroup ? null : (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '0 6px',
                  borderRadius: 12,
                  border: `1px solid ${BRASS_HAIRLINE}`,
                  background: 'rgba(20,24,33,0.05)',
                  flexShrink: 0,
                }}
              >
                <GhostQtyButton
                  label="Decrease quantity"
                  onClick={decrementQty}
                >
                  −
                </GhostQtyButton>
                <span
                  aria-live="polite"
                  style={{
                    minWidth: 24,
                    textAlign: 'center',
                    fontFamily: SANS,
                    fontSize: 16,
                    fontWeight: 600,
                    color: CREAM,
                  }}
                >
                  {quantity}
                </span>
                <GhostQtyButton
                  label="Increase quantity"
                  onClick={incrementQty}
                >
                  +
                </GhostQtyButton>
              </div>
            )}

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={
                product.stock_status === 'sold_out' ||
                priceDisplay.kind === 'unavailable'
              }
              data-im-price-on-request={
                priceDisplay.kind === 'unavailable' &&
                !product.is_research_sample
                  ? 'true'
                  : undefined
              }
              style={{
                flex: '1 1 auto',
                minHeight: 50,
                padding: '12px 18px',
                borderRadius: 12,
                background:
                  cartState === 'added'
                    ? 'rgba(31,107,55,0.95)'
                    : product.stock_status === 'sold_out' ||
                        priceDisplay.kind === 'unavailable'
                      ? 'transparent'
                      : BRASS,
                color:
                  cartState === 'added'
                    ? MODAL_CREAM
                    : product.stock_status === 'sold_out' ||
                        priceDisplay.kind === 'unavailable'
                      ? CREAM_SOFT
                      : CHARCOAL,
                border:
                  cartState === 'added'
                    ? '1px solid rgba(31,107,55,0.95)'
                    : product.stock_status === 'sold_out' ||
                        priceDisplay.kind === 'unavailable'
                      ? `1px solid ${BRASS_HAIRLINE}`
                      : `1px solid ${BRASS}`,
                fontFamily: SANS,
                fontWeight: 800,
                fontSize: 12.5,
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                cursor:
                  product.stock_status === 'sold_out' ||
                  priceDisplay.kind === 'unavailable'
                    ? 'not-allowed'
                    : 'pointer',
                transition: 'background 180ms ease, color 180ms ease',
                boxShadow: LONG_SHADOW,
              }}
              onMouseEnter={(e) => {
                if (
                  product.stock_status === 'sold_out' ||
                  priceDisplay.kind === 'unavailable' ||
                  cartState === 'added'
                )
                  return;
                e.currentTarget.style.background = CHARCOAL;
                e.currentTarget.style.color = BRASS;
              }}
              onMouseLeave={(e) => {
                if (
                  product.stock_status === 'sold_out' ||
                  priceDisplay.kind === 'unavailable' ||
                  cartState === 'added'
                )
                  return;
                e.currentTarget.style.background = BRASS;
                e.currentTarget.style.color = CHARCOAL;
              }}
            >
              {cartState === 'added'
                ? '✓ Added to Cart'
                : priceDisplay.kind === 'unavailable' &&
                    !product.is_research_sample
                  ? 'Price on request'
                  : 'Add to Cart'}
            </button>
          </div>

          {/* Full-width outline "Ask Seller a Question" (owner directive
              2026-12-15 — opens the guest-first chat modal, replacing
              the earlier /request-quotation link). The modal collects
              contact details once per guest session and threads the
              conversation to HQ. */}
          <button
            type="button"
            onClick={() => setAskSellerOpen(true)}
            data-im-ask-seller-trigger
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              minHeight: 46,
              padding: '12px 16px',
              borderRadius: 12,
              background: 'transparent',
              color: BRASS,
              border: `1px solid ${BRASS}`,
              fontFamily: SANS,
              fontWeight: 700,
              fontSize: 12,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            Ask Seller a Question
          </button>

          {stockWarning ? (
            <div
              role="status"
              data-im-stock-warning
              style={{
                marginTop: 2,
                padding: '10px 12px',
                borderRadius: 10,
                background: 'rgba(244,200,66,0.08)',
                border: `1px solid ${BRASS_HAIRLINE}`,
                fontFamily: SANS,
                fontSize: 12,
                lineHeight: 1.45,
                color: CREAM,
              }}
            >
              {stockWarning}
            </div>
          ) : null}
          </>
        </section>

        {/* 9. SHOP WITH CONFIDENCE banner removed on owner directive
             2026-12-15 — the "Buyer-protected enquiries / Admin-reviewed
             sellers / No payment is taken" container was deleted in
             favour of the quieter legal footer below. */}

        {/* 10. Enquiry-only disclosure — kept as a quiet italic footer
             for legal clarity, mirroring the pre-redesign copy. */}
        <p
          style={{
            fontFamily: SANS,
            fontSize: 11,
            lineHeight: 1.6,
            color: CREAM_SOFT,
            margin: 0,
            textAlign: 'center',
            fontStyle: 'italic',
          }}
        >
          Adding to cart saves the item locally so you can submit every
          selection together. No payment is captured and no order is
          placed until the supplier confirms.
        </p>
      </div>

      {/* 11. FLOATING CHAT BUBBLE — fixed bottom-right. No real chat
          system exists; routes to the request-quotation form so the
          affordance is honest. Positioned above FloatingCartPill via
          z-index + offset. Hidden on research-sample listings so no
          enquiry affordance is offered. */}
      {product.is_research_sample ? null : (
      <Link
        href={`/request-quotation?product=${encodeURIComponent(product.id)}`}
        aria-label="Start an enquiry about this product"
        style={{
          position: 'fixed',
          bottom: 24,
          right: 20,
          zIndex: 90,
          width: 54,
          height: 54,
          borderRadius: 999,
          background: BRASS,
          color: CHARCOAL,
          display: 'grid',
          placeItems: 'center',
          boxShadow: '0 12px 24px -8px rgba(0,0,0,0.6)',
          border: `1px solid ${BRASS}`,
          textDecoration: 'none',
        }}
      >
        <MessageCircle size={24} strokeWidth={2.2} aria-hidden="true" />
      </Link>
      )}

      <FloatingCartPill locale={locale} />

      {/* ASK SELLER A QUESTION — guest-first chat modal. Collects contact
          details once per guest session. Dual routing is resolved
          server-side by /api/im-chat/questions:
            - Local Direct Trade (Indonesian buyer + HQ-verified
              Indonesian seller + IM_LOCAL_WHATSAPP_ENABLED): persists
              an HQ record (status WHATSAPP_INITIATED), then opens a
              wa.me/... deep link with a pre-filled message.
            - International Managed Trade (default fallthrough): threads
              the conversation to HQ under /hq/enquiries.
          No account creation required. */}
      <AskSellerDialog
        open={askSellerOpen}
        onClose={() => setAskSellerOpen(false)}
        product={{
          id: product.id,
          name: product.name,
          image_url: product.image_urls[0] ?? null,
          page_path: `/find-products/${encodeURIComponent(product.id)}`,
          supplier_display_name: product.supplier.display_name,
        }}
      />

      {/* LIGHTBOX — fullscreen enlarged view of the active media entry
          (image or product video), with the product name + price
          underneath. Opens on main hero click. Close via: × button,
          click outside the media, Escape. When the active entry is a
          video, playback controls are enabled and the clip plays
          muted (no audio track exists on the source). */}
      {lightboxOpen && (activeImage || activeVideo) ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            activeVideo
              ? `${product.name} — product video`
              : `${product.name} — enlarged image`
          }
          onClick={() => setLightboxOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.9)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 18,
            padding: 20,
            cursor: 'zoom-out',
          }}
        >
          <button
            type="button"
            aria-label="Close enlarged view"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxOpen(false);
            }}
            style={{
              position: 'absolute',
              top: 16,
              right: 16,
              width: 40,
              height: 40,
              borderRadius: 999,
              // Owner direction 2026-12-13: "close button should be dark
              // red colour". Filled dark-red chip with cream glyph reads
              // as "dismiss" at a glance across both the image + video
              // lightbox variants.
              background: DARK_RED,
              border: `1px solid ${DARK_RED}`,
              color: MODAL_CREAM,
              fontSize: 22,
              lineHeight: 1,
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            ×
          </button>

          {activeVideo ? (
            <video
              key={activeVideo.url}
              src={activeVideo.url}
              poster={activeVideo.posterUrl}
              aria-label={activeVideo.caption}
              onClick={(e) => e.stopPropagation()}
              controls
              autoPlay
              muted
              playsInline
              preload="metadata"
              style={{
                maxWidth: '92vw',
                maxHeight: '72vh',
                display: 'block',
                cursor: 'default',
                borderRadius: 10,
                boxShadow: LONG_SHADOW,
                background: '#FFFFFF',
              }}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activeImage ?? ''}
              alt={product.name}
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: '92vw',
                maxHeight: '72vh',
                objectFit: 'contain',
                display: 'block',
                cursor: 'default',
                borderRadius: 10,
                boxShadow: LONG_SHADOW,
              }}
            />
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              textAlign: 'center',
              maxWidth: 560,
              cursor: 'default',
            }}
          >
            <h2
              style={{
                margin: 0,
                fontFamily: SANS,
                fontSize: 20,
                fontWeight: 700,
                color: MODAL_CREAM,
                lineHeight: 1.25,
              }}
            >
              {product.name}
            </h2>
            <p
              style={{
                margin: '8px 0 0',
                fontFamily: SANS,
                fontSize: 22,
                fontWeight: 700,
                color: BRASS,
                letterSpacing: '-0.01em',
              }}
              data-im-price-state={priceDisplay.kind}
            >
              {/* Owner directive 2026-12-14: never emit a formatted
                  monetary value for unknown-basis prices, even inside
                  the image lightbox overlay. */}
              {priceDisplay.text}
            </p>
          </div>
        </div>
      ) : null}

      {/* VARIANT LIGHTBOX — enlarged variant image with product + variant
          name, price, qty stepper, Add to cart, Close. Owner direction
          2026-12-13: "when click on variant image it will enlarge with
          that image and product name under and price with option add
          quantity and add to cart or close". */}
      {(() => {
        if (variantLightboxId === null || !variantGroup) return null;
        const row = variantGroup.rows.find((r) => r.id === variantLightboxId);
        if (!row || !row.image_url) return null;
        const rowQty = variantQty[row.id] ?? 0;
        const stepQty = Math.max(1, rowQty);
        const rowPriceMinor = variantPriceMinor(row.id);
        // Owner directive 2026-12-14: lightbox price gate mirrors the
        // page-level and row-level gates. If the parent product is
        // prototype_mock / indicative_reference / research-sample,
        // never surface a formatted monetary value in the overlay.
        const rowPriceDisplayLightbox = formatProductPrice({
          product,
          priceMinor: rowPriceMinor,
          currency: priceEntry.currency,
          locale,
        });
        const rowPriceLabel = rowPriceDisplayLightbox.text;
        const close = () => setVariantLightboxId(null);
        const addOneVariant = () => {
          // Same double-click guard as the main handler — mashing
          // the lightbox CTA must not duplicate a cart line.
          if (addingRef.current) return;
          const qtyToAdd = stepQty;
          addToCart({
            kind: 'product',
            id: product.id,
            supplier_id: product.supplier.id,
            supplier_slug: product.supplier.slug,
            supplier_display_name: product.supplier.display_name,
            name: product.name,
            price_minor: rowPriceMinor,
            currency: priceEntry.currency,
            image_url: row.image_url ?? images[0] ?? null,
            quantity: qtyToAdd,
            variants: [`${variantGroup.label}: ${row.name}`],
            description: product.short_description,
            // Freight Data Foundation Gate 1 (2026-12-15) — provenance trio.
            weight_grams: product.weight_grams ?? null,
            weight_basis: product.weight_basis ?? null,
            weight_scope: product.weight_scope ?? null,
            dim_basis: product.dim_basis ?? null,
            dim_scope: product.dim_scope ?? null,
          });
          setVariantQty((prev) => {
            const copy = { ...prev };
            delete copy[row.id];
            return copy;
          });
          addingRef.current = true;
          setCartState('added');
          // Close the variant lightbox (z-110) BEFORE opening the
          // side-drawer (z-71) — otherwise the lightbox would occlude
          // the drawer and the buyer would see the dim overlay but
          // not the cart contents. Order matters.
          close();
          openCart();
          window.setTimeout(() => {
            setCartState('idle');
            addingRef.current = false;
          }, 1600);
        };
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${product.name} — ${row.name}`}
            onClick={close}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 110,
              background: 'rgba(0,0,0,0.9)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                ...cardSurface,
                padding: 20,
                maxWidth: 480,
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                position: 'relative',
              }}
            >
              <button
                type="button"
                aria-label="Close"
                onClick={close}
                style={{
                  position: 'absolute',
                  top: 10,
                  right: 10,
                  width: 34,
                  height: 34,
                  borderRadius: 999,
                  // Match the hero-lightbox close colour (owner 2026-12-13).
                  background: DARK_RED,
                  border: `1px solid ${DARK_RED}`,
                  color: CREAM,
                  fontSize: 18,
                  lineHeight: 1,
                  cursor: 'pointer',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                ×
              </button>

              {/* Enlarged variant image */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={row.image_url}
                alt={`${product.name} — ${row.name}`}
                style={{
                  width: '100%',
                  aspectRatio: '1 / 1',
                  objectFit: 'contain',
                  borderRadius: 10,
                  border: `1px solid ${BRASS_HAIRLINE}`,
                  display: 'block',
                }}
              />

              {/* Product name + variant name + price */}
              <div style={{ textAlign: 'center' }}>
                <h2
                  style={{
                    margin: 0,
                    fontFamily: SANS,
                    fontSize: 16,
                    fontWeight: 700,
                    color: CREAM,
                    lineHeight: 1.3,
                  }}
                >
                  {product.name}
                </h2>
                <p
                  style={{
                    margin: '4px 0 0',
                    fontFamily: SANS,
                    fontSize: 13,
                    color: CREAM_SOFT,
                    letterSpacing: '0.02em',
                  }}
                >
                  {row.name}
                </p>
                <p
                  style={{
                    margin: '8px 0 0',
                    fontFamily: SANS,
                    fontSize: 20,
                    fontWeight: 700,
                    color: BRASS,
                    letterSpacing: '-0.01em',
                  }}
                >
                  {rowPriceLabel}
                </p>
              </div>

              {/* Qty stepper */}
              <div
                style={{
                  display: 'inline-flex',
                  alignSelf: 'center',
                  alignItems: 'center',
                  gap: 10,
                  padding: '4px 8px',
                  borderRadius: 999,
                  border: `1px solid ${BRASS_HAIRLINE}`,
                  background: 'rgba(20,24,33,0.05)',
                }}
              >
                <YellowQtyButton
                  label={`Decrease ${row.name} quantity`}
                  onClick={() => setRowQty(row.id, stepQty - 1)}
                >
                  −
                </YellowQtyButton>
                <span
                  aria-live="polite"
                  style={{
                    minWidth: 28,
                    textAlign: 'center',
                    fontFamily: SANS,
                    fontSize: 16,
                    fontWeight: 700,
                    color: CREAM,
                  }}
                >
                  {stepQty}
                </span>
                <YellowQtyButton
                  label={`Increase ${row.name} quantity`}
                  onClick={() => setRowQty(row.id, stepQty + 1)}
                >
                  +
                </YellowQtyButton>
              </div>

              {/* Add to cart + Close buttons */}
              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  marginTop: 4,
                }}
              >
                <button
                  type="button"
                  onClick={addOneVariant}
                  style={{
                    flex: '1 1 auto',
                    minHeight: 44,
                    padding: '12px 14px',
                    borderRadius: 999,
                    background: BRASS,
                    color: CHARCOAL,
                    border: `1px solid ${BRASS}`,
                    fontFamily: SANS,
                    fontWeight: 900,
                    fontSize: 12,
                    letterSpacing: '0.2em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                  }}
                >
                  Add to cart
                </button>
                <button
                  type="button"
                  onClick={close}
                  style={{
                    flex: '0 0 auto',
                    minHeight: 44,
                    padding: '12px 16px',
                    borderRadius: 999,
                    background: 'transparent',
                    color: CREAM_SOFT,
                    border: `1px solid ${BRASS_HAIRLINE}`,
                    fontFamily: SANS,
                    fontWeight: 700,
                    fontSize: 12,
                    letterSpacing: '0.2em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* CATALOGUE PAYWALL MODAL — explains the one-off download fee and
          what the PDF contains (seller name, address, phone, email), then
          offers a "Continue to payment" button. Stripe integration is NOT
          yet wired: the button is disabled with an explanatory caption
          until the Stripe account + PDF storage decisions are signed off.
          No payment is captured and no PDF is released from this scaffold. */}
      {catalogueModalOpen && product.catalogue_pdf ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Download seller catalogue"
          onClick={() => setCatalogueModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              ...cardSurface,
              padding: 24,
              maxWidth: 440,
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              position: 'relative',
            }}
          >
            <button
              type="button"
              aria-label="Close"
              onClick={() => setCatalogueModalOpen(false)}
              style={{
                position: 'absolute',
                top: 10,
                right: 10,
                width: 32,
                height: 32,
                borderRadius: 999,
                // Unified close-button style across every modal on the
                // product page (owner direction 2026-12-13).
                background: DARK_RED,
                border: `1px solid ${DARK_RED}`,
                color: CREAM,
                fontSize: 18,
                lineHeight: 1,
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              ×
            </button>

            <h2
              style={{
                margin: 0,
                fontFamily: SANS,
                fontSize: 18,
                fontWeight: 700,
                color: CREAM,
                letterSpacing: '0.02em',
              }}
            >
              Download seller catalogue
            </h2>

            <p
              style={{
                margin: 0,
                fontFamily: SANS,
                fontSize: 13,
                lineHeight: 1.5,
                color: CREAM_SOFT,
              }}
            >
              For{' '}
              <strong style={{ color: BRASS }}>
                {formatPrice({
                  priceMinor: product.catalogue_pdf.download_price_minor,
                  currency: product.catalogue_pdf.download_price_currency,
                  locale,
                })}
              </strong>{' '}
              you can download this seller&apos;s full product catalogue,
              including direct contact details — name, business address,
              phone and email.
            </p>

            <ul
              style={{
                margin: 0,
                padding: 0,
                listStyle: 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                fontFamily: SANS,
                fontSize: 12,
                color: CREAM_SOFT,
                borderTop: `1px solid ${BRASS_RULE}`,
                borderBottom: `1px solid ${BRASS_RULE}`,
                paddingTop: 10,
                paddingBottom: 10,
              }}
            >
              <li>· Payment is processed securely through Stripe.</li>
              <li>· The PDF is sent to your email + offered for download immediately after payment.</li>
              <li>· Contact details inside the PDF are for buyer use only; redistribution is not permitted.</li>
            </ul>

            <button
              type="button"
              disabled
              style={{
                width: '100%',
                padding: '14px 18px',
                borderRadius: 999,
                background: 'transparent',
                border: `1px solid ${BRASS_HAIRLINE}`,
                color: CREAM_SOFT,
                fontFamily: SANS,
                fontWeight: 700,
                fontSize: 11.5,
                letterSpacing: '0.24em',
                textTransform: 'uppercase',
                cursor: 'not-allowed',
              }}
            >
              Continue to payment
            </button>

            <p
              style={{
                margin: 0,
                fontFamily: SANS,
                fontSize: 10.5,
                fontStyle: 'italic',
                lineHeight: 1.5,
                color: CREAM_SOFT,
                textAlign: 'center',
              }}
            >
              Stripe not yet connected — awaiting account setup and seller
              consent framework. No payment captured, no PDF released.
            </p>
          </div>
        </div>
      ) : null}

      {/* BUYERS GUIDE MODAL — long scrollable container with plain-English
          buyer orientation. Opens from the top-nav "Buyers Guide" link
          (owner direction 2026-12-12 PM). Same Escape + backdrop-click
          + body-scroll-lock pattern as the lightbox and catalogue modal.
          Content kept plain English per the buyer-facing-copy doctrine
          — no jargon ("indicative", "pending reconciliation", etc.). */}
      {buyersGuideOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Buyers Guide"
          onClick={() => setBuyersGuideOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              ...cardSurface,
              padding: 0,
              maxWidth: 560,
              width: '100%',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
            }}
          >
            <button
              type="button"
              aria-label="Close Buyers Guide"
              onClick={() => setBuyersGuideOpen(false)}
              style={{
                position: 'absolute',
                top: 10,
                right: 10,
                width: 32,
                height: 32,
                borderRadius: 999,
                // Unified close-button style across every modal on the
                // product page (owner direction 2026-12-13).
                background: DARK_RED,
                border: `1px solid ${DARK_RED}`,
                color: CREAM,
                fontSize: 18,
                lineHeight: 1,
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
                zIndex: 1,
              }}
            >
              ×
            </button>

            <header
              style={{
                padding: '22px 24px 14px',
                borderBottom: `1px solid ${BRASS_RULE}`,
              }}
            >
              <p
                style={{
                  margin: 0,
                  fontFamily: SANS,
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.24em',
                  textTransform: 'uppercase',
                  color: BRASS,
                }}
              >
                IndoniseaMade
              </p>
              <h2
                style={{
                  margin: '4px 0 0',
                  fontFamily: SANS,
                  fontSize: 22,
                  fontWeight: 700,
                  color: CREAM,
                  letterSpacing: '-0.005em',
                }}
              >
                The Buyers Guide
              </h2>
              <p
                style={{
                  margin: '6px 0 0',
                  fontFamily: SANS,
                  fontSize: 13,
                  fontWeight: 700,
                  lineHeight: 1.4,
                  color: BRASS,
                  letterSpacing: '0.01em',
                }}
              >
                Discover Indonesian products. Buy from multiple suppliers.
                Ship together.
              </p>
              <p
                style={{
                  margin: '4px 0 0',
                  fontFamily: SANS,
                  fontSize: 12.5,
                  fontStyle: 'italic',
                  lineHeight: 1.5,
                  color: CREAM_SOFT,
                }}
              >
                A smarter, simpler way to source products from Indonesia.
              </p>
            </header>

            <div
              style={{
                padding: '18px 24px 24px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
                fontFamily: SANS,
                fontSize: 13,
                lineHeight: 1.55,
                color: CREAM_SOFT,
              }}
            >
              {/* Opening orientation + the "central selling message"
                  callout (owner direction 2026-12-12 PM: make the
                  convenience/coordination message prominent). */}
              <p style={{ margin: 0 }}>
                IndoniseaMade makes buying from Indonesian manufacturers,
                makers and suppliers easier. Instead of dealing with
                multiple deliveries, separate shipping arrangements and
                the complications of coordinating different suppliers,
                you can bring your purchases together through one
                organised service.
              </p>
              <p style={{ margin: 0 }}>
                Whether you are sourcing products for your shop, business,
                wholesale operation, online storefront — including eBay,
                Amazon, Etsy or any other online marketplace — or for your
                personal requirements, our service is designed to make
                purchasing from Indonesia more convenient, organised and
                straightforward.
              </p>

              <aside
                style={{
                  margin: '4px 0 0',
                  padding: '12px 14px',
                  borderLeft: `3px solid ${BRASS}`,
                  background: 'rgba(192, 160, 90, 0.06)',
                  borderRadius: 4,
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontFamily: SANS,
                    fontSize: 13,
                    fontWeight: 700,
                    lineHeight: 1.5,
                    color: CREAM,
                  }}
                >
                  Buy from multiple Indonesian suppliers. We bring your
                  purchases together, check them, prepare one shipment
                  and organise your international freight. One
                  coordinated service from Indonesia to your door.
                </p>
              </aside>

              <BuyersGuideSection title="1. One platform. Multiple suppliers. One shipment.">
                <p style={{ margin: 0 }}>
                  You do not have to limit your purchasing to one
                  supplier.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  You can select products from different Indonesian
                  suppliers and bring those purchases together through
                  our main receiving warehouse.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  Each supplier sends their goods to the designated
                  receiving location. Once the goods arrive, our team
                  coordinates the receiving, checking, consolidation and
                  repackaging process before arranging onward freight to
                  your destination.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  Instead of organising separate international shipments
                  from every supplier, you have one coordinated
                  consignment.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  This gives you a simpler way to source a wider range of
                  Indonesian products while reducing the administration
                  and complexity of managing multiple deliveries.
                </p>
              </BuyersGuideSection>

              <BuyersGuideSection title="2. How our buying and consolidation service works">
                <BuyersGuideStep
                  n="Step 1"
                  title="Find your products"
                  body="Browse Indonesian suppliers and discover products that match your requirements. You can select products from one supplier or several different suppliers."
                />
                <BuyersGuideStep
                  n="Step 2"
                  title="Submit your order enquiry"
                  body={
                    <>
                      <p style={{ margin: 0 }}>
                        Add your selected products to your enquiry and
                        submit the information to our team. Include the
                        quantities, specifications and any special
                        requirements you have.
                      </p>
                      <p style={{ margin: '6px 0 0', fontStyle: 'italic' }}>
                        An enquiry is not a confirmed purchase or a
                        reservation of stock. Supplier availability,
                        specifications, quantities and purchasing
                        arrangements must be confirmed before an order
                        proceeds.
                      </p>
                    </>
                  }
                />
                <BuyersGuideStep
                  n="Step 3"
                  title="We coordinate your suppliers"
                  body="Once the purchases have been agreed, the suppliers receive instructions for delivering the goods to our designated main receiving warehouse. Our team coordinates the incoming deliveries so that the purchases can be brought together at one location."
                />
                <BuyersGuideStep
                  n="Step 4"
                  title="Receiving and inspection"
                  body={
                    <>
                      <p style={{ margin: 0 }}>
                        When goods arrive, our team records the incoming
                        packages and carries out the agreed basic
                        inspection. This includes:
                      </p>
                      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                        <li>Checking received quantities against the order information.</li>
                        <li>Checking product identity against the agreed descriptions.</li>
                        <li>Checking for visible damage.</li>
                        <li>Identifying incorrect or obviously missing items.</li>
                        <li>Recording relevant discrepancies and photographic evidence.</li>
                      </ul>
                      <p style={{ margin: '6px 0 0' }}>
                        If we identify an issue, we report it so that you
                        can decide how you want to proceed before the
                        shipment is finalised.
                      </p>
                      <p style={{ margin: '6px 0 0', fontStyle: 'italic' }}>
                        Our standard inspection is a receiving and
                        visual-checking service. It does not constitute
                        technical testing, certification or a guarantee
                        against hidden defects.
                      </p>
                    </>
                  }
                />
                <BuyersGuideStep
                  n="Step 5"
                  title="Consolidation and professional repackaging"
                  body="After the receiving process, your purchases are brought together into one consignment. Where appropriate, our team reorganises and repackages the goods to prepare them for onward transportation. The objective is to make the shipment more organised and reduce unnecessary separate packaging, while taking account of the protection and handling requirements of the products."
                />
                <BuyersGuideStep
                  n="Step 6"
                  title="One consolidated freight quotation"
                  body="Once the consignment has been assessed, we calculate the shipment requirements using the combined package dimensions, weight, destination and available freight services. You receive one freight quotation for the consolidated shipment rather than having to arrange separate international postage for every supplier order. You can review and approve the quotation before dispatch is arranged."
                />
                <BuyersGuideStep
                  n="Step 7"
                  title="Dispatch and delivery"
                  body="After your approval and completion of the applicable payment and shipping arrangements, your consolidated shipment is handed over to the selected freight carrier. Tracking and available shipping documentation are provided as applicable."
                />
              </BuyersGuideSection>

              <BuyersGuideSection title="3. One freight quotation instead of multiple postage arrangements">
                <p style={{ margin: 0 }}>
                  One of the biggest complications when buying from
                  several suppliers is managing separate deliveries and
                  international postage costs.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  Our consolidation service is designed to simplify this.
                  Rather than calculating international freight separately
                  for every supplier order, we assess your combined
                  consignment after the goods have arrived at the
                  receiving warehouse. This allows our team to consider:
                </p>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                  <li>Total shipment weight.</li>
                  <li>Combined package dimensions and volume.</li>
                  <li>Destination country and delivery location.</li>
                  <li>Available express and regular freight services.</li>
                  <li>Any special handling or packaging requirements.</li>
                </ul>
                <p style={{ margin: '8px 0 0' }}>
                  We then provide a consolidated freight quotation for
                  your approval. You know the proposed freight cost
                  before the shipment is dispatched.
                </p>
                <p style={{ margin: '8px 0 0', fontStyle: 'italic' }}>
                  The final freight cost depends on the actual consignment
                  and the carrier&apos;s quotation. Customs duties, import
                  taxes and destination charges are not automatically
                  included unless expressly stated in your quotation.
                </p>
              </BuyersGuideSection>

              <BuyersGuideSection title="4. Service fee and what it covers">
                <p style={{ margin: 0 }}>
                  Our consolidation service fee is confirmed in your
                  quotation before an order proceeds. The final rate
                  reflects the agreed scope and the actual receiving,
                  checking, consolidation and freight-coordination
                  work involved.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  This service covers the coordinated process of:
                </p>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                  <li>Receiving goods from multiple suppliers.</li>
                  <li>Organising incoming deliveries.</li>
                  <li>Basic quantity, identity and visible-damage inspection.</li>
                  <li>Consolidating purchases into one consignment.</li>
                  <li>Repackaging for onward transportation.</li>
                  <li>Organising the consolidated freight quotation and shipping arrangements.</li>
                </ul>
                <p style={{ margin: '8px 0 0' }}>
                  The freight charge is quoted separately after the
                  combined consignment has been assessed.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  Any additional services, exceptional inspection,
                  extended storage, special packaging or other costs
                  outside the agreed service scope will be identified
                  separately before they are undertaken.
                </p>
                <p style={{ margin: '8px 0 0', fontStyle: 'italic' }}>
                  The applicable service fee and inclusions will be
                  confirmed in your quotation before an order proceeds.
                </p>
              </BuyersGuideSection>

              <BuyersGuideSection title="5. Processing and delivery times">
                <p style={{ margin: 0 }}>
                  Our standard warehouse coordination process is expected
                  to take approximately <strong style={{ color: CREAM }}>4 days</strong>,
                  subject to supplier delivery schedules and the arrival
                  of all goods.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  After processing and dispatch, estimated delivery
                  options are:
                </p>
                <table
                  style={{
                    margin: '8px 0 0',
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: 12.5,
                  }}
                >
                  <thead>
                    <tr>
                      <th
                        style={{
                          textAlign: 'left',
                          padding: '6px 8px',
                          borderBottom: `1px solid ${BRASS_RULE}`,
                          color: BRASS,
                          fontWeight: 700,
                        }}
                      >
                        Service
                      </th>
                      <th
                        style={{
                          textAlign: 'left',
                          padding: '6px 8px',
                          borderBottom: `1px solid ${BRASS_RULE}`,
                          color: BRASS,
                          fontWeight: 700,
                        }}
                      >
                        Estimated delivery
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ padding: '6px 8px', borderBottom: `1px solid ${BRASS_RULE}` }}>
                        Express freight
                      </td>
                      <td style={{ padding: '6px 8px', borderBottom: `1px solid ${BRASS_RULE}` }}>
                        Approximately 6 days
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 8px' }}>Regular freight</td>
                      <td style={{ padding: '6px 8px' }}>
                        Approximately 10–14 days
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p style={{ margin: '8px 0 0', fontStyle: 'italic' }}>
                  These are planning estimates, not guaranteed delivery
                  dates. Actual times depend on supplier readiness,
                  incoming deliveries, warehouse processing, carrier
                  availability, customs clearance and the destination.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  The warehouse processing period and onward freight
                  transit period are separate stages.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  If a supplier is delayed or a discrepancy needs your
                  decision, the overall timescale may be extended. We
                  will communicate relevant delays and requirements.
                </p>
              </BuyersGuideSection>

              <BuyersGuideSection title="6. What happens if there is a problem?">
                <p style={{ margin: 0 }}>
                  We believe good service means keeping you informed and
                  giving you the opportunity to make decisions.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  If goods arrive with an incorrect quantity, incorrect
                  product identity or visible damage, the issue is
                  recorded and reported.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  Depending on the circumstances, possible next steps may
                  include:
                </p>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                  <li>Asking the supplier to provide missing or replacement goods.</li>
                  <li>Requesting clarification or further photographs.</li>
                  <li>Returning or holding affected goods where agreed arrangements allow.</li>
                  <li>Proceeding with the unaffected items.</li>
                  <li>Requesting your approval for an alternative arrangement.</li>
                </ul>
                <p style={{ margin: '8px 0 0' }}>
                  <strong style={{ color: CREAM }}>
                    We will not treat silence as approval to proceed with
                    a disputed consignment.
                  </strong>
                </p>
                <p style={{ margin: '8px 0 0', fontStyle: 'italic' }}>
                  Any supplier refund, replacement, return or
                  compensation remains subject to the supplier&apos;s
                  agreement and the applicable purchase terms. Our own
                  service responsibilities will be explained separately.
                </p>
              </BuyersGuideSection>

              <BuyersGuideSection title="7. Understanding suppliers, prices and stock">
                <p style={{ margin: 0 }}>
                  IndoniseaMade helps you discover and communicate with
                  Indonesian suppliers. Listing information should be
                  read with its stated verification status.
                </p>
                <dl style={{ margin: '8px 0 0' }}>
                  <dt style={{ marginTop: 6, fontWeight: 700, color: CREAM }}>
                    Seller-declared stock
                  </dt>
                  <dd style={{ margin: '2px 0 0', paddingLeft: 0 }}>
                    The quantity has been supplied by the seller and has
                    not necessarily been independently checked.
                  </dd>
                  <dt style={{ marginTop: 6, fontWeight: 700, color: CREAM }}>
                    Independently verified stock
                  </dt>
                  <dd style={{ margin: '2px 0 0', paddingLeft: 0 }}>
                    Our team has carried out the stated verification with
                    the supplier.
                  </dd>
                  <dt style={{ marginTop: 6, fontWeight: 700, color: ALERT_RED }}>
                    Awaiting supplier confirmation
                  </dt>
                  <dd style={{ margin: '2px 0 0', paddingLeft: 0 }}>
                    Availability has not yet been confirmed.
                  </dd>
                </dl>
                <p style={{ margin: '8px 0 0' }}>
                  Prices shown on listings may be reference prices. The
                  supplier must confirm the final product price,
                  specification, quantity, availability and production or
                  preparation time before a purchase is agreed.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  Where applicable, listings also identify whether
                  products are new or used.
                </p>
              </BuyersGuideSection>

              <BuyersGuideSection title="8. Why use IndoniseaMade?">
                <p style={{ margin: 0 }}>
                  Buying internationally should not mean spending your
                  time chasing several suppliers, organising separate
                  deliveries and trying to coordinate multiple shipments.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  Our approach brings the process together.
                </p>
                <BuyersGuideBenefit
                  title="More choice"
                  body="Source different products from different Indonesian suppliers through one buying journey."
                />
                <BuyersGuideBenefit
                  title="Less administration"
                  body="One coordinated receiving point reduces the need to manage multiple incoming international shipments."
                />
                <BuyersGuideBenefit
                  title="Greater visibility"
                  body="Goods are recorded and basic checks are carried out before the consolidated shipment is prepared."
                />
                <BuyersGuideBenefit
                  title="One organised consignment"
                  body="Purchases are brought together and repackaged where appropriate for onward transportation."
                />
                <BuyersGuideBenefit
                  title="A clearer freight cost"
                  body="Your combined shipment is assessed before we provide one consolidated freight quotation for approval."
                />
                <BuyersGuideBenefit
                  title="Human coordination"
                  body="Our team helps coordinate the process between suppliers, the receiving warehouse and the freight arrangements."
                />
                <p style={{ margin: '10px 0 0' }}>
                  Our goal is to make sourcing from Indonesia feel more
                  accessible, organised and professionally managed.
                </p>
              </BuyersGuideSection>

              <BuyersGuideSection title="9. Start sourcing from Indonesia">
                <p style={{ margin: 0 }}>
                  Whether you are looking for one product or building a
                  larger order from several suppliers, IndoniseaMade
                  gives you a practical way to bring your purchases
                  together.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  Browse the products, select what interests you and
                  submit your enquiry. Tell us what you want to buy, how
                  many units you need and where the goods need to go.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  Our team can then help establish supplier availability,
                  coordinate the buying requirements and assess the best
                  way to bring your purchases together.
                </p>
                <p
                  style={{
                    margin: '12px 0 0',
                    fontWeight: 700,
                    color: BRASS,
                  }}
                >
                  Discover more. Source smarter. Ship together.
                </p>
                <p style={{ margin: '4px 0 0', color: CREAM }}>
                  IndoniseaMade — Your connection to Indonesian makers
                  and suppliers.
                </p>
              </BuyersGuideSection>

              <p
                style={{
                  margin: 0,
                  paddingTop: 4,
                  fontSize: 11,
                  fontStyle: 'italic',
                  color: CREAM_SOFT,
                }}
              >
                <strong style={{ fontStyle: 'normal' }}>
                  Buyer information:
                </strong>{' '}
                This guide explains the intended buying and consolidation
                service. It is not a purchase contract or a guarantee of
                supplier performance, inspection results or delivery
                dates. Specific product terms, service inclusions,
                charges, freight arrangements and responsibilities will
                be confirmed in the quotation and applicable agreements
                before an order proceeds.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {/* FAQ SIDE-PANEL MODAL — mockup §7 (redesign 2026-12-13 M). Opens
          from the Questions & Answers accordion row. Mobile-first drawer
          from the bottom (near full-height); desktop slide-in panel on
          the right. Reuses the existing `<ProductFaq>` component so the
          flip-form + /api/im-faq-submit-question wiring is unchanged. */}
      {faqPanelOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Product questions and answers"
          onClick={() => setFaqPanelOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 120,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            // Right-aligned on wide viewports, bottom-aligned on narrow.
            alignItems: 'flex-end',
            justifyContent: 'center',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#0a0c10',
              color: MODAL_CREAM,
              width: '100%',
              maxWidth: 520,
              height: '88vh',
              maxHeight: '88vh',
              overflowY: 'auto',
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              border: `1px solid ${BRASS_HAIRLINE}`,
              boxShadow: LONG_SHADOW,
              padding: '14px 10px 24px',
              position: 'relative',
              fontFamily: SANS,
            }}
          >
            <button
              type="button"
              aria-label="Close questions and answers"
              onClick={() => setFaqPanelOpen(false)}
              style={{
                position: 'absolute',
                top: 10,
                right: 10,
                width: 34,
                height: 34,
                borderRadius: 999,
                background: DARK_RED,
                border: `1px solid ${DARK_RED}`,
                color: MODAL_CREAM,
                lineHeight: 1,
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
                zIndex: 2,
              }}
            >
              <XIcon size={18} aria-hidden="true" />
            </button>
            {faqs.length > 0 ? (
              <ProductFaq faqs={faqs} productId={product.id} />
            ) : (
              <div
                style={{
                  padding: '48px 24px',
                  textAlign: 'center',
                  color: MODAL_CREAM_SOFT,
                  fontSize: 13,
                  lineHeight: 1.5,
                }}
              >
                No questions have been published for this product yet.
              </div>
            )}
          </div>
        </div>
      ) : null}
    </main>
  );
}

/** Small section block used inside the Buyers Guide modal — heading
 *  + body container, with a brass hairline underline on the heading.
 *  The body is a <div> (not <p>) so section content can safely include
 *  <p>, <ul>, <dl>, <table> or any other block-level children without
 *  invalid HTML nesting / hydration errors. */
function BuyersGuideSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3
        style={{
          margin: '0 0 6px',
          fontFamily: SANS,
          fontSize: 13,
          fontWeight: 700,
          color: BRASS,
          letterSpacing: '0.02em',
          borderBottom: `1px solid ${BRASS_RULE}`,
          paddingBottom: 4,
        }}
      >
        {title}
      </h3>
      <div style={{ margin: 0 }}>{children}</div>
    </section>
  );
}

/** Numbered step row used inside Buyers Guide §2. Shows the step marker
 *  ("Step 1") in brass, the step title in cream, and the body (string or
 *  arbitrary ReactNode so rich multi-paragraph bodies can be composed). */
function BuyersGuideStep({
  n,
  title,
  body,
}: {
  n: string;
  title: string;
  body: React.ReactNode;
}) {
  return (
    <div style={{ marginTop: 10 }}>
      <div
        style={{
          fontFamily: SANS,
          fontSize: 11,
          fontWeight: 700,
          color: BRASS,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
        }}
      >
        {n}
      </div>
      <div
        style={{
          margin: '2px 0 4px',
          fontFamily: SANS,
          fontSize: 13,
          fontWeight: 700,
          color: CREAM,
        }}
      >
        {title}
      </div>
      {typeof body === 'string' ? (
        <p style={{ margin: 0 }}>{body}</p>
      ) : (
        body
      )}
    </div>
  );
}

/** Benefit row used inside Buyers Guide §8. Single-line title in brass
 *  followed by a one-sentence body paragraph. */
function BuyersGuideBenefit({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div style={{ marginTop: 8 }}>
      <div
        style={{
          fontFamily: SANS,
          fontSize: 12,
          fontWeight: 700,
          color: BRASS,
          letterSpacing: '0.02em',
        }}
      >
        {title}
      </div>
      <p style={{ margin: '2px 0 0' }}>{body}</p>
    </div>
  );
}

/* ──────────────────────────────── accordion ───────────────────────────── */

/** Accordion row used on the redesigned product page (mockup §6).
 *  Flat charcoal row with a gold left border, icon chip, title, optional
 *  count badge, and a chevron. Two modes:
 *    - `chevron: 'open'` → no expandable body; onToggle fires an
 *      external action (open modal / scroll to another section).
 *    - default         → expandable body, chevron rotates on open,
 *                        `children` renders only when `open` is true.
 */
function AccordionRow({
  icon: Icon,
  title,
  badge,
  open,
  onToggle,
  chevron = 'rotate',
  children,
}: {
  icon: LucideIcon;
  title: string;
  badge?: string;
  open?: boolean;
  onToggle: () => void;
  chevron?: 'rotate' | 'open';
  children?: React.ReactNode;
}) {
  const expanded = chevron === 'rotate' && open === true;
  return (
    <div
      style={{
        borderRadius: 12,
        border: `1px solid ${BRASS_HAIRLINE}`,
        borderLeft: `3px solid ${BRASS}`,
        background: CARD_WHITE,
        boxShadow: '0 4px 14px -8px rgba(0,0,0,0.5)',
        overflow: 'hidden',
      }}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={chevron === 'rotate' ? expanded : undefined}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '14px 14px',
          background: 'transparent',
          border: 'none',
          color: CREAM,
          cursor: 'pointer',
          textAlign: 'left',
          fontFamily: SANS,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 28,
            height: 28,
            flexShrink: 0,
            borderRadius: 8,
            background: 'rgba(244,200,66,0.12)',
            border: `1px solid ${BRASS_HAIRLINE}`,
            color: BRASS,
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <Icon size={15} strokeWidth={2} />
        </span>
        <span
          style={{
            flex: '1 1 auto',
            minWidth: 0,
            fontSize: 13.5,
            fontWeight: 700,
            letterSpacing: '0.04em',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {title}
        </span>
        {badge !== undefined ? (
          <span
            aria-hidden="true"
            style={{
              flexShrink: 0,
              padding: '2px 8px',
              borderRadius: 999,
              background: 'rgba(244,200,66,0.14)',
              border: `1px solid ${BRASS_HAIRLINE}`,
              color: BRASS,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.04em',
            }}
          >
            {badge}
          </span>
        ) : null}
        <ChevronDown
          size={18}
          strokeWidth={2}
          aria-hidden="true"
          style={{
            flexShrink: 0,
            color: BRASS,
            transition: 'transform 180ms ease',
            transform: expanded
              ? 'rotate(180deg)'
              : chevron === 'open'
                ? 'rotate(-90deg)'
                : 'none',
          }}
        />
      </button>
      {chevron === 'rotate' && expanded && children ? (
        <div
          style={{
            padding: '0 14px 14px 14px',
            borderTop: `1px solid ${BRASS_RULE}`,
            paddingTop: 12,
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

/* ──────────────────────────────── primitives ──────────────────────────── */

/** Small round yellow +/- button used on the variant rows. Smaller
 *  than the primary GhostQtyButton — owner direction 2026-12-12
 *  ("reduce the quantity + - on each card and change to yellow colour
 *  button style round small for +-"). Filled brass, charcoal glyph. */
function YellowQtyButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      style={{
        width: 22,
        height: 22,
        minWidth: 22,
        minHeight: 22,
        borderRadius: 999,
        background: BRASS,
        border: 'none',
        color: CHARCOAL,
        cursor: 'pointer',
        fontSize: 13,
        fontWeight: 900,
        lineHeight: 1,
        padding: 0,
        display: 'grid',
        placeItems: 'center',
      }}
    >
      {children}
    </button>
  );
}

/** Ghost round button used inside the quantity stepper. Transparent
 *  fill (lets the stepper pill's own background show through), cream
 *  glyph, no border — the stepper's own brass hairline serves as the
 *  outline. */
function GhostQtyButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      style={{
        width: 32,
        height: 32,
        minWidth: 32,
        minHeight: 32,
        borderRadius: 999,
        background: 'transparent',
        border: 'none',
        color: GRAY_GLYPH,
        cursor: 'pointer',
        fontSize: 16,
        fontWeight: 500,
        lineHeight: 1,
        padding: 0,
        display: 'grid',
        placeItems: 'center',
      }}
    >
      {children}
    </button>
  );
}
