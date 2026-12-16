'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowRight,
  Camera,
  ChevronDown,
  FileText,
  LayoutGrid,
  Loader2,
  Mail,
  Package,
  Pencil,
  Scale,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProductMarquee, type ProductMarqueeItem } from '@/components/landing/product-marquee';

// Marquee feed arrives as a server-rendered prop built from
// `getPublicMarqueeItems()` — the publication-gated accessor — so the
// landing/search surfaces NEVER include research samples, hidden
// records or non-published products. Owner directive 2026-12-14 Phase
// 2C.2: "Public components must use approved public product accessors."
// The client bundle no longer embeds the full IM_MOCK_PRODUCTS array.

/** Per Founder: max four product photos per submission. */
const MAX_PHOTOS = 4;

type Photo = { id: string; name: string; url: string };

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'ok'; previewId: string }
  | { kind: 'error'; message: string };

type Allowance = 'FREE' | 'PAID';

const INDUSTRIES = ['Furniture & Home', 'Textiles & Apparel', 'Food & Beverage', 'Crafts & Decor'];
const CATEGORIES = ['Rattan & Bamboo', 'Teak Wood', 'Ceramics', 'Metals'];
const SUBCATEGORIES = ['Rattan furniture', 'Woven baskets', 'Garden & outdoor', 'Lighting'];

/**
 * Search card per design reference. Dark gray surface, light gray input fields.
 *
 * The visible form is layout-faithful to the sample. The submit path still
 * goes to /api/preview-submit which is a dev-only no-op; only the description
 * is sent so no customer data is written anywhere. The "Paid Search" option
 * is shown for layout parity — the commercial model that signs it off is
 * still Founder-pending per §I.
 */
export interface SearchCardProps {
  /** Public-only marquee feed, server-rendered via
   *  `getPublicMarqueeItems()`. REQUIRED — no fallback to the raw
   *  catalogue is permitted on public surfaces. */
  readonly marqueeItems: ReadonlyArray<ProductMarqueeItem>;
}

export function SearchCard({ marqueeItems }: SearchCardProps) {
  const [description, setDescription] = useState('');
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [subcategory, setSubcategory] = useState(SUBCATEGORIES[0]);
  const [requirements, setRequirements] = useState('');
  const [email, setEmail] = useState('');
  const [allowance, setAllowance] = useState<Allowance>('FREE');
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });
  const [photos, setPhotos] = useState<Photo[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Revoke any object URLs we created when the component unmounts to avoid
  // leaking blob references. Individual deletes also revoke their own URL.
  useEffect(() => {
    return () => {
      photos.forEach((p) => URL.revokeObjectURL(p.url));
    };
    // Intentionally empty-deps: only clean up at unmount. In-flight adds/
    // removes manage their own URL lifecycle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handlePhotoSelect(event: ChangeEvent<HTMLInputElement>) {
    const incoming = Array.from(event.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    if (incoming.length === 0) return;
    setPhotos((prev) => {
      const remainingSlots = MAX_PHOTOS - prev.length;
      if (remainingSlots <= 0) return prev;
      const accepted = incoming.slice(0, remainingSlots).map((file) => ({
        id: `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        url: URL.createObjectURL(file),
      }));
      return [...prev, ...accepted];
    });
    // Reset the input so selecting the same file again re-triggers change.
    event.target.value = '';
  }

  function handlePhotoRemove(id: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((p) => p.id !== id);
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.kind === 'submitting') return;
    setState({ kind: 'submitting' });
    try {
      const res = await fetch('/api/preview-submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query: description }),
      });
      if (!res.ok) throw new Error(`Unexpected status ${res.status}`);
      const data = (await res.json()) as { previewId: string };
      setState({ kind: 'ok', previewId: data.previewId });
    } catch (err) {
      setState({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Submission failed',
      });
    }
  }

  return (
    <section
      id="search"
      aria-label="Source from Indonesia"
      className="relative z-20 mx-auto mt-2 w-full max-w-container px-3 sm:mt-3 sm:px-4"
    >
      <div className="rounded-2xl bg-brand-card-dark p-4 shadow-2xl ring-1 ring-brand-card-border/60 sm:p-5">
        <h2 className="text-center text-base font-semibold text-white sm:text-lg">
          What would you like to source from Indonesia?
        </h2>

        {/* Circular product carousel — fed by the server-rendered
            publication-gated accessor via `marqueeItems` prop. When a
            new product is published a new circle slides in from the
            right; research samples never appear here. */}
        <ProductMarquee items={marqueeItems} />

        <p className="mt-1 text-center text-[0.68rem] text-neutral-300 sm:text-xs">
          Describe your product, upload a photograph or tell us what you need. We&apos;ll help find
          suitable Indonesian suppliers.
        </p>

        <form onSubmit={onSubmit} className="mt-4 space-y-3">
          {/* Product description */}
          <FieldRow icon={Pencil}>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Product description"
              required
              minLength={3}
              maxLength={500}
              className="w-full bg-transparent text-sm text-white placeholder:text-neutral-400 focus:outline-none"
            />
          </FieldRow>

          {/* Photo upload area */}
          <div className="rounded-lg border border-brand-card-border bg-brand-card-input p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2">
                <Camera className="mt-0.5 h-4 w-4 flex-none text-brand-gold" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-white">
                    Product photographs &amp; specifications
                  </p>
                  <p className="mt-1 text-[0.62rem] leading-snug text-neutral-400">
                    Add reference photos, multiple product images, technical drawings or
                    specification documents.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={photos.length >= MAX_PHOTOS}
                aria-label={
                  photos.length >= MAX_PHOTOS ? 'Maximum four photos selected' : 'Add a photo'
                }
                title={
                  photos.length >= MAX_PHOTOS
                    ? 'Maximum 4 photos'
                    : `Add a photo (${photos.length}/${MAX_PHOTOS})`
                }
                className={cn(
                  'flex flex-none items-center gap-1 whitespace-nowrap rounded-full bg-brand-gold px-2 py-0.5 text-[0.6rem] font-semibold text-brand-navy',
                  'min-h-0 min-w-0', // Override global 44px touch target for this compact pill (design-faithful).
                  'disabled:cursor-not-allowed disabled:opacity-60',
                )}
              >
                <Camera className="h-3 w-3" aria-hidden="true" />
                Photo upload
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoSelect}
                className="hidden"
              />
            </div>

            {photos.length > 0 ? (
              <ul
                aria-label="Selected photos"
                className="mt-3 grid grid-cols-4 gap-2"
              >
                {photos.map((photo) => (
                  <li key={photo.id} className="relative">
                    {/* Square box-shape thumbnail. */}
                    <div className="relative aspect-square overflow-hidden rounded-md border border-brand-card-border bg-neutral-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.url}
                        alt={photo.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePhotoRemove(photo.id)}
                      aria-label={`Remove ${photo.name}`}
                      className={cn(
                        'absolute -right-1 -top-1 inline-flex h-5 w-5 items-center justify-center',
                        'min-h-0 min-w-0', // Override global 44px touch target for this corner delete pill.
                        'rounded-full bg-red-700 text-white shadow ring-1 ring-black/50',
                        'hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-300',
                      )}
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            <p className="mt-2 text-[0.55rem] italic text-neutral-500">
              {photos.length}/{MAX_PHOTOS} selected · dev preview only, nothing uploaded
            </p>
          </div>

          {/* Industry / Category */}
          <div className="grid grid-cols-2 gap-2">
            <SelectField
              icon={Package}
              label="Main industry"
              value={industry}
              onChange={setIndustry}
              options={INDUSTRIES}
            />
            <SelectField
              icon={LayoutGrid}
              label="Product category"
              value={category}
              onChange={setCategory}
              options={CATEGORIES}
            />
          </div>

          {/* Subcategory / Requirements */}
          <div className="grid grid-cols-2 gap-2">
            <SelectField
              icon={Package}
              label="Product subcategory"
              value={subcategory}
              onChange={setSubcategory}
              options={SUBCATEGORIES}
            />
            <div className="rounded-lg border border-brand-card-border bg-brand-card-input p-2">
              <div className="flex items-center gap-1">
                <FileText className="h-3 w-3 text-brand-gold" aria-hidden="true" />
                <span className="text-[0.6rem] font-semibold text-neutral-300">
                  Additional requirements
                </span>
              </div>
              <input
                type="text"
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="Tell us more about your needs…"
                maxLength={500}
                className="mt-1 w-full bg-transparent text-xs text-white placeholder:text-neutral-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Allowance */}
          <fieldset>
            <legend className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <Scale className="h-3.5 w-3.5 text-brand-gold" aria-hidden="true" />
              Choose your search allowance
            </legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <AllowanceOption
                selected={allowance === 'FREE'}
                onSelect={() => setAllowance('FREE')}
                title="Free first product search"
                body="One product per search — one search per verified email address."
              />
              <AllowanceOption
                selected={allowance === 'PAID'}
                onSelect={() => setAllowance('PAID')}
                title="Paid Search — Up to 10 Products"
                body="Submit up to 10 products in one submission. Pricing pending Founder approval."
              />
            </div>
          </fieldset>

          {/* Email */}
          <FieldRow icon={Mail}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address for your enquiry"
              required
              className="w-full bg-transparent text-sm text-white placeholder:text-neutral-400 focus:outline-none"
            />
          </FieldRow>

          {/* Submit */}
          <button
            type="submit"
            disabled={state.kind === 'submitting'}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-full bg-brand-gold px-4 py-3 text-xs font-bold uppercase tracking-wide text-brand-navy transition sm:text-sm',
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
                Start my product search
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>

          <p className="text-center text-[0.6rem] italic text-neutral-400">
            Free first product search. No obligation to purchase.
          </p>
        </form>

        {state.kind === 'ok' ? (
          <p
            role="status"
            className="mt-3 rounded-md bg-brand-gold/10 px-3 py-2 text-xs text-brand-gold"
          >
            Preview received (dev stub). Reference: <code>{state.previewId}</code>
          </p>
        ) : null}
        {state.kind === 'error' ? (
          <p role="alert" className="mt-3 rounded-md bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {state.message}
          </p>
        ) : null}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Local building blocks
// ---------------------------------------------------------------------------

type IconComp = typeof Pencil;

function FieldRow({ icon: Icon, children }: { icon: IconComp; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-brand-card-border bg-brand-card-input px-3 py-2.5">
      <Icon className="h-4 w-4 flex-none text-brand-gold" aria-hidden="true" />
      {children}
    </div>
  );
}

function SelectField({
  icon: Icon,
  label,
  value,
  onChange,
  options,
}: {
  icon: IconComp;
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
  options: readonly string[];
}) {
  return (
    <label className="block rounded-lg border border-brand-card-border bg-brand-card-input p-2">
      <span className="flex items-center gap-1 text-[0.6rem] font-semibold text-neutral-300">
        <Icon className="h-3 w-3 text-brand-gold" aria-hidden="true" />
        {label}
      </span>
      <div className="mt-1 flex items-center justify-between">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none bg-transparent text-xs text-white focus:outline-none"
        >
          {options.map((o) => (
            <option key={o} value={o} className="bg-brand-card-dark text-white">
              {o}
            </option>
          ))}
        </select>
        <ChevronDown className="h-3 w-3 flex-none text-neutral-400" aria-hidden="true" />
      </div>
    </label>
  );
}

function AllowanceOption({
  selected,
  onSelect,
  title,
  body,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  body: string;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'flex flex-col rounded-lg border p-2 text-left transition',
        selected
          ? 'border-brand-gold bg-brand-gold/10 ring-1 ring-brand-gold'
          : 'border-brand-card-border bg-brand-card-input hover:border-neutral-400',
      )}
    >
      <span className="flex items-center gap-1.5">
        <span
          className={cn(
            'inline-flex h-3 w-3 flex-none items-center justify-center rounded-full border',
            selected ? 'border-brand-gold' : 'border-neutral-400',
          )}
        >
          {selected ? <span className="h-1.5 w-1.5 rounded-full bg-brand-gold" /> : null}
        </span>
        <span
          className={cn('text-[0.68rem] font-bold', selected ? 'text-brand-gold' : 'text-white')}
        >
          {title}
        </span>
      </span>
      <span className="mt-1 text-[0.55rem] leading-snug text-neutral-300">{body}</span>
    </button>
  );
}
