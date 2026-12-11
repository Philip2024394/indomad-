'use client';

import { useId, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Loader2,
  Search,
  Boxes,
  Factory,
  ClipboardCheck,
  Container,
  Package,
  Plane,
  Warehouse,
  Hammer,
  HelpCircle,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { QuotationDirection } from './direction';

/**
 * Request a Quote &mdash; main interactive form.
 *
 * Combines:
 *  - 10 service-category selectors (checkboxes with description lists).
 *  - Contact details.
 *  - Product / project details.
 *  - Conditional container-inspection fields (shown only when the
 *    &ldquo;Container and cargo inspection&rdquo; service is selected).
 *
 * Posts to the dev-only `/api/quotation-submit` endpoint which returns
 * 503 in production so a production build cannot silently accept
 * enquiries before the backend is approved.
 */

type ServiceKey =
  | 'sourcing'
  | 'development'
  | 'factoryAssessment'
  | 'qualityInspection'
  | 'containerInspection'
  | 'packaging'
  | 'freight'
  | 'warehousing'
  | 'furniture'
  | 'other';

type ServiceDef = {
  key: ServiceKey;
  title: string;
  Icon: LucideIcon;
  points: ReadonlyArray<string>;
};

const SERVICES: ReadonlyArray<ServiceDef> = [
  {
    key: 'sourcing',
    title: 'Product sourcing and research',
    Icon: Search,
    points: [
      'Finding products and manufacturers in Indonesia.',
      'Supplier research and comparisons.',
      'Product availability and quotation enquiries.',
    ],
  },
  {
    key: 'development',
    title: 'Product development and samples',
    Icon: Boxes,
    points: [
      'Sample requests and purchasing coordination.',
      'Custom product development.',
      'OEM and private-label production.',
    ],
  },
  {
    key: 'factoryAssessment',
    title: 'Factory and supplier assessment',
    Icon: Factory,
    points: [
      'Factory capability assessments.',
      'Supplier verification and production enquiries.',
      'Manufacturing capability and capacity checks.',
    ],
  },
  {
    key: 'qualityInspection',
    title: 'Product quality inspection',
    Icon: ClipboardCheck,
    points: [
      'Product quality and workmanship checks.',
      'Materials, dimensions and specification checks.',
      'Packaging, labelling and quantity checks.',
      'Inspection reports and photographic evidence.',
    ],
  },
  {
    key: 'containerInspection',
    title: 'Container and cargo inspection',
    Icon: Container,
    points: [
      "Factory / dispatch inspection \u2014 checking goods at the supplier's premises before dispatch or loading.",
      'Arrival warehouse inspection \u2014 checking goods after arrival at our nominated warehouse.',
      'Quantity, condition, packaging and agreed specification checks.',
      'Photographic evidence and inspection reporting.',
    ],
  },
  {
    key: 'packaging',
    title: 'Packaging, branding and private label',
    Icon: Package,
    points: [
      'OEM packaging.',
      'Product branding and labelling.',
      'Custom packaging and presentation.',
    ],
  },
  {
    key: 'freight',
    title: 'Freight and export coordination',
    Icon: Plane,
    points: [
      'Air and sea freight arrangements.',
      'Export documentation assistance.',
      'Cargo consolidation and shipment coordination.',
    ],
  },
  {
    key: 'warehousing',
    title: 'Warehousing and dispatch',
    Icon: Warehouse,
    points: [
      'Warehouse receiving and storage coordination.',
      'Cargo handling and consolidation.',
      'Packing and onward dispatch.',
    ],
  },
  {
    key: 'furniture',
    title: 'Furniture, joinery and custom manufacturing',
    Icon: Hammer,
    points: [
      'Furniture and joinery sourcing.',
      'Drawings, specifications and custom production.',
      'Material and finish requirements.',
    ],
  },
  {
    key: 'other',
    title: 'Something else',
    Icon: HelpCircle,
    points: [
      'Tell us about another product, service or project you have in mind.',
    ],
  },
];

const ORDER_TYPE_OPTIONS = [
  'Sample',
  'Small order',
  'Regular production',
  'Container shipment',
  'Not sure \u2014 advise',
] as const;

const PREFERRED_CONTACT_OPTIONS = [
  'Email',
  'Telephone',
  'WhatsApp',
] as const;

const INSPECTION_TYPE_OPTIONS = [
  'Factory / dispatch inspection',
  'Arrival warehouse inspection',
  'Both',
  'Not sure \u2014 advise',
] as const;

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'ok'; enquiryId: string }
  | { kind: 'error'; message: string };

export function QuotationForm({
  direction = null,
}: {
  /**
   * Commercial direction the visitor entered from (via `?direction=`
   * on the URL). Included in the submission payload so the HQ side can
   * attribute the enquiry to the right funnel. We do NOT silently
   * pre-select services based on direction — the 10 quotation services
   * are a finer-grained map than the three commercial directions.
   */
  direction?: QuotationDirection | null;
} = {}) {
  const servicesHeadingId = useId();
  const contactHeadingId = useId();
  const projectHeadingId = useId();
  const inspectionHeadingId = useId();

  const [selectedServices, setSelectedServices] = useState<Set<ServiceKey>>(
    () => new Set(),
  );
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [website, setWebsite] = useState('');
  const [preferredContact, setPreferredContact] = useState<string>(
    PREFERRED_CONTACT_OPTIONS[0],
  );

  const [productInterest, setProductInterest] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [estimatedQuantity, setEstimatedQuantity] = useState('');
  const [orderType, setOrderType] = useState<string>(ORDER_TYPE_OPTIONS[0]);
  const [productSpecification, setProductSpecification] = useState('');
  const [packagingRequirements, setPackagingRequirements] = useState('');
  const [destinationCountry, setDestinationCountry] = useState('');
  const [expectedTimescale, setExpectedTimescale] = useState('');
  const [additionalRequirements, setAdditionalRequirements] = useState('');

  const [inspectionType, setInspectionType] = useState<string>(
    INSPECTION_TYPE_OPTIONS[0],
  );
  const [supplierLocation, setSupplierLocation] = useState('');
  const [warehouseLocation, setWarehouseLocation] = useState('');
  const [expectedInspectionDate, setExpectedInspectionDate] = useState('');
  const [inspectionProductType, setInspectionProductType] = useState('');
  const [inspectionQuantity, setInspectionQuantity] = useState('');
  const [inspectionInstructions, setInspectionInstructions] = useState('');

  const [state, setState] = useState<SubmitState>({ kind: 'idle' });

  const containerInspectionSelected = selectedServices.has(
    'containerInspection',
  );

  function toggleService(key: ServiceKey) {
    setSelectedServices((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.kind === 'submitting') return;
    setState({ kind: 'submitting' });
    try {
      const res = await fetch('/api/quotation-submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          direction,
          services: Array.from(selectedServices),
          fullName,
          businessName,
          email,
          phone,
          country,
          website,
          preferredContact,
          productInterest,
          productDescription,
          estimatedQuantity,
          orderType,
          productSpecification,
          packagingRequirements,
          destinationCountry,
          expectedTimescale,
          additionalRequirements,
          inspection: containerInspectionSelected
            ? {
                inspectionType,
                supplierLocation,
                warehouseLocation,
                expectedInspectionDate,
                inspectionProductType,
                inspectionQuantity,
                inspectionInstructions,
              }
            : null,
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
      id="quotation-form"
      aria-labelledby={servicesHeadingId}
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <form onSubmit={onSubmit} className="space-y-10">
        {/* ------------ Services selection ------------ */}
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
            Step 1
          </p>
          <h2
            id={servicesHeadingId}
            className="mt-2 text-xl font-bold text-white sm:text-2xl"
          >
            What would you like us to help you with?
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-neutral-300">
            Select all the services you are interested in. Selecting more than
            one is fine &mdash; most projects involve several.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((svc) => {
              const checked = selectedServices.has(svc.key);
              const Icon = svc.Icon;
              return (
                <label
                  key={svc.key}
                  className={cn(
                    'group flex cursor-pointer flex-col gap-3 rounded-xl border p-4 transition',
                    checked
                      ? 'border-brand-gold bg-brand-gold/10'
                      : 'border-brand-card-border bg-brand-card-dark hover:border-brand-gold/40 hover:bg-brand-card-input',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg ring-1',
                        checked
                          ? 'bg-brand-gold/20 text-brand-gold ring-brand-gold/50'
                          : 'bg-brand-gold/10 text-brand-gold ring-brand-gold/30',
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          'block text-sm font-bold',
                          checked ? 'text-brand-gold' : 'text-white',
                        )}
                      >
                        {svc.title}
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleService(svc.key)}
                      className="mt-1 h-4 w-4 flex-none accent-brand-gold"
                      aria-label={svc.title}
                    />
                  </div>
                  <ul className="list-disc space-y-1 pl-5 text-[0.75rem] leading-relaxed text-neutral-300">
                    {svc.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </label>
              );
            })}
          </div>
        </div>

        {/* ------------ Contact details ------------ */}
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
            Step 2
          </p>
          <h2
            id={contactHeadingId}
            className="mt-2 text-xl font-bold text-white sm:text-2xl"
          >
            Your contact details.
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-neutral-300">
            To help us prepare an accurate quotation, please provide the
            information relevant to your enquiry.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              label="Full name *"
              value={fullName}
              onChange={setFullName}
              placeholder="Your name"
              required
              maxLength={120}
            />
            <TextField
              label="Business or company name"
              value={businessName}
              onChange={setBusinessName}
              placeholder="Optional"
              maxLength={160}
            />
            <TextField
              label="Email address *"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              required
              maxLength={200}
              type="email"
            />
            <TextField
              label="Telephone / WhatsApp"
              value={phone}
              onChange={setPhone}
              placeholder="Include country code"
              maxLength={40}
              type="tel"
            />
            <TextField
              label="Country *"
              value={country}
              onChange={setCountry}
              placeholder="Where you are based"
              required
              maxLength={80}
            />
            <TextField
              label="Website or online shop"
              value={website}
              onChange={setWebsite}
              placeholder="Optional"
              maxLength={200}
            />
            <SelectField
              label="Preferred contact method *"
              value={preferredContact}
              onChange={setPreferredContact}
              options={PREFERRED_CONTACT_OPTIONS}
              required
            />
          </div>
        </div>

        {/* ------------ Product / project ------------ */}
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
            Step 3
          </p>
          <h2
            id={projectHeadingId}
            className="mt-2 text-xl font-bold text-white sm:text-2xl"
          >
            Your product or project.
          </h2>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              label="What products are you interested in? *"
              value={productInterest}
              onChange={setProductInterest}
              placeholder="e.g. Silver jewellery, rattan chairs, leather bags"
              required
              maxLength={200}
              className="sm:col-span-2"
            />
            <TextField
              label="Estimated quantity"
              value={estimatedQuantity}
              onChange={setEstimatedQuantity}
              placeholder="e.g. 1 sample, 50 units, 1 x 20ft container"
              maxLength={160}
            />
            <SelectField
              label="Order type *"
              value={orderType}
              onChange={setOrderType}
              options={ORDER_TYPE_OPTIONS}
              required
            />
            <TextField
              label="Destination country"
              value={destinationCountry}
              onChange={setDestinationCountry}
              placeholder="Where the goods will ship to"
              maxLength={80}
            />
            <TextField
              label="Expected timescale"
              value={expectedTimescale}
              onChange={setExpectedTimescale}
              placeholder="e.g. Sample in 3 weeks, production in 2 months"
              maxLength={160}
            />
          </div>

          <div className="mt-3 space-y-3">
            <TextareaField
              label="Product description or category"
              value={productDescription}
              onChange={setProductDescription}
              rows={3}
              maxLength={1500}
              placeholder="Describe the product, intended use, target customer and anything else that helps us understand the brief."
            />
            <TextareaField
              label="Product specifications, materials, dimensions and finishes"
              value={productSpecification}
              onChange={setProductSpecification}
              rows={3}
              maxLength={1500}
              placeholder="Measurements, materials, finishes, construction, reference links. Photographs and drawings can be shared after you submit."
            />
            <TextareaField
              label="Packaging or branding requirements"
              value={packagingRequirements}
              onChange={setPackagingRequirements}
              rows={3}
              maxLength={1000}
              placeholder="OEM packaging, private labelling, custom boxes, hang-tags, inner bags, etc."
            />
            <TextareaField
              label="Your questions or additional requirements"
              value={additionalRequirements}
              onChange={setAdditionalRequirements}
              rows={3}
              maxLength={1500}
              placeholder="Anything else you would like us to know."
            />
          </div>
        </div>

        {/* ------------ Container inspection (conditional) ------------ */}
        {containerInspectionSelected ? (
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
              Step 4
            </p>
            <h2
              id={inspectionHeadingId}
              className="mt-2 text-xl font-bold text-white sm:text-2xl"
            >
              For container inspection enquiries.
            </h2>
            <p className="mt-2 max-w-3xl text-sm text-neutral-300">
              You selected &ldquo;Container and cargo inspection&rdquo;.
              Please give us a little more detail so we can scope the
              inspection correctly.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <SelectField
                label="Inspection type *"
                value={inspectionType}
                onChange={setInspectionType}
                options={INSPECTION_TYPE_OPTIONS}
                required
              />
              <TextField
                label="Supplier or factory location"
                value={supplierLocation}
                onChange={setSupplierLocation}
                placeholder="If known"
                maxLength={200}
              />
              <TextField
                label="Warehouse or arrival location"
                value={warehouseLocation}
                onChange={setWarehouseLocation}
                placeholder="If known"
                maxLength={200}
              />
              <TextField
                label="Expected inspection date"
                value={expectedInspectionDate}
                onChange={setExpectedInspectionDate}
                placeholder="e.g. 18 March 2026"
                maxLength={80}
              />
              <TextField
                label="Product type"
                value={inspectionProductType}
                onChange={setInspectionProductType}
                placeholder="What is being inspected"
                maxLength={200}
              />
              <TextField
                label="Approximate quantity"
                value={inspectionQuantity}
                onChange={setInspectionQuantity}
                placeholder="e.g. 1,200 units in 300 cartons"
                maxLength={160}
              />
            </div>

            <div className="mt-3">
              <TextareaField
                label="Specific inspection instructions or quality requirements"
                value={inspectionInstructions}
                onChange={setInspectionInstructions}
                rows={3}
                maxLength={1500}
                placeholder="Tolerances, colour matching, packaging tests, reference samples, previous shipment issues to re-check."
              />
            </div>
          </div>
        ) : null}

        {/* ------------ Disclaimer + submit ------------ */}
        <div className="space-y-4">
          <p className="rounded-md border border-brand-card-border bg-brand-card-input/60 px-3 py-2 text-[0.72rem] italic text-neutral-300">
            There is no obligation to accept a quotation, and we will not
            begin chargeable work without your agreement. IndonesianMade uses
            this information only to prepare a response.
          </p>

          <button
            type="submit"
            disabled={state.kind === 'submitting'}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-full bg-brand-gold px-4 py-3 text-sm font-bold uppercase tracking-wide text-brand-navy transition',
              'hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-black',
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
                Get my quotation
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>

          {state.kind === 'ok' ? (
            <p
              role="status"
              className="rounded-md bg-brand-gold/10 px-3 py-2 text-xs text-brand-gold"
            >
              Quotation enquiry received (dev stub). Reference:{' '}
              <code>{state.enquiryId}</code>
            </p>
          ) : null}
          {state.kind === 'error' ? (
            <p
              role="alert"
              className="rounded-md bg-red-500/10 px-3 py-2 text-xs text-red-300"
            >
              {state.message}
            </p>
          ) : null}
        </div>
      </form>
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
