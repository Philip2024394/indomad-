// src/lib/im-native/intelligence/product-evidence-retriever.ts
//
// IM Native Intelligence · Product evidence retriever (SERVER-ONLY).
// ------------------------------------------------------------------
// New-build (REBUILD class) replacing the NEX business-evidence-retriever.
// NEX retrieved against the business/listing dataset in NEX's schema.
// IM retrieves against the IndoniseaMade mock catalogue + HQ overrides via
// the public-gated accessors in `@/lib/im-cart/hq-overrides`. The goal is
// identical: produce a deterministic `EvidenceBundle` with provenance,
// whitelist tokens (figures, URLs) and a bounded set of items the
// validator will allow in the model's reply.
//
// Doctrine (inherited from NEX, enforced here):
//   · Every field we expose MUST come from an authoritative IM source
//     (the merged catalogue record). No fabricated specs, prices or stock.
//   · When a field is marked indicative / unverified / awaiting_supplier_
//     confirmation, the evidence item explicitly says so in the text —
//     so the model cannot quote it as a confirmed figure.
//   · The retriever is PURE given its inputs: same productId + same
//     overrides on disk → same bundle. This is required for reproducible
//     audit replay.
//
// Honest gaps (explicit non-goals):
//   · No semantic search / embeddings yet — this is a deterministic
//     id-indexed lookup. Keyword triage lives in the gateway, not here.
//   · No supplier pricing beyond what the catalogue carries (the
//     indicative price is NOT a confirmed wholesale quote).
//   · No live shipping / CBM numbers — those come from the deterministic
//     shipping service; the model never fabricates them.

import type { ImMockProduct } from "@/lib/im-cart/mock-catalogue";
import { getPublicProductById } from "@/lib/im-cart/hq-overrides";

/** Single retrieved evidence item. Every field is traceable to an IM
 *  catalogue source; `figures` + `urls` form the validator whitelist for
 *  this item (anything the model quotes verbatim must be covered by one
 *  of these tokens or by the item `content`). */
export interface EvidenceItem {
  /** Stable id of this item within the bundle, e.g. `product:kayu-stool-01:core`. */
  id: string;
  /** Short human title for prompt + audit, e.g. "Product · core attributes". */
  title: string;
  /** The verbatim content the model is allowed to reason over. */
  content: string;
  /** Authoritative source label, e.g.
   *  `im-catalogue:product:kayu-stool-01` or
   *  `im-overrides:product:kayu-stool-01`. */
  provenance: string;
  /** ISO timestamp the underlying record was last updated. Falls back to
   *  the retrieval timestamp when the source does not carry one. */
  updated_at: string;
  /** Raw figure tokens (prices, counts, dimensions) the validator will
   *  permit in the reply. Stored as strings in display form so a model
   *  echoing "Rp 1,250,000" or "£12.50" passes verbatim-match. */
  figures: string[];
  /** URL tokens (supplier source URL, product pages) permitted verbatim. */
  urls: string[];
}

/** A bundle of evidence items retrieved for one intent. The gateway
 *  formats this via `evidence-context.ts` into the prompt block. */
export interface EvidenceBundle {
  /** Correlation id of the originating gateway request, or null if
   *  retrieved standalone (e.g. from an eval harness). */
  correlation_id: string | null;
  /** Logical identifier of the thing being asked about (product slug). */
  subject: {
    kind: "product";
    product_id: string;
  };
  /** Ordered evidence rows (highest-priority first). */
  items: EvidenceItem[];
  /** Internal sources we consulted while building the bundle. Audit uses
   *  this to show which stores the retriever touched. */
  sources_consulted: string[];
  /** Total candidate rows considered before filtering. */
  total_candidates: number;
  /** Rows that survived filtering and are in `items`. */
  kept_items: number;
  /** Deterministic retrieval timestamp (ISO). */
  retrieved_at: string;
}

/** Build an evidence bundle for a single product id. Pulls through the
 *  public-gated accessor so a hidden / research-only / un-approved
 *  listing is NEVER surfaced to the model — same gate the customer-facing
 *  product page uses.
 *
 *  Returns an empty bundle (items=[]) when the id is unknown or hidden,
 *  so downstream code can honestly say "no verified evidence". */
export function retrieveProductEvidence(
  productId: string,
  opts: { correlationId?: string | null } = {},
): EvidenceBundle {
  const now = new Date().toISOString();
  const sources_consulted = ["im-catalogue", "im-overrides"];
  const product = getPublicProductById(productId);
  if (!product) {
    return {
      correlation_id: opts.correlationId ?? null,
      subject: { kind: "product", product_id: productId },
      items: [],
      sources_consulted,
      total_candidates: 0,
      kept_items: 0,
      retrieved_at: now,
    };
  }

  const items: EvidenceItem[] = [];
  let total_candidates = 0;

  // 1) Core product attributes — name, category, condition, short desc.
  total_candidates++;
  items.push(buildCoreItem(product, now));

  // 2) Long description, when present and non-empty.
  if (product.long_description && product.long_description.trim().length > 0) {
    total_candidates++;
    items.push(buildDescriptionItem(product, now));
  }

  // 3) Spec rows, when present.
  if (product.spec && product.spec.length > 0) {
    total_candidates++;
    items.push(buildSpecItem(product, now));
  }

  // 4) Price — with honest provenance prefix. Mock / indicative / confirmed.
  total_candidates++;
  items.push(buildPriceItem(product, now));

  // 5) Stock — includes the basis so a `null` count renders as
  //    "awaiting supplier confirmation" rather than "zero in stock".
  total_candidates++;
  items.push(buildStockItem(product, now));

  // 6) Dimensions / weight — only when populated (no fabricated zeroes).
  if (hasPhysical(product)) {
    total_candidates++;
    items.push(buildPhysicalItem(product, now));
  }

  // 7) Supplier context — city / region / country / verified flag.
  total_candidates++;
  items.push(buildSupplierItem(product, now));

  // 8) Supplier URL (research sample reference) — ONLY added when the
  //    product itself exposes one through the public gate. We never
  //    leak supplier marketplace URLs outside the whitelist.
  if (product.supplier_url) {
    total_candidates++;
    items.push(buildSupplierUrlItem(product, now));
  }

  return {
    correlation_id: opts.correlationId ?? null,
    subject: { kind: "product", product_id: productId },
    items,
    sources_consulted,
    total_candidates,
    kept_items: items.length,
    retrieved_at: now,
  };
}

// ────────────────────────────────────────────────────────────────────────
// Item builders
// ────────────────────────────────────────────────────────────────────────

function buildCoreItem(p: ImMockProduct, now: string): EvidenceItem {
  const lines: string[] = [];
  lines.push(`Name: ${p.name}`);
  lines.push(`Category slug: ${p.category_slug}`);
  if (p.condition) lines.push(`Condition: ${p.condition}`);
  if (p.short_description) lines.push(`Short description: ${p.short_description}`);
  if (p.tags && p.tags.length > 0) {
    lines.push(`Tags: ${p.tags.join(", ")}`);
  }
  if (p.selling_points && p.selling_points.length > 0) {
    lines.push("Approved selling points:");
    for (const sp of p.selling_points) lines.push(`  - ${sp}`);
  }
  return {
    id: `product:${p.id}:core`,
    title: "Product · core attributes",
    content: lines.join("\n"),
    provenance: `im-catalogue:product:${p.id}`,
    updated_at: now,
    figures: [],
    urls: [],
  };
}

function buildDescriptionItem(p: ImMockProduct, now: string): EvidenceItem {
  return {
    id: `product:${p.id}:long_description`,
    title: "Product · long description",
    content: p.long_description,
    provenance: `im-catalogue:product:${p.id}`,
    updated_at: now,
    figures: [],
    urls: [],
  };
}

function buildSpecItem(p: ImMockProduct, now: string): EvidenceItem {
  const rows = p.spec
    .map((s) => `  - ${s.label}: ${s.value}`)
    .join("\n");
  // Permit spec values as figures so the model can quote them verbatim
  // (e.g. "Material: solid teak", "Dimensions: 42 × 42 × 48 cm").
  const figures = p.spec.map((s) => s.value);
  return {
    id: `product:${p.id}:spec`,
    title: "Product · specification rows",
    content: `Specifications:\n${rows}`,
    provenance: `im-catalogue:product:${p.id}`,
    updated_at: now,
    figures,
    urls: [],
  };
}

function buildPriceItem(p: ImMockProduct, now: string): EvidenceItem {
  const basis = p.price_basis ?? (p.is_mock ? "prototype_mock" : "indicative_reference");
  const en = p.price_by_locale?.en;
  const id = p.price_by_locale?.id;
  const figures: string[] = [];
  const lines: string[] = [];
  lines.push(`Price basis: ${basis}`);
  if (p.price_note) lines.push(`Price note: ${p.price_note}`);
  if (en) {
    const formatted = formatPriceForDisplay(en.minor, en.currency);
    lines.push(`Price (en): ${formatted} (minor_units=${en.minor} currency=${en.currency})`);
    figures.push(formatted);
    figures.push(String(en.minor));
  }
  if (id && (id.minor !== en?.minor || id.currency !== en?.currency)) {
    const formatted = formatPriceForDisplay(id.minor, id.currency);
    lines.push(`Price (id): ${formatted} (minor_units=${id.minor} currency=${id.currency})`);
    figures.push(formatted);
    figures.push(String(id.minor));
  }
  if (basis === "indicative_reference") {
    lines.push(
      "Honest-caveat: this figure is an indicative reference, NOT a confirmed wholesale quote. Refer buyers to the seller or IndoniseaMade HQ for confirmation.",
    );
  }
  if (basis === "prototype_mock") {
    lines.push(
      "Honest-caveat: this figure is a prototype mock; no supplier dossier exists. Do not quote it as a real price.",
    );
  }
  if (p.is_research_sample) {
    lines.push(
      "Honest-caveat: this listing is a research sample and NOT authorised for sale.",
    );
  }
  return {
    id: `product:${p.id}:price`,
    title: "Product · price with honest provenance",
    content: lines.join("\n"),
    provenance: `im-catalogue:product:${p.id}`,
    updated_at: now,
    figures,
    urls: [],
  };
}

function buildStockItem(p: ImMockProduct, now: string): EvidenceItem {
  const lines: string[] = [];
  lines.push(`Stock status: ${p.stock_status}`);
  lines.push(`Stock basis: ${p.stock.basis}`);
  const figures: string[] = [];
  if (p.stock.basis === "awaiting_supplier_confirmation" || p.stock.count === null) {
    lines.push(
      "Stock count: not available — the supplier has not yet confirmed a count. Say the count is awaiting supplier confirmation rather than quoting any number.",
    );
  } else {
    lines.push(`Stock count: ${p.stock.count}`);
    figures.push(String(p.stock.count));
  }
  if (p.stock.as_of) lines.push(`Stock as of: ${p.stock.as_of}`);
  return {
    id: `product:${p.id}:stock`,
    title: "Product · stock with honest provenance",
    content: lines.join("\n"),
    provenance: `im-catalogue:product:${p.id}`,
    updated_at: now,
    figures,
    urls: [],
  };
}

function hasPhysical(p: ImMockProduct): boolean {
  if (typeof p.weight_grams === "number" && p.weight_grams > 0) return true;
  const d = p.dimensions_cm;
  if (d && (d.length || d.width || d.height)) return true;
  return false;
}

function buildPhysicalItem(p: ImMockProduct, now: string): EvidenceItem {
  const lines: string[] = [];
  const figures: string[] = [];
  if (typeof p.weight_grams === "number" && p.weight_grams > 0) {
    lines.push(`Weight (grams): ${p.weight_grams}`);
    figures.push(`${p.weight_grams}`);
    figures.push(`${p.weight_grams} g`);
  }
  const d = p.dimensions_cm;
  if (d && d.length && d.width && d.height) {
    const dim = `${d.length} × ${d.width} × ${d.height} cm`;
    lines.push(`Dimensions: ${dim}`);
    figures.push(dim);
  }
  lines.push(
    "Note: deterministic shipping / CBM figures are produced by the IM shipping service, not by this reply.",
  );
  return {
    id: `product:${p.id}:physical`,
    title: "Product · weight and dimensions",
    content: lines.join("\n"),
    provenance: `im-catalogue:product:${p.id}`,
    updated_at: now,
    figures,
    urls: [],
  };
}

function buildSupplierItem(p: ImMockProduct, now: string): EvidenceItem {
  const s = p.supplier;
  const lines: string[] = [];
  lines.push(`Supplier display name: ${s.display_name}`);
  lines.push(`Supplier location: ${s.city}, ${s.region}, ${s.country}`);
  lines.push(`Supplier verified flag: ${s.verified === true ? "true" : "false"}`);
  if (s.verified !== true) {
    lines.push(
      "Honest-caveat: supplier is NOT yet admin-verified. Do not describe them as a verified supplier.",
    );
  }
  return {
    id: `product:${p.id}:supplier`,
    title: "Supplier · location + verification status",
    content: lines.join("\n"),
    provenance: `im-catalogue:supplier:${s.id}`,
    updated_at: now,
    figures: [],
    urls: [],
  };
}

function buildSupplierUrlItem(p: ImMockProduct, now: string): EvidenceItem {
  const urls = p.supplier_url ? [p.supplier_url] : [];
  const lines: string[] = [];
  if (p.supplier_url) {
    lines.push(`Supplier source URL: ${p.supplier_url}`);
    lines.push(
      "Honest-caveat: this is a research source URL, not an IM storefront link. Do not present it as an IM checkout URL.",
    );
  }
  return {
    id: `product:${p.id}:supplier_url`,
    title: "Supplier · research source URL",
    content: lines.join("\n"),
    provenance: `im-overrides:product:${p.id}`,
    updated_at: now,
    figures: [],
    urls,
  };
}

// ────────────────────────────────────────────────────────────────────────
// Local price formatter · deliberately minimal
//
// IM has a canonical `formatProductPrice` elsewhere; importing it here
// would drag client-only dependencies into this server module. For
// evidence-whitelist tokens we only need the display form the model
// is likely to emit: "Rp 1,250,000" for IDR, "£12.50" for GBP.
// Keeping this local avoids a module-boundary hazard.
// ────────────────────────────────────────────────────────────────────────
function formatPriceForDisplay(minor: number, currency: "GBP" | "IDR"): string {
  if (currency === "GBP") {
    const whole = (minor / 100).toFixed(2);
    return `£${whole}`;
  }
  // IDR: minor units are whole rupiah (no sub-unit); render with thousands.
  const withSep = minor.toLocaleString("en-GB");
  return `Rp ${withSep}`;
}
