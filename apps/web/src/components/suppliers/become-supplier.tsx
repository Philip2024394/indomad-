'use client';

import { useId, useState, type FormEvent } from 'react';
import { ArrowRight, Loader2, Globe2, UserCircle2, FileCheck2, PackageSearch, ShoppingBag, Factory } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Become a Supplier (brief §6).
 *
 * Supplier registration form. POSTs to the dev-only /api/supplier-register
 * endpoint — nothing persists in this build. The brief requires we capture
 * enough shape that future integration slots in without rework, and that
 * the form never implies a guaranteed listing.
 */
const BENEFITS = [
  { Icon: Globe2, title: 'International buyer exposure', body: 'Present products and capabilities to buyers researching Indonesian suppliers.' },
  { Icon: UserCircle2, title: 'Professional supplier profile', body: 'A single structured profile covering company, capabilities and product range.' },
  { Icon: PackageSearch, title: 'Product catalogue presentation', body: 'Share products, specifications and photographs that buyers can review.' },
  { Icon: ShoppingBag, title: 'Buyer enquiries', body: 'Receive enquiries routed through IndonesianMade against your declared capabilities.' },
  { Icon: FileCheck2, title: 'Custom sourcing opportunities', body: 'Be considered when buyers submit custom specifications relevant to your category.' },
  { Icon: Factory, title: 'Wholesale and manufacturing orders', body: 'Opportunities for wholesale and contract manufacturing where capacity allows.' },
] as const;

const CATEGORIES = [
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
  'Other',
] as const;

const SUPPLIER_TYPES = [
  'Manufacturer',
  'Factory',
  'Workshop',
  'Wholesaler',
  'Trading company',
] as const;

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'ok'; registrationId: string }
  | { kind: 'error'; message: string };

export function BecomeSupplier() {
  const headingId = useId();
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [province, setProvince] = useState('');
  const [city, setCity] = useState('');
  const [supplierType, setSupplierType] = useState<string>(SUPPLIER_TYPES[0]);
  const [categories, setCategories] = useState<Set<string>>(new Set());
  const [products, setProducts] = useState('');
  const [capabilities, setCapabilities] = useState('');
  const [moq, setMoq] = useState('');
  const [capacity, setCapacity] = useState('');
  const [custom, setCustom] = useState(false);
  const [privateLabel, setPrivateLabel] = useState(false);
  const [samples, setSamples] = useState(false);
  const [exportExperience, setExportExperience] = useState(false);
  const [documents, setDocuments] = useState('');
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });

  function toggleCategory(value: string) {
    setCategories((prev) => {
      const next = new Set(prev);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return next;
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.kind === 'submitting') return;
    setState({ kind: 'submitting' });
    try {
      const res = await fetch('/api/supplier-register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          companyName,
          contactName,
          email,
          phone,
          province,
          city,
          supplierType,
          categories: Array.from(categories),
          products,
          capabilities,
          moq,
          capacity,
          flags: { custom, privateLabel, samples, exportExperience },
          documentsNote: documents,
        }),
      });
      if (!res.ok) throw new Error(`Unexpected status ${res.status}`);
      const data = (await res.json()) as { registrationId: string };
      setState({ kind: 'ok', registrationId: data.registrationId });
    } catch (err) {
      setState({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Submission failed',
      });
    }
  }

  return (
    <section
      id="become-supplier"
      aria-labelledby={headingId}
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <div className="rounded-2xl border border-brand-gold/40 bg-gradient-to-br from-brand-gold/15 via-brand-card-dark to-brand-card-dark p-6 shadow-xl sm:p-8">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
          Indonesian suppliers
        </p>
        <h2 id={headingId} className="mt-2 text-2xl font-bold text-white sm:text-3xl">
          Take Your Products to International Markets.
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-200 sm:text-base">
          Are you an Indonesian manufacturer, workshop, producer or wholesaler?
          IndonesianMade provides an opportunity to present your products and
          capabilities to international buyers.
        </p>

        <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map(({ Icon, title, body }) => (
            <li
              key={title}
              className="rounded-xl border border-brand-card-border bg-brand-card-dark/80 p-4"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-sm font-bold text-white">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-neutral-300">{body}</p>
            </li>
          ))}
        </ul>

        <form onSubmit={onSubmit} className="mt-8 space-y-5" aria-label="Supplier registration form">
          <h3 className="text-sm font-bold uppercase tracking-wide text-brand-gold">
            Register as a Supplier
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField label="Company name *" value={companyName} onChange={setCompanyName} required maxLength={200} />
            <TextField label="Business contact *" value={contactName} onChange={setContactName} required maxLength={120} />
            <TextField label="Email *" value={email} onChange={setEmail} required maxLength={200} type="email" />
            <TextField label="Phone" value={phone} onChange={setPhone} maxLength={40} type="tel" />
            <TextField label="Province *" value={province} onChange={setProvince} required maxLength={80} placeholder="e.g. Central Java" />
            <TextField label="City or regency" value={city} onChange={setCity} maxLength={80} placeholder="e.g. Jepara" />
            <SelectField
              label="Supplier type *"
              value={supplierType}
              onChange={setSupplierType}
              options={SUPPLIER_TYPES}
              className="sm:col-span-2"
            />
          </div>

          <fieldset>
            <legend className="text-[0.65rem] font-semibold uppercase tracking-wide text-neutral-300">
              Product categories *
            </legend>
            <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CATEGORIES.map((c) => {
                const active = categories.has(c);
                return (
                  <li key={c}>
                    <label
                      className={cn(
                        'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition',
                        active
                          ? 'border-brand-gold bg-brand-gold/10 text-brand-gold'
                          : 'border-brand-card-border bg-brand-card-input text-white hover:border-brand-gold/60',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleCategory(c)}
                        className="h-4 w-4 flex-none accent-brand-gold"
                      />
                      <span>{c}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>

          <TextArea
            label="Products you make or supply *"
            value={products}
            onChange={setProducts}
            required
            maxLength={1000}
            placeholder="e.g. Solid-teak garden furniture, indoor rattan chairs, upholstered sofas."
          />
          <TextArea
            label="Manufacturing or supply capabilities"
            value={capabilities}
            onChange={setCapabilities}
            maxLength={1000}
            placeholder="Describe your workshop, machinery, materials and the kind of work your business is set up for."
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              label="Typical MOQ"
              value={moq}
              onChange={setMoq}
              maxLength={120}
              placeholder="e.g. 50 units, 1 x 20ft container"
            />
            <TextField
              label="Estimated monthly production capacity"
              value={capacity}
              onChange={setCapacity}
              maxLength={120}
              placeholder="e.g. 400 units / month"
            />
          </div>

          <fieldset>
            <legend className="text-[0.65rem] font-semibold uppercase tracking-wide text-neutral-300">
              Capabilities
            </legend>
            <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { id: 'custom', label: 'Custom production', checked: custom, setter: setCustom },
                { id: 'private', label: 'Private label', checked: privateLabel, setter: setPrivateLabel },
                { id: 'samples', label: 'Samples available', checked: samples, setter: setSamples },
                { id: 'export', label: 'Export experience', checked: exportExperience, setter: setExportExperience },
              ].map((cap) => (
                <li key={cap.id}>
                  <label
                    className={cn(
                      'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs transition',
                      cap.checked
                        ? 'border-brand-gold bg-brand-gold/10 text-brand-gold'
                        : 'border-brand-card-border bg-brand-card-input text-white hover:border-brand-gold/60',
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={cap.checked}
                      onChange={() => cap.setter(!cap.checked)}
                      className="h-4 w-4 flex-none accent-brand-gold"
                    />
                    <span>{cap.label}</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>

          <TextArea
            label="Business documentation you can share later"
            value={documents}
            onChange={setDocuments}
            maxLength={500}
            placeholder="e.g. company registration (NIB), export licence, certifications, factory photographs. Do not attach documents yet — IndonesianMade will request them during review."
          />

          <button
            type="submit"
            disabled={state.kind === 'submitting'}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-full bg-brand-gold px-4 py-3 text-sm font-bold uppercase tracking-wide text-brand-navy transition',
              'hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-brand-card-dark',
              'disabled:cursor-not-allowed disabled:opacity-60',
            )}
          >
            {state.kind === 'submitting' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Submitting
              </>
            ) : (
              <>
                Register as a Supplier
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>

          <p className="text-center text-[0.65rem] italic text-neutral-400">
            Registering does not guarantee a published profile, an order or
            verification status. Submitted information is reviewed before
            anything is published.
          </p>
        </form>

        {state.kind === 'ok' ? (
          <p role="status" className="mt-4 rounded-md bg-brand-gold/10 px-3 py-2 text-xs text-brand-gold">
            Registration received (dev stub). Reference: <code>{state.registrationId}</code>
          </p>
        ) : null}
        {state.kind === 'error' ? (
          <p role="alert" className="mt-4 rounded-md bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {state.message}
          </p>
        ) : null}
      </div>
    </section>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  required,
  maxLength,
  type = 'text',
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
  type?: string;
  className?: string;
}) {
  return (
    <label className={cn('block', className)}>
      <span className="text-xs font-semibold text-neutral-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        maxLength={maxLength}
        className="mt-1 w-full rounded-lg border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:border-brand-gold focus:outline-none"
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  placeholder,
  required,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-neutral-300">{label}</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        maxLength={maxLength}
        rows={3}
        className="mt-1 w-full rounded-lg border border-brand-card-border bg-brand-card-input p-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-brand-gold focus:outline-none"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: ReadonlyArray<string>;
  className?: string;
}) {
  return (
    <label className={cn('block', className)}>
      <span className="text-xs font-semibold text-neutral-300">{label}</span>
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
