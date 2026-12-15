'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Globe,
  Mail,
  Phone,
  FileSearch,
  Package,
  MessageSquare,
} from 'lucide-react';
import type {
  ImMockFactory,
  ImFactoryClassificationDeclared,
  ImFactoryContactBasis,
} from '@/lib/im-factory/types';
import { AskSellerDialog } from '@/components/chat/ask-seller-dialog';
import { formatProductPrice } from '@/lib/im-cart/format-product-price';
import {
  buildMockGalleryTiles,
  type MockGalleryTile,
} from '@/lib/im-factory/build-mock-gallery-tiles';

/**
 * Enquiry context carried into the Ask Seller dialog. Factory-scope
 * enquiries have `id === factory_id` (synthetic product record built
 * from the factory profile); gallery-product enquiries have a real
 * product `id` plus the enclosing `factory_id`.
 */
type EnquiryContext = {
  readonly id: string;
  readonly name: string;
  readonly image_url: string | null;
  readonly page_path: string;
  readonly supplier_display_name: string;
  readonly factory_id: string;
};

type AssociatedProduct = {
  readonly id: string;
  readonly name: string;
  readonly short_description: string;
  readonly image_url: string | null;
  readonly category_slug: string;
  /** Price inputs — forwarded from the catalogue record. See
   *  `resolveAssociatedProducts`. `formatProductPrice` decides whether
   *  to render a currency figure or "Price on request". */
  readonly price_minor_en: number;
  readonly currency_en: string;
  readonly price_basis?: 'prototype_mock' | 'indicative_reference' | 'supplier_confirmed';
  readonly is_research_sample?: boolean;
  readonly is_mock?: boolean;
};

/** Union of a real resolved tile and a synthesised mock placeholder.
 *  The placeholder carries extra render hints (tint + aspect ratio)
 *  so the Pinterest-style gallery has varying heights. */
type GalleryTile = AssociatedProduct | MockGalleryTile;

function isMockPlaceholder(t: GalleryTile): t is MockGalleryTile {
  return (t as MockGalleryTile).is_mock_placeholder === true;
}

/**
 * Factory detail page — client component.
 *
 * Every factual-claim block renders with its basis flag visible. A
 * verified supplier badge may render alongside MOCK indicators on the
 * same page — supplier verification ≠ listing authenticity.
 * Classification (manufacturer / factory / workshop / cooperative /
 * agricultural producer / exporter / trading company / intermediary /
 * state-owned enterprise / GI organisation) is displayed as a seller
 * declaration unless the `classification.status` is
 * `classification_verified`.
 *
 * Research-sample records surface a Research-sample disclosure block
 * and the Ask Seller CTA is gated — no real supplier contact is made
 * from a research-sample profile.
 */
export function FactoryDetailClient({
  factory,
  associatedProducts,
}: {
  factory: ImMockFactory;
  associatedProducts: ReadonlyArray<AssociatedProduct>;
}) {
  const verifiedSupplier = factory.supplier.verified === true;
  const isMock = factory.is_mock;
  const isResearchSample = factory.is_research_sample === true;
  const enquiryGated = isMock || isResearchSample;

  // Factory-scope enquiry context: product_id === factory_id so the
  // server route recognises it as a factory enquiry and synthesises a
  // product snapshot from the factory record. Preserves the directive
  // that the same route handles both shapes and the factory_id always
  // reaches HQ.
  const factoryScopeContext: EnquiryContext = {
    id: factory.id,
    name: factory.name,
    image_url: factory.image_urls[0] ?? null,
    page_path: `/factories/${encodeURIComponent(factory.id)}`,
    supplier_display_name: factory.supplier.display_name,
    factory_id: factory.id,
  };

  const [dialogContext, setDialogContext] =
    useState<EnquiryContext | null>(null);

  // Gallery tiles: real associated products take priority; when HQ
  // has not yet linked any, synthesise demonstration tiles from
  // `factory.products_manufactured` so the Pinterest layout is
  // populated. Synth tiles honour the price doctrine (they display
  // "Price on request") and click through to the long-standing
  // `mock-01` demo product so the flow is end-to-end.
  const galleryTiles: ReadonlyArray<GalleryTile> =
    associatedProducts.length > 0
      ? associatedProducts
      : buildMockGalleryTiles(factory);

  function openFactoryEnquiry() {
    if (enquiryGated) return;
    setDialogContext(factoryScopeContext);
  }

  function openProductEnquiry(product: AssociatedProduct) {
    if (enquiryGated) return;
    setDialogContext({
      id: product.id,
      name: product.name,
      image_url: product.image_url,
      page_path: `/find-products/${encodeURIComponent(product.id)}`,
      supplier_display_name: factory.supplier.display_name,
      factory_id: factory.id,
    });
  }

  return (
    <article className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
      <Link
        href="/factories"
        className="inline-flex items-center gap-1 text-[0.72rem] font-semibold text-brand-gold hover:text-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold rounded"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Back to factories
      </Link>

      <header className="mt-4">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Factory profile
        </p>
        <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
          {factory.name}
        </h1>
        <p className="mt-2 inline-flex items-center gap-1 text-[0.72rem] text-brand-cream/70">
          <MapPin className="h-3 w-3" aria-hidden="true" />
          {factory.supplier.city} · {factory.supplier.region} ·{' '}
          {factory.supplier.country}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {verifiedSupplier && !isResearchSample ? (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-wide"
              style={{
                backgroundColor: 'rgba(47,191,113,0.15)',
                color: '#2FBF71',
                border: '1px solid rgba(47,191,113,0.4)',
              }}
            >
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Verified
              supplier
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/50 bg-amber-200/10 px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-wide text-amber-200">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" /> Supplier
              unconfirmed
            </span>
          )}
          {isMock ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/50 bg-amber-200/10 px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-wide text-amber-200">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" /> MOCK
              listing
            </span>
          ) : null}
          {isResearchSample ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-500/20 px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-wide text-amber-200">
              <FileSearch className="h-3 w-3" aria-hidden="true" /> Research
              sample
            </span>
          ) : null}
        </div>
      </header>

      {/* Hero image block — placeholder when no image rights established */}
      <div
        className="mt-5 overflow-hidden rounded-xl bg-brand-card-dark"
        style={{ aspectRatio: '16 / 9' }}
      >
        {factory.image_urls[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={factory.image_urls[0]}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-800 to-brand-navy text-center text-brand-gold/70">
            <FileSearch className="h-8 w-8" aria-hidden="true" />
            <p className="text-sm font-semibold uppercase tracking-wider">
              Image rights not yet established
            </p>
            <p className="max-w-md px-6 text-[0.72rem] leading-relaxed text-brand-cream/60">
              This is a text-only research record. Factory photography will
              be added once permission is obtained from the business or a
              rights-cleared source is identified.
            </p>
          </div>
        )}
      </div>

      {isResearchSample ? (
        <section className="mt-4 rounded-md border border-amber-400/50 bg-amber-500/10 px-4 py-3 text-[0.72rem] leading-relaxed text-amber-100">
          <p className="font-bold uppercase tracking-wide">
            Research-sample disclosure
          </p>
          <p className="mt-1">
            This profile was populated from public research sources listed
            further down the page. The business has not confirmed any of
            these details directly with IndoniseaMade. Nothing on this
            profile is a verified claim about the business, and no
            supplier dossier backs these fields. The Ask Seller action
            below is disabled on research-sample profiles so that a
            demonstration never triggers a real supplier contact.
          </p>
        </section>
      ) : isMock ? (
        <p className="mt-4 rounded-md border border-amber-200/40 bg-amber-200/10 px-3 py-2 text-[0.7rem] leading-relaxed text-amber-100">
          <strong>Demonstration listing.</strong> Every factual claim on
          this page is seller-declared or seeded for layout testing. Do not
          treat capacity, workforce, certifications, address or
          classification as verified. A verified supplier identity badge
          above does not confer authenticity on the listing itself.
        </p>
      ) : null}

      <section className="mt-6">
        <p className="text-sm leading-relaxed text-brand-cream/80">
          {factory.long_description}
        </p>
      </section>

      {/* Classification */}
      <section className="mt-6 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-4">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Seller classification
        </p>
        <p className="mt-1 text-sm font-bold text-brand-cream">
          {CLASSIFICATION_LABEL[factory.classification.declared]}{' '}
          <span className="font-normal text-brand-cream/70">
            — {CLASS_STATUS_LABEL[factory.classification.status]}
          </span>
        </p>
        <p className="mt-2 text-[0.72rem] leading-relaxed text-brand-cream/70">
          {factory.classification.note}
        </p>
      </section>

      {/* Contact block — only present on records with the new contact shape */}
      {factory.contact ? (
        <section className="mt-4 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-4">
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            Contact information
          </p>
          <ul className="mt-3 space-y-2 text-[0.78rem] text-brand-cream/80">
            <ContactRow
              icon={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}
              label="Address"
              value={factory.contact.address.value}
              basis={factory.contact.address.basis}
            />
            <ContactRow
              icon={<Globe className="h-3.5 w-3.5" aria-hidden="true" />}
              label="Website"
              value={factory.contact.website.value}
              basis={factory.contact.website.basis}
              href={factory.contact.website.value}
            />
            <ContactRow
              icon={<Phone className="h-3.5 w-3.5" aria-hidden="true" />}
              label="Telephone"
              value={factory.contact.telephone.value}
              basis={factory.contact.telephone.basis}
            />
            <ContactRow
              icon={<Mail className="h-3.5 w-3.5" aria-hidden="true" />}
              label="Email"
              value={factory.contact.email.value}
              basis={factory.contact.email.basis}
            />
          </ul>
        </section>
      ) : null}

      {/* Manufacturing categories & example products */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-4">
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            Manufacturing categories
          </p>
          <ul className="mt-2 space-y-1 text-sm text-brand-cream/80">
            {factory.manufacturing_categories.map((c) => (
              <li key={c}>• {c}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-4">
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            Example products manufactured
          </p>
          <ul className="mt-2 space-y-1 text-sm text-brand-cream/80">
            {factory.products_manufactured.map((p) => (
              <li key={p}>• {p}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Capabilities */}
      <section className="mt-4 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-4">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Production capabilities
        </p>
        <ul className="mt-2 space-y-1 text-sm text-brand-cream/80">
          {factory.capabilities.map((c) => (
            <li key={c}>• {c}</li>
          ))}
        </ul>
      </section>

      {/* Capacity + workforce + MOQ */}
      <section className="mt-4 grid gap-4 sm:grid-cols-3">
        <ClaimTile
          label="Capacity (monthly)"
          value={factory.capacity.value}
          basis={factory.capacity.basis}
          note={factory.capacity.note}
        />
        <ClaimTile
          label="Workforce"
          value={factory.workforce.value}
          basis={factory.workforce.basis}
          note={factory.workforce.note}
        />
        <ClaimTile
          label="MOQ"
          value={factory.moq.value}
          basis={factory.moq.basis}
          note={null}
        />
      </section>

      {/* Certifications */}
      <section className="mt-4 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-4">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Certifications
        </p>
        <ul className="mt-2 space-y-1 text-sm text-brand-cream/80">
          {factory.certifications.items.length === 0 ? (
            <li className="italic text-brand-cream/60">None declared.</li>
          ) : (
            factory.certifications.items.map((c) => <li key={c}>• {c}</li>)
          )}
        </ul>
        <p className="mt-2 text-[0.68rem] italic leading-relaxed text-brand-cream/60">
          Basis: <strong>{BASIS_LABEL[factory.certifications.basis]}</strong>.{' '}
          {factory.certifications.note}
        </p>
      </section>

      {/* Lead time */}
      <section className="mt-4 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-4">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Lead time
        </p>
        <p className="mt-2 text-sm text-brand-cream/80">
          {factory.lead_time_note}
        </p>
      </section>

      {/* Product gallery — Pinterest-style masonry.
       *
       * Owner authorisation 2026-12-15:
       *   - Real `associated_product_ids` render as tiles that link to
       *     `/find-products/[id]` (canonical product record — never
       *     duplicated here).
       *   - If no products are associated yet, synthesise placeholder
       *     tiles from `factory.products_manufactured` so the gallery
       *     is populated. Every placeholder honours the price doctrine
       *     ("Price on request" via `formatProductPrice`) and links to
       *     the real `mock-01` demo product so the click-through flow
       *     is end-to-end even on an unlinked factory.
       *   - CSS `columns-*` layout gives a true masonry — tiles keep
       *     their natural aspect-ratio, producing varied heights. */}
      <section className="mt-6 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            Products from this factory
          </p>
          {associatedProducts.length === 0 && galleryTiles.length > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/40 bg-amber-200/10 px-2 py-0.5 text-[0.55rem] font-bold uppercase tracking-wider text-amber-200">
              <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
              Demonstration tiles
            </span>
          ) : null}
        </div>

        {galleryTiles.length === 0 ? (
          <p className="mt-3 flex items-start gap-2 text-[0.78rem] italic leading-relaxed text-brand-cream/60">
            <Package
              className="mt-0.5 h-3.5 w-3.5 flex-shrink-0"
              aria-hidden="true"
            />
            No products have been associated with this factory yet. HQ adds
            products from the main catalogue — the same product record is
            never duplicated.
          </p>
        ) : (
          <div
            className="mt-3 [column-gap:0.75rem] columns-2 sm:columns-3 lg:columns-4"
          >
            {galleryTiles.map((p, index) => {
              const priceDisplay = formatProductPrice({
                product: {
                  price_basis: p.price_basis,
                  is_research_sample: p.is_research_sample,
                  is_mock: p.is_mock,
                },
                priceMinor: p.price_minor_en,
                currency: p.currency_en,
                locale: 'en',
              });
              const placeholder = isMockPlaceholder(p);
              return (
                <div
                  key={`${p.id}-${index}`}
                  className="mb-3 break-inside-avoid overflow-hidden rounded-lg border border-white/10 bg-brand-navy-card transition hover:border-brand-gold/60"
                >
                  <Link
                    href={`/find-products/${p.id}`}
                    prefetch={false}
                    className="block"
                    data-factory-id={factory.id}
                    data-product-id={p.id}
                    data-placeholder={placeholder ? 'true' : 'false'}
                  >
                    <div
                      className="relative w-full bg-slate-800/60"
                      style={{
                        aspectRatio: placeholder ? p.aspect_ratio : '1 / 1',
                      }}
                    >
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.image_url}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : placeholder ? (
                        <div
                          className={`flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br ${p.placeholder_tint} px-3 text-center`}
                        >
                          <Package
                            className="h-5 w-5 text-brand-gold/80"
                            aria-hidden="true"
                          />
                          <p className="line-clamp-3 text-[10px] font-semibold uppercase tracking-wider text-brand-cream/90">
                            {p.name}
                          </p>
                        </div>
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] uppercase tracking-wider text-brand-gold/70">
                          No image
                        </div>
                      )}
                    </div>
                    <div className="p-2">
                      <p className="line-clamp-2 text-[11px] font-semibold text-brand-cream">
                        {p.name}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[10px] text-brand-cream/60">
                        {p.short_description}
                      </p>
                      <p
                        className={`mt-1.5 text-[11px] font-bold ${
                          priceDisplay.kind === 'formatted'
                            ? 'text-brand-gold'
                            : 'italic text-brand-cream/60'
                        }`}
                      >
                        {priceDisplay.text}
                      </p>
                    </div>
                  </Link>
                  {!placeholder ? (
                    <button
                      type="button"
                      onClick={() =>
                        openProductEnquiry(p as AssociatedProduct)
                      }
                      disabled={enquiryGated}
                      data-factory-id={factory.id}
                      data-product-id={p.id}
                      className={`mx-2 mb-2 inline-flex items-center justify-center gap-1 rounded border px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${
                        enquiryGated
                          ? 'cursor-not-allowed border-brand-gold/40 bg-brand-gold/10 text-brand-gold/70 opacity-70'
                          : 'border-brand-gold/60 bg-transparent text-brand-gold hover:bg-brand-gold hover:text-brand-navy'
                      }`}
                    >
                      <MessageSquare className="h-3 w-3" aria-hidden="true" />
                      Ask about this product
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Research sources — only on research-sample records */}
      {factory.research ? (
        <section className="mt-6 rounded-xl border border-amber-400/40 bg-amber-500/5 p-4">
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-amber-200">
            Research sources &amp; evidence level
          </p>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-[0.72rem] leading-relaxed text-brand-cream/80 sm:grid-cols-3">
            <div>
              <dt className="inline font-semibold text-brand-cream/90">
                Evidence level:{' '}
              </dt>
              <dd className="inline">
                {EVIDENCE_LEVEL_LABEL[factory.research.evidence_level]}
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold text-brand-cream/90">
                Confidence:{' '}
              </dt>
              <dd className="inline">{factory.research.confidence}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-brand-cream/90">
                Verification:{' '}
              </dt>
              <dd className="inline">{factory.research.verification_status}</dd>
            </div>
          </dl>

          <p className="mt-3 text-[0.72rem] font-semibold text-amber-200">
            Sources referenced for this record
          </p>
          <ul className="mt-2 space-y-1.5 text-[0.72rem] leading-relaxed text-brand-cream/80">
            {factory.research.sources.map((s) => (
              <li key={s.url} className="flex gap-2">
                <span className="mt-1 h-1 w-1 flex-shrink-0 rounded-full bg-brand-gold/70" />
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="break-all text-brand-gold hover:underline"
                >
                  {s.url}
                </a>
              </li>
            ))}
          </ul>

          {factory.research.outstanding_questions.length > 0 ? (
            <>
              <p className="mt-3 text-[0.72rem] font-semibold text-amber-200">
                Outstanding questions
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[0.72rem] leading-relaxed text-brand-cream/70">
                {factory.research.outstanding_questions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      ) : null}

      {/* Enquiry CTA — gated on MOCK and research-sample records */}
      <section className="mt-6 rounded-xl border border-brand-gold/30 bg-brand-gold/5 p-4">
        <p className="text-sm font-bold text-brand-cream">
          Want to enquire about this factory?
        </p>
        <p className="mt-1 text-[0.72rem] leading-relaxed text-brand-cream/70">
          {isResearchSample
            ? 'This is a research-sample profile. The business has not confirmed its details with IndoniseaMade, so the Ask Seller action is disabled until the record is verified and published as a live listing.'
            : isMock
            ? 'In the live marketplace the button below opens a guided enquiry form carrying both the product ID and factory ID so HQ can identify which manufacturer the enquiry concerns. On MOCK listings it is disabled so a demonstration never triggers a real supplier contact.'
            : 'The button below opens a guided enquiry form carrying both the product ID and factory ID so HQ can identify which manufacturer the enquiry concerns.'}
        </p>
        <button
          type="button"
          disabled={enquiryGated}
          data-factory-id={factory.id}
          onClick={openFactoryEnquiry}
          className={`mt-3 inline-flex items-center gap-2 rounded-md border px-4 py-2 text-xs font-bold uppercase tracking-wide ${
            enquiryGated
              ? 'cursor-not-allowed border-brand-gold/50 bg-brand-gold/20 text-brand-gold opacity-70'
              : 'border-brand-gold bg-brand-gold text-brand-navy hover:bg-brand-gold-deep'
          }`}
        >
          {isResearchSample
            ? 'Ask Seller disabled on research sample'
            : isMock
            ? 'Enquiry disabled on MOCK listing'
            : 'Ask about this factory'}
        </button>
      </section>

      <AskSellerDialog
        open={dialogContext !== null}
        onClose={() => setDialogContext(null)}
        product={dialogContext ?? factoryScopeContext}
        defaultCountryIso="GB"
      />
    </article>
  );
}

const CLASSIFICATION_LABEL: Record<ImFactoryClassificationDeclared, string> = {
  manufacturer: 'Manufacturer',
  factory: 'Factory',
  contract_manufacturer: 'Contract manufacturer',
  workshop: 'Workshop',
  artisan: 'Artisan',
  cooperative: 'Cooperative',
  agricultural_producer: 'Agricultural producer',
  exporter: 'Exporter',
  trading_company: 'Trading company',
  intermediary: 'Intermediary / representative',
  state_owned_enterprise: 'State-owned enterprise',
  gi_organisation: 'Geographical-Indication organisation',
};

const CLASS_STATUS_LABEL: Record<
  ImMockFactory['classification']['status'],
  string
> = {
  declared_unverified: 'Seller-declared, not yet verified',
  evidence_submitted: 'Evidence submitted, under review',
  classification_verified: 'Independently verified',
};

const BASIS_LABEL: Record<ImMockFactory['certifications']['basis'], string> = {
  prototype_mock: 'Prototype mock',
  seller_declared: 'Seller-declared',
  independently_verified: 'Independently verified',
};

const CONTACT_BASIS_LABEL: Record<ImFactoryContactBasis, string> = {
  not_declared: 'not declared',
  research_source: 'from public research',
  supplier_declared: 'supplier-declared',
  independently_verified: 'independently verified',
};

const EVIDENCE_LEVEL_LABEL: Record<
  NonNullable<ImMockFactory['research']>['evidence_level'],
  string
> = {
  none: 'none',
  search_snippet_only: 'search snippets only',
  single_confirmed_source: 'single confirmed source',
  multi_source_corroborated: 'multiple corroborating sources',
  first_party_confirmed: 'first-party confirmed',
};

function ClaimTile({
  label,
  value,
  basis,
  note,
}: {
  label: string;
  value: string | null;
  basis: ImMockFactory['capacity']['basis'];
  note: string | null;
}) {
  return (
    <div className="rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-4">
      <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
        {label}
      </p>
      <p className="mt-1 text-sm font-bold text-brand-cream">
        {value ?? (
          <span className="italic text-brand-cream/60">Not declared</span>
        )}
      </p>
      <p className="mt-2 text-[0.68rem] italic leading-relaxed text-brand-cream/60">
        {basis === 'not_declared'
          ? 'Not declared on this listing.'
          : `Basis: ${BASIS_LABEL_FULL[basis]}.`}
        {note ? ` ${note}` : ''}
      </p>
    </div>
  );
}

const BASIS_LABEL_FULL: Record<
  Exclude<ImMockFactory['capacity']['basis'], 'not_declared'>,
  string
> = {
  prototype_mock: 'Prototype mock',
  seller_declared: 'Seller-declared',
  independently_verified: 'Independently verified',
};

function ContactRow({
  icon,
  label,
  value,
  basis,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | null;
  basis: ImFactoryContactBasis;
  href?: string | null;
}) {
  return (
    <li className="flex items-start gap-2">
      <span className="mt-0.5 flex-shrink-0 text-brand-gold/70">{icon}</span>
      <div className="min-w-0 flex-1">
        <span className="font-semibold text-brand-cream/90">{label}: </span>
        {value ? (
          href ? (
            <a
              href={href}
              target="_blank"
              rel="noreferrer noopener"
              className="break-all text-brand-gold hover:underline"
            >
              {value}
            </a>
          ) : (
            <span className="break-words">{value}</span>
          )
        ) : (
          <span className="italic text-brand-cream/50">Not declared</span>
        )}
        <span className="ml-1 text-[0.65rem] italic text-brand-cream/50">
          ({CONTACT_BASIS_LABEL[basis]})
        </span>
      </div>
    </li>
  );
}
