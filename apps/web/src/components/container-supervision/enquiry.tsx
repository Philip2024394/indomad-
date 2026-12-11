'use client';

import { useId, useState, type FormEvent } from 'react';
import { ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Container-supervision enquiry form.
 *
 * Posts to the dev-only /api/supervision-enquiry-submit endpoint. Submission
 * does not create a booking, reserve an inspector or confirm a date — it
 * creates an enquiry for IndonesianMade to respond to.
 */
const SCOPE_OPTIONS = [
  'Single container, one working day',
  'Single container, multiple working days',
  'Multi-container production run',
  'Pre-shipment inspection (no loading)',
  'Not sure \u2014 advise',
] as const;

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'ok'; enquiryId: string }
  | { kind: 'error'; message: string };

export function SupervisionEnquiry() {
  const headingId = useId();

  const [productDescription, setProductDescription] = useState('');
  const [supplierLocation, setSupplierLocation] = useState('');
  const [loadingLocation, setLoadingLocation] = useState('');
  const [island, setIsland] = useState('');
  const [scope, setScope] = useState<string>(SCOPE_OPTIONS[0]);
  const [containerType, setContainerType] = useState('');
  const [quantity, setQuantity] = useState('');
  const [loadingDate, setLoadingDate] = useState('');
  const [specification, setSpecification] = useState('');
  const [acceptanceCriteria, setAcceptanceCriteria] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.kind === 'submitting') return;
    setState({ kind: 'submitting' });
    try {
      const res = await fetch('/api/supervision-enquiry-submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          productDescription,
          supplierLocation,
          loadingLocation,
          island,
          scope,
          containerType,
          quantity,
          loadingDate,
          specification,
          acceptanceCriteria,
          businessName,
          contactName,
          email,
          phone,
        }),
      });
      if (!res.ok) throw new Error(`Unexpected status ${res.status}`);
      const data = (await res.json()) as { enquiryId: string };
      setState({ kind: 'ok', enquiryId: data.enquiryId });
    } catch (err) {
      setState({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Submission failed',
      });
    }
  }

  return (
    <section
      id="supervision-enquiry"
      aria-labelledby={headingId}
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Supervision enquiry
      </p>
      <h2 id={headingId} className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Request a Container Supervision.
      </h2>
      <p className="mt-2 max-w-3xl text-sm text-neutral-300">
        Share the shipment details below. We will respond with confirmation
        of availability, scope and &mdash; for assignments outside the Bali
        area &mdash; any additional travel arrangements for your approval.
        Submitting this form is not a booking.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextField
            label="Product description *"
            value={productDescription}
            onChange={setProductDescription}
            placeholder="e.g. Rattan garden furniture, flat-packed"
            required
            maxLength={500}
            className="sm:col-span-2"
          />
          <TextField
            label="Supplier name or city *"
            value={supplierLocation}
            onChange={setSupplierLocation}
            placeholder="e.g. PT Example / Denpasar"
            required
            maxLength={160}
          />
          <TextField
            label="Loading location (factory, warehouse or yard) *"
            value={loadingLocation}
            onChange={setLoadingLocation}
            placeholder="Where the container will be stuffed"
            required
            maxLength={200}
          />
          <TextField
            label="Island or province *"
            value={island}
            onChange={setIsland}
            placeholder="e.g. Bali, Java, Sumatra"
            required
            maxLength={80}
          />
          <SelectField
            label="Scope *"
            value={scope}
            onChange={setScope}
            options={SCOPE_OPTIONS}
            required
          />
          <TextField
            label="Container type"
            value={containerType}
            onChange={setContainerType}
            placeholder="e.g. 20ft dry, 40ft HC, LCL"
            maxLength={80}
          />
          <TextField
            label="Approximate quantity"
            value={quantity}
            onChange={setQuantity}
            placeholder="e.g. 1,200 units in 300 cartons"
            maxLength={120}
          />
          <TextField
            label="Target loading date"
            value={loadingDate}
            onChange={setLoadingDate}
            placeholder="e.g. 18 March 2026"
            maxLength={80}
          />
          <TextField
            label="Business name"
            value={businessName}
            onChange={setBusinessName}
            placeholder="Your business"
            maxLength={160}
          />
          <TextField
            label="Contact name *"
            value={contactName}
            onChange={setContactName}
            placeholder="Your name"
            required
            maxLength={120}
          />
          <TextField
            label="Email *"
            value={email}
            onChange={setEmail}
            placeholder="you@example.com"
            required
            maxLength={200}
            type="email"
          />
          <TextField
            label="Phone"
            value={phone}
            onChange={setPhone}
            placeholder="Optional, including country code"
            maxLength={40}
            type="tel"
          />
        </div>

        <TextareaField
          label="Specification and PO reference"
          value={specification}
          onChange={setSpecification}
          rows={3}
          maxLength={1000}
          placeholder="Attach PO reference, link to specification, or paste the key requirements the inspector should verify."
        />
        <TextareaField
          label="Acceptance criteria and known risks"
          value={acceptanceCriteria}
          onChange={setAcceptanceCriteria}
          rows={3}
          maxLength={1000}
          placeholder="e.g. Tolerances, colour matching, packaging tests, previous shipment issues to re-check."
        />

        <p className="rounded-md border border-brand-card-border bg-brand-card-input/60 px-3 py-2 text-[0.72rem] italic text-neutral-300">
          IndonesianMade uses this information only to prepare a response.
          Attendance, travel and inspector allocation are not confirmed
          until we reply in writing.
        </p>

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
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Submit supervision enquiry
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      {state.kind === 'ok' ? (
        <p role="status" className="mt-4 rounded-md bg-brand-gold/10 px-3 py-2 text-xs text-brand-gold">
          Supervision enquiry received (dev stub). Reference:{' '}
          <code>{state.enquiryId}</code>
        </p>
      ) : null}
      {state.kind === 'error' ? (
        <p role="alert" className="mt-4 rounded-md bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {state.message}
        </p>
      ) : null}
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

function SelectField({
  label,
  value,
  onChange,
  options,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: ReadonlyArray<string>;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-neutral-300">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="mt-1 w-full rounded-lg border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-white focus:border-brand-gold focus:outline-none"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextareaField({
  label,
  value,
  onChange,
  rows,
  maxLength,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows: number;
  maxLength: number;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-neutral-300">{label}</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        className="mt-1 w-full rounded-lg border border-brand-card-border bg-brand-card-input p-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-brand-gold focus:outline-none"
      />
    </label>
  );
}
