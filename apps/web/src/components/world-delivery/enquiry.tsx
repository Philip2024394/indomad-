'use client';

import { useId, useState, type FormEvent } from 'react';
import { ArrowRight, Loader2, PackageSearch } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Delivery enquiry form (brief §10).
 *
 * Collects enough to coordinate a suitable provider quote without pretending
 * to BE the quote. All mentions of price, transit time and routing are
 * framed as inputs for a provider-sourced estimate, never as commitments.
 * Posts to the dev-only /api/delivery-enquiry-submit endpoint; nothing
 * persists.
 */
const SHIPPING_METHODS = [
  'Postal / small parcel',
  'International courier',
  'Air freight',
  'Sea freight \u2014 LCL',
  'Sea freight \u2014 FCL',
  'Not sure \u2014 advise',
] as const;

const CONSIGNMENT_TYPES = [
  'Sample',
  'Small parcel',
  'Pallet(s)',
  'LCL container share',
  '20ft container',
  '40ft container',
] as const;

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'ok'; enquiryId: string }
  | { kind: 'error'; message: string };

export function DeliveryEnquiry() {
  const headingId = useId();

  const [productDescription, setProductDescription] = useState('');
  const [supplierLocation, setSupplierLocation] = useState('');
  const [destinationCountry, setDestinationCountry] = useState('');
  const [destinationPostcode, setDestinationPostcode] = useState('');
  const [consignmentType, setConsignmentType] = useState<string>(CONSIGNMENT_TYPES[0]);
  const [quantity, setQuantity] = useState('');
  const [weight, setWeight] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [palletContainer, setPalletContainer] = useState('');
  const [declaredValue, setDeclaredValue] = useState('');
  const [preferredMethod, setPreferredMethod] = useState<string>(SHIPPING_METHODS[5]);
  const [timeframe, setTimeframe] = useState('');
  const [special, setSpecial] = useState('');
  const [contactName, setContactName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.kind === 'submitting') return;
    setState({ kind: 'submitting' });
    try {
      const res = await fetch('/api/delivery-enquiry-submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          productDescription,
          supplierLocation,
          destinationCountry,
          destinationPostcode,
          consignmentType,
          quantity,
          weight,
          dimensions,
          palletContainer,
          declaredValue,
          preferredMethod,
          timeframe,
          special,
          businessName,
          contactName,
          email,
          phone,
          notes,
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
      id="delivery-enquiry"
      aria-labelledby={headingId}
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Delivery enquiry
      </p>
      <h2 id={headingId} className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Request Information on an International Delivery.
      </h2>
      <p className="mt-2 max-w-3xl text-sm text-neutral-300">
        Share the shipment details below and we will coordinate with suitable
        providers to understand the available options. Submitting this form
        does not create a booking, reserve capacity or confirm a price.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextField
            label="Product description *"
            value={productDescription}
            onChange={setProductDescription}
            placeholder="e.g. Rattan garden chairs, flat-packed"
            required
            maxLength={500}
            className="sm:col-span-2"
          />
          <TextField
            label="Supplier location in Indonesia *"
            value={supplierLocation}
            onChange={setSupplierLocation}
            placeholder="e.g. Jepara, Central Java"
            required
            maxLength={160}
          />
          <TextField
            label="Destination country *"
            value={destinationCountry}
            onChange={setDestinationCountry}
            placeholder="e.g. United Kingdom"
            required
            maxLength={80}
          />
          <TextField
            label="Destination postcode / area"
            value={destinationPostcode}
            onChange={setDestinationPostcode}
            placeholder="Helps estimate final-mile delivery"
            maxLength={40}
          />
          <SelectField
            label="Consignment type *"
            value={consignmentType}
            onChange={setConsignmentType}
            options={CONSIGNMENT_TYPES}
            required
          />
          <TextField
            label="Quantity"
            value={quantity}
            onChange={setQuantity}
            placeholder="e.g. 200 units or 1 pallet"
            maxLength={80}
          />
          <TextField
            label="Approximate weight"
            value={weight}
            onChange={setWeight}
            placeholder="e.g. 120 kg total"
            maxLength={80}
          />
          <TextField
            label="Approximate dimensions"
            value={dimensions}
            onChange={setDimensions}
            placeholder="e.g. 120 x 80 x 100 cm per carton"
            maxLength={160}
          />
          <TextField
            label="Pallet or container requirement"
            value={palletContainer}
            onChange={setPalletContainer}
            placeholder="e.g. 2 euro pallets, or 20ft dry container"
            maxLength={120}
          />
          <TextField
            label="Estimated commercial value of the goods"
            value={declaredValue}
            onChange={setDeclaredValue}
            placeholder="Used for freight insurance and customs valuation"
            maxLength={80}
          />
          <SelectField
            label="Preferred shipping method"
            value={preferredMethod}
            onChange={setPreferredMethod}
            options={SHIPPING_METHODS}
          />
          <TextField
            label="Required delivery timeframe"
            value={timeframe}
            onChange={setTimeframe}
            placeholder="e.g. within 6 weeks"
            maxLength={120}
          />
        </div>

        <TextareaField
          label="Any special characteristics"
          value={special}
          onChange={setSpecial}
          rows={2}
          maxLength={500}
          placeholder="Fragile, hazardous, temperature-sensitive, oversized, batteries, foodstuffs, etc."
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
          label="Additional notes"
          value={notes}
          onChange={setNotes}
          rows={3}
          maxLength={1000}
          placeholder="Known import requirements, preferred providers, destination warehouse details, or anything else we should consider."
        />

        <p className="rounded-md border border-brand-card-border bg-brand-card-input/60 px-3 py-2 text-[0.72rem] italic text-neutral-300">
          IndonesianMade uses this information only to coordinate a response.
          No booking, routing or price is confirmed until a suitable provider
          has quoted the specific shipment.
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
              <PackageSearch className="h-4 w-4" aria-hidden="true" />
              Submit delivery enquiry
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      {state.kind === 'ok' ? (
        <p role="status" className="mt-4 rounded-md bg-brand-gold/10 px-3 py-2 text-xs text-brand-gold">
          Delivery enquiry received (dev stub). Reference:{' '}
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
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: ReadonlyArray<string>;
  required?: boolean;
  className?: string;
}) {
  return (
    <label className={cn('block', className)}>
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
