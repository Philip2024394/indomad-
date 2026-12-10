'use client';

import { useId, useState, type FormEvent } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Service-selection + enquiry form (brief §5).
 *
 * The "What do you need help with?" checkbox grid feeds the enquiry — selected
 * services are posted to the dev-only /api/services-enquiry-submit endpoint.
 * Nothing persists. Language deliberately avoids implying a confirmed order
 * or guaranteed quotation.
 */
const SERVICE_OPTIONS = [
  'Find a supplier',
  'Source a specific product',
  'Manufacture a custom product',
  'Obtain samples',
  'Inspect product quality',
  'Arrange packaging',
  'Prepare export documents',
  'Arrange freight',
  'Consolidate products from multiple suppliers',
  'Manage the complete sourcing journey',
] as const;

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'ok'; enquiryId: string }
  | { kind: 'error'; message: string };

export function ServicesEnquiry() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [product, setProduct] = useState('');
  const [quantity, setQuantity] = useState('');
  const [destination, setDestination] = useState('');
  const [timeframe, setTimeframe] = useState('');
  const [contactName, setContactName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [additional, setAdditional] = useState('');
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });
  const headingId = useId();

  function toggleService(option: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(option)) next.delete(option);
      else next.add(option);
      return next;
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.kind === 'submitting') return;
    setState({ kind: 'submitting' });
    try {
      const res = await fetch('/api/services-enquiry-submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          services: Array.from(selected),
          product,
          quantity,
          destination,
          timeframe,
          businessName,
          contactName,
          email,
          phone,
          additional,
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
      id="enquiry"
      aria-labelledby={headingId}
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Service selection &amp; enquiry
      </p>
      <h2 id={headingId} className="mt-2 text-xl font-bold text-white sm:text-2xl">
        What do you need help with?
      </h2>
      <p className="mt-2 text-sm text-neutral-300">
        Pick one service, several, or let us coordinate the whole journey. Submitting an enquiry
        does not create an order, a reservation or a guaranteed quotation.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-5">
        {/* Service multi-select */}
        <fieldset>
          <legend className="sr-only">Services needed</legend>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SERVICE_OPTIONS.map((option) => {
              const active = selected.has(option);
              return (
                <li key={option}>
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
                      onChange={() => toggleService(option)}
                      className="h-4 w-4 flex-none accent-brand-gold"
                    />
                    <span>{option}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>

        {/* Enquiry details */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextField
            label="Product name or description *"
            value={product}
            onChange={setProduct}
            placeholder="e.g. Rattan garden chairs, 200 units"
            required
            maxLength={500}
            className="sm:col-span-2"
          />
          <TextField
            label="Estimated quantity"
            value={quantity}
            onChange={setQuantity}
            placeholder="e.g. 200 units or 2 x 20ft container"
            maxLength={80}
          />
          <TextField
            label="Destination country"
            value={destination}
            onChange={setDestination}
            placeholder="e.g. United Kingdom"
            maxLength={80}
          />
          <TextField
            label="Required delivery timeframe"
            value={timeframe}
            onChange={setTimeframe}
            placeholder="e.g. within 10 weeks"
            maxLength={80}
          />
          <TextField
            label="Business name"
            value={businessName}
            onChange={setBusinessName}
            placeholder="Your business"
            maxLength={120}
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
            placeholder="Optional"
            maxLength={40}
            type="tel"
          />
        </div>

        <label className="block">
          <span className="text-xs font-semibold text-neutral-300">Additional requirements</span>
          <textarea
            value={additional}
            onChange={(e) => setAdditional(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Materials, finishes, packaging, compliance or anything else we should know."
            className="mt-1 w-full rounded-lg border border-brand-card-border bg-brand-card-input p-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-brand-gold focus:outline-none"
          />
        </label>

        {/* Submit */}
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
              Submit enquiry
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>

        <p className="text-center text-[0.65rem] italic text-neutral-400">
          Selected services and your enquiry are reviewed before any supplier is contacted.
          Nothing is committed until you approve a quotation and specification.
        </p>
      </form>

      {state.kind === 'ok' ? (
        <p role="status" className="mt-4 rounded-md bg-brand-gold/10 px-3 py-2 text-xs text-brand-gold">
          Enquiry received (dev stub). Reference: <code>{state.enquiryId}</code>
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
