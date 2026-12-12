'use client';

import Link from 'next/link';
import { ArrowLeft, CheckCircle2, AlertTriangle, MapPin } from 'lucide-react';
import type { ImMockProperty } from '@/lib/im-property/types';
import { formatPrice } from '@/lib/im-cart/format-price';

const TYPE_LABEL: Record<ImMockProperty['property_type'], string> = {
  land: 'Land',
  residential: 'Residential',
  commercial: 'Commercial',
  industrial: 'Industrial',
  hotel: 'Hotel',
  villa: 'Villa',
  warehouse: 'Warehouse',
  mixed_use: 'Mixed-use',
};

const OWNERSHIP_LABEL: Record<ImMockProperty['ownership_evidence'], string> = {
  not_submitted: 'Not submitted',
  declared_unverified: 'Seller-declared, not yet verified',
  authority_to_market_submitted: 'Authority-to-market submitted, under review',
  independently_verified: 'Independently verified',
};

const PRICE_BASIS_LABEL: Record<ImMockProperty['asking_price']['basis'], string> = {
  prototype_mock: 'Prototype mock',
  indicative_reference: 'Indicative reference',
  seller_confirmed: 'Seller-confirmed',
};

export function PropertyDetailClient({ property }: { property: ImMockProperty }) {
  const verifiedSupplier = property.supplier.verified === true;
  const isMock = property.is_mock;
  const price = property.asking_price;
  const priceLocale: 'en' | 'id' = price.currency === 'IDR' ? 'id' : 'en';
  const priceLabel =
    price.minor != null
      ? formatPrice({
          priceMinor: price.minor,
          currency: price.currency === 'USD' ? 'GBP' : price.currency,
          locale: priceLocale,
        })
      : 'Price on application';

  return (
    <article className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
      <Link
        href="/property"
        className="inline-flex items-center gap-1 text-[0.72rem] font-semibold text-brand-gold hover:text-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold rounded"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Back to property
      </Link>

      <header className="mt-4">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          {TYPE_LABEL[property.property_type]} · Property listing
        </p>
        <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
          {property.name}
        </h1>
        <p className="mt-2 inline-flex items-center gap-1 text-[0.72rem] text-brand-cream/70">
          <MapPin className="h-3 w-3" aria-hidden="true" />
          {property.location.city} · {property.location.region} ·{' '}
          {property.location.country}
        </p>
        <p className="mt-1 text-[0.72rem] text-brand-cream/60">
          {property.location.locality_note}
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

      <div
        className="mt-5 overflow-hidden rounded-xl bg-brand-card-dark"
        style={{ aspectRatio: '16 / 9' }}
      >
        {property.image_urls[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={property.image_urls[0]}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : null}
      </div>

      {isMock ? (
        <p className="mt-4 rounded-md border border-amber-200/40 bg-amber-200/10 px-3 py-2 text-[0.7rem] leading-relaxed text-amber-100">
          <strong>Demonstration listing.</strong> Every factual claim on this
          page is seller-declared or seeded for layout testing. Do not treat
          land size, building size, asking price, permitted use or ownership
          as verified. A verified supplier identity badge above does not
          confer authenticity on the listing itself.
        </p>
      ) : null}

      {/* Price */}
      <section className="mt-6 rounded-xl border border-brand-gold/40 bg-brand-gold/5 p-4">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Asking price
        </p>
        <p className="mt-1 text-2xl font-bold text-brand-gold">{priceLabel}</p>
        <p className="mt-1 text-[0.68rem] italic leading-relaxed text-brand-cream/70">
          Basis: <strong>{PRICE_BASIS_LABEL[price.basis]}</strong>. {price.note}
        </p>
      </section>

      {/* Long description */}
      <section className="mt-6">
        <p className="text-sm leading-relaxed text-brand-cream/80">
          {property.long_description}
        </p>
      </section>

      {/* Land / building */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <SizeTile
          label="Land area"
          value={property.land_area_m2.value != null ? `${property.land_area_m2.value.toLocaleString()} m²` : null}
          basis={property.land_area_m2.basis}
          note={property.land_area_m2.note}
        />
        <SizeTile
          label="Building area"
          value={property.building_area_m2.value != null ? `${property.building_area_m2.value.toLocaleString()} m²` : null}
          basis={property.building_area_m2.basis}
          note={property.building_area_m2.note}
        />
      </section>

      {/* Permitted use */}
      <section className="mt-4 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-4">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Permitted use
        </p>
        <p className="mt-1 text-sm text-brand-cream">
          {property.permitted_use.value ?? (
            <span className="italic text-brand-cream/60">Not declared</span>
          )}
        </p>
        <p className="mt-2 text-[0.68rem] italic leading-relaxed text-brand-cream/70">
          {property.permitted_use.note}
        </p>
      </section>

      {/* Ownership evidence */}
      <section className="mt-4 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-4">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Ownership / authority-to-market
        </p>
        <p className="mt-1 text-sm font-bold text-brand-cream">
          {OWNERSHIP_LABEL[property.ownership_evidence]}
        </p>
        <p className="mt-2 text-[0.68rem] italic leading-relaxed text-brand-cream/70">
          A live property listing may only be published when ownership or
          authority-to-market evidence has been reviewed by IndoniseaMade
          (document type, date and reviewer logged).
        </p>
      </section>

      {/* Features */}
      <section className="mt-4 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-4">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Features
        </p>
        <ul className="mt-2 space-y-1 text-sm text-brand-cream/80">
          {property.features.map((f) => (
            <li key={f}>• {f}</li>
          ))}
        </ul>
      </section>

      {/* Enquiry CTA (disabled for MOCK) */}
      <section className="mt-6 rounded-xl border border-brand-gold/30 bg-brand-gold/5 p-4">
        <p className="text-sm font-bold text-brand-cream">
          Interested in this property?
        </p>
        <p className="mt-1 text-[0.72rem] leading-relaxed text-brand-cream/70">
          In the live marketplace the button below opens a guided enquiry
          form. On MOCK listings it is disabled so a demonstration never
          triggers a real seller contact.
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

const SIZE_BASIS_LABEL: Record<
  Exclude<ImMockProperty['land_area_m2']['basis'], 'not_declared'>,
  string
> = {
  prototype_mock: 'Prototype mock',
  seller_declared: 'Seller-declared',
  independently_verified: 'Independently verified',
};

function SizeTile({
  label,
  value,
  basis,
  note,
}: {
  label: string;
  value: string | null;
  basis: ImMockProperty['land_area_m2']['basis'];
  note: string;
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
          : `Basis: ${SIZE_BASIS_LABEL[basis]}.`}
        {note ? ` ${note}` : ''}
      </p>
    </div>
  );
}
