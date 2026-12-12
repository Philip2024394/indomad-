'use client';

import Link from 'next/link';
import { ArrowLeft, CheckCircle2, AlertTriangle, MapPin } from 'lucide-react';
import type { ImMockFactory } from '@/lib/im-factory/types';

/**
 * Factory detail page — client component.
 *
 * Every factual-claim block renders with its basis flag visible. A
 * verified supplier badge may render alongside MOCK indicators on the
 * same page — supplier verification ≠ listing authenticity.
 * Classification (manufacturer / factory / contract manufacturer /
 * trading company) is displayed as a seller declaration unless the
 * `classification.status` is `classification_verified`.
 */
export function FactoryDetailClient({ factory }: { factory: ImMockFactory }) {
  const verifiedSupplier = factory.supplier.verified === true;
  const isMock = factory.is_mock;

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
          {verifiedSupplier ? (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-wide"
              style={{ backgroundColor: 'rgba(47,191,113,0.15)', color: '#2FBF71', border: '1px solid rgba(47,191,113,0.4)' }}
            >
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Verified supplier
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/50 bg-amber-200/10 px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-wide text-amber-200">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" /> Supplier unconfirmed
            </span>
          )}
          {isMock ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/50 bg-amber-200/10 px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-wide text-amber-200">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" /> MOCK listing
            </span>
          ) : null}
        </div>
      </header>

      {/* Hero image block */}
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
        ) : null}
      </div>

      {isMock ? (
        <p className="mt-4 rounded-md border border-amber-200/40 bg-amber-200/10 px-3 py-2 text-[0.7rem] leading-relaxed text-amber-100">
          <strong>Demonstration listing.</strong> Every factual claim on this
          page is seller-declared or seeded for layout testing. Do not treat
          capacity, workforce, certifications, address or classification as
          verified. A verified supplier identity badge above does not confer
          authenticity on the listing itself.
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
          {CLASS_LABEL[factory.classification.declared]}{' '}
          <span className="font-normal text-brand-cream/70">
            — {CLASS_STATUS_LABEL[factory.classification.status]}
          </span>
        </p>
        <p className="mt-2 text-[0.72rem] leading-relaxed text-brand-cream/70">
          {factory.classification.note}
        </p>
      </section>

      {/* Manufacturing categories & products */}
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

      {/* Enquiry CTA — always visible but explicitly labelled as demo */}
      <section className="mt-6 rounded-xl border border-brand-gold/30 bg-brand-gold/5 p-4">
        <p className="text-sm font-bold text-brand-cream">
          Want to enquire about a factory?
        </p>
        <p className="mt-1 text-[0.72rem] leading-relaxed text-brand-cream/70">
          In the live marketplace the button below opens a guided enquiry
          form. On MOCK listings it is disabled so a demonstration never
          triggers a real supplier contact.
        </p>
        <button
          type="button"
          disabled
          className="mt-3 inline-flex cursor-not-allowed items-center gap-2 rounded-md border border-brand-gold/50 bg-brand-gold/20 px-4 py-2 text-xs font-bold uppercase tracking-wide text-brand-gold opacity-70"
        >
          Enquiry disabled on MOCK listing
        </button>
      </section>
    </article>
  );
}

const CLASS_LABEL: Record<ImMockFactory['classification']['declared'], string> = {
  manufacturer: 'Manufacturer',
  factory: 'Factory',
  contract_manufacturer: 'Contract manufacturer',
  trading_company: 'Trading company',
};

const CLASS_STATUS_LABEL: Record<ImMockFactory['classification']['status'], string> = {
  declared_unverified: 'Seller-declared, not yet verified',
  evidence_submitted: 'Evidence submitted, under review',
  classification_verified: 'Independently verified',
};

const BASIS_LABEL: Record<ImMockFactory['certifications']['basis'], string> = {
  prototype_mock: 'Prototype mock',
  seller_declared: 'Seller-declared',
  independently_verified: 'Independently verified',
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
        {value ?? <span className="italic text-brand-cream/60">Not declared</span>}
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
