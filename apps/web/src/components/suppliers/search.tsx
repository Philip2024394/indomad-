'use client';

import { useId, useState } from 'react';
import { Search, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Supplier discovery and search (brief §3).
 *
 * This is a DESIGN CONCEPT ONLY — controls submit no query. The brief is
 * explicit: "Do not invent search results or supplier records. If the supplier
 * database is not yet populated, show a clear empty state or an illustrative,
 * explicitly labelled demonstration layout."
 *
 * Controls are rendered so buyers can see the shape of future functionality,
 * and submitting surfaces an empty-state panel directing the visitor to the
 * enquiry route.
 */
const CATEGORIES = [
  'All categories',
  'Clothing & Textiles',
  'Furniture & Woodwork',
  'Handicrafts & Gifts',
  'Food & Agriculture',
  'Industrial & Engineering',
  'Beauty & Personal Care',
  'Building Materials',
  'Packaging',
  'Footwear & Leather',
  'Homewares',
  'Electronics',
] as const;

const SUPPLIER_TYPES = [
  'All suppliers',
  'Manufacturer',
  'Factory',
  'Workshop',
  'Wholesaler',
  'Trading company',
] as const;

const PROVINCES = [
  'Any province',
  'Bali',
  'Banten',
  'Central Java',
  'DI Yogyakarta',
  'DKI Jakarta',
  'East Java',
  'North Sumatra',
  'South Sulawesi',
  'West Java',
] as const;

const MOQS = [
  'Any MOQ',
  'Small quantities welcome',
  'Up to 100 units',
  '100 – 500 units',
  '500 – 1,000 units',
  '1,000+ units',
] as const;

type Capability = 'custom' | 'samples' | 'export' | 'privateLabel';

const CAPABILITIES: ReadonlyArray<{ id: Capability; label: string }> = [
  { id: 'custom', label: 'Custom manufacturing' },
  { id: 'samples', label: 'Samples available' },
  { id: 'export', label: 'Export experience' },
  { id: 'privateLabel', label: 'Private label' },
];

export function SupplierSearch() {
  const headingId = useId();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [supplierType, setSupplierType] = useState<string>(SUPPLIER_TYPES[0]);
  const [province, setProvince] = useState<string>(PROVINCES[0]);
  const [moq, setMoq] = useState<string>(MOQS[0]);
  const [caps, setCaps] = useState<Record<Capability, boolean>>({
    custom: false,
    samples: false,
    export: false,
    privateLabel: false,
  });
  const [searched, setSearched] = useState(false);

  function toggleCap(id: Capability) {
    setCaps((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <section
      id="supplier-search"
      aria-labelledby={headingId}
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Supplier search
      </p>
      <h2 id={headingId} className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Find suppliers by product or capability.
      </h2>
      <p className="mt-2 text-sm text-neutral-300">
        Design concept only. The supplier database is being built and no
        results are fabricated. Submit an enquiry below and the IndonesianMade
        team will respond with suitable options against your brief.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearched(true);
        }}
        className="mt-6 rounded-2xl border border-brand-card-border bg-brand-card-dark p-5 shadow-xl sm:p-6"
      >
        {/* Primary query */}
        <label className="block">
          <span className="sr-only">Product or service</span>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-gold"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Product or service — e.g. rattan garden furniture"
              maxLength={200}
              className="w-full rounded-full border border-brand-card-border bg-brand-card-input py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-neutral-500 focus:border-brand-gold focus:outline-none"
            />
          </div>
        </label>

        {/* Filters */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SelectField
            label="Product category"
            value={category}
            onChange={setCategory}
            options={CATEGORIES}
          />
          <SelectField
            label="Supplier type"
            value={supplierType}
            onChange={setSupplierType}
            options={SUPPLIER_TYPES}
          />
          <SelectField
            label="Province or location"
            value={province}
            onChange={setProvince}
            options={PROVINCES}
          />
          <SelectField
            label="Minimum order quantity"
            value={moq}
            onChange={setMoq}
            options={MOQS}
          />
        </div>

        {/* Capability chips */}
        <fieldset className="mt-4">
          <legend className="text-[0.65rem] font-semibold uppercase tracking-wide text-neutral-300">
            Capabilities
          </legend>
          <ul className="mt-2 flex flex-wrap gap-2">
            {CAPABILITIES.map(({ id, label }) => {
              const active = caps[id];
              return (
                <li key={id}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={active}
                    onClick={() => toggleCap(id)}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-[0.7rem] font-semibold transition',
                      active
                        ? 'border-brand-gold bg-brand-gold/15 text-brand-gold'
                        : 'border-brand-card-border bg-brand-card-input text-neutral-300 hover:border-brand-gold/60',
                    )}
                  >
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        </fieldset>

        <button
          type="submit"
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-gold px-4 py-3 text-sm font-bold uppercase tracking-wide text-brand-navy transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-brand-card-dark sm:w-auto sm:px-6"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          Search suppliers
        </button>
      </form>

      {/* Empty-state / demonstration panel */}
      <div
        role="status"
        aria-live="polite"
        className="mt-5 rounded-xl border border-brand-gold/30 bg-brand-gold/5 p-4 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-gold/20 text-brand-gold ring-1 ring-brand-gold/40">
            <Info className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-white">
              {searched
                ? 'The live supplier directory is still being built.'
                : 'How supplier results will appear.'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-200 sm:text-sm">
              Matching suppliers are not displayed here because no supplier
              records have been published. Submit an enquiry on the{' '}
              <a href="/services#enquiry" className="font-semibold text-brand-gold underline">
                Services page
              </a>{' '}
              and the IndonesianMade team will manually identify suitable
              Indonesian suppliers against your brief. Example supplier profiles
              below illustrate the format only.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: ReadonlyArray<string>;
}) {
  return (
    <label className="block">
      <span className="text-[0.65rem] font-semibold uppercase tracking-wide text-neutral-300">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-white focus:border-brand-gold focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt} value={opt} className="bg-brand-card-dark text-white">
            {opt}
          </option>
        ))}
      </select>
    </label>
  );
}
