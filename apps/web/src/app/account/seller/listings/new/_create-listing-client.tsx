'use client';

/**
 * Create-listing form — demo scaffold.
 *
 * Writes to `im_seller_listings_v1` localStorage via the seller-listings
 * store. The new listing is flagged DEMO_VISIBLE + is_mock:true so it
 * appears in /find-products with the honest four-state badge.
 *
 * Image handling is intentionally minimal: the seller may paste one or
 * more URLs (e.g. /products/sample.png) OR select a local file which is
 * read as a data URL. No upload target is wired — real storage is a
 * Workstream-A deliverable that requires written owner authorisation
 * (private bucket + access policy + retention per registration-spec
 * sealed 2026-12-13).
 */

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, X } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { createListing } from '@/lib/im-seller-listings/store';
import {
  SELLER_LISTING_CATEGORY_LABELS,
  type ImSellerListingCategory,
} from '@/lib/im-seller-listings/types';

type Currency = 'GBP' | 'IDR' | 'USD' | 'EUR';

export function CreateListingClient() {
  const router = useRouter();
  const { account } = useAccount();

  const [name, setName] = React.useState('');
  const [shortDesc, setShortDesc] = React.useState('');
  const [longDesc, setLongDesc] = React.useState('');
  const [category, setCategory] = React.useState<ImSellerListingCategory>('other');
  const [priceMajor, setPriceMajor] = React.useState('');
  const [currency, setCurrency] = React.useState<Currency>('GBP');
  const [imageUrl, setImageUrl] = React.useState('');
  const [images, setImages] = React.useState<string[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<'idle' | 'saving'>('idle');

  // When auth is absent, prompt sign-in. The client can't block server
  // navigation (this is a client component only), so we show a gate.
  if (account === null) {
    return (
      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <header>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            New listing
          </p>
          <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
            Sign in as a seller first
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-brand-cream/70">
            You need a seller profile on this browser before creating a
            listing. This is a demo-mode scaffold — the seller profile is
            stored locally in your browser only.
          </p>
        </header>
        <Link
          href="/register/seller"
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
        >
          Start seller registration
        </Link>
      </section>
    );
  }

  if (account.seller === null) {
    return (
      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <h1 className="text-xl font-bold text-brand-cream sm:text-2xl">
          This account has no seller profile yet
        </h1>
        <p className="mt-2 text-sm text-brand-cream/70">
          Add a seller profile to this account to continue.
        </p>
        <Link
          href="/register/seller"
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
        >
          Add seller profile
        </Link>
      </section>
    );
  }

  const seller = account.seller;
  const accountId = account.id;

  function addImageUrl() {
    const trimmed = imageUrl.trim();
    if (!trimmed) return;
    if (images.length >= 10) {
      setError('Maximum 10 images per listing (seller image spec).');
      return;
    }
    setImages((prev) => [...prev, trimmed]);
    setImageUrl('');
  }

  function removeImage(idx: number) {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  }

  function onFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    if (images.length + files.length > 10) {
      setError('Maximum 10 images per listing (seller image spec).');
      return;
    }
    Promise.all(
      files.map(
        (f) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(f);
          }),
      ),
    )
      .then((dataUrls) => setImages((prev) => [...prev, ...dataUrls]))
      .catch(() => setError('Could not read one or more image files.'));
    // Reset the file input so the same file can be re-selected if needed.
    e.target.value = '';
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 3) {
      setError('Name must be at least 3 characters.');
      return;
    }
    if (shortDesc.trim().length < 10) {
      setError('Short description must be at least 10 characters.');
      return;
    }
    const numeric = Number(priceMajor);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Price must be a positive number.');
      return;
    }
    // GBP / USD / EUR store price_minor as 100 × major; IDR stores whole
    // rupiah (no minor unit) so multiplier is 1. Keeps parity with the
    // ImMockProduct catalogue convention.
    const minorMultiplier = currency === 'IDR' ? 1 : 100;
    const priceMinor = Math.round(numeric * minorMultiplier);

    setStatus('saving');
    try {
      const listing = createListing({
        input: {
          name: name.trim(),
          short_description: shortDesc.trim(),
          long_description: longDesc.trim(),
          category,
          price_minor: priceMinor,
          currency,
          image_urls: images,
        },
        sellerAccountId: accountId,
        sellerDisplayName: seller.display_name,
        city: seller.city,
        region: seller.region,
        country: seller.country,
      });
      router.push(`/account/seller/listings?created=${encodeURIComponent(listing.id)}`);
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : 'Could not save the listing.');
    }
  }

  return (
    <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 pb-10 sm:pt-28">
      <Link
        href="/account/seller/listings"
        className="inline-flex items-center gap-1 text-[0.72rem] font-bold uppercase tracking-wide text-brand-cream/60 hover:text-brand-cream"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" />
        Back to my listings
      </Link>
      <header className="mt-3">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Seller dashboard · new listing
        </p>
        <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
          Create a product listing
        </h1>
        <p className="mt-2 text-[0.75rem] leading-relaxed text-brand-cream/70">
          This is a demo-mode listing — stored only in your browser on this
          machine. It appears in /find-products with a visible DEMO · DRAFT
          badge so it cannot be mistaken for a real, HQ-reviewed listing.
        </p>
      </header>

      <form onSubmit={submit} className="mt-6 space-y-5" noValidate>
        <div>
          <label htmlFor="n" className="block text-[0.72rem] font-bold uppercase tracking-wide text-brand-cream/70">
            Product name
          </label>
          <input
            id="n"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-md border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-brand-cream focus:border-brand-gold focus:outline-none"
            placeholder="e.g. Hand-carved teak side table"
            required
          />
        </div>

        <div>
          <label htmlFor="sd" className="block text-[0.72rem] font-bold uppercase tracking-wide text-brand-cream/70">
            Short description
          </label>
          <input
            id="sd"
            value={shortDesc}
            onChange={(e) => setShortDesc(e.target.value)}
            className="mt-1 w-full rounded-md border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-brand-cream focus:border-brand-gold focus:outline-none"
            placeholder="One-line summary shown on the listing card."
            maxLength={160}
            required
          />
          <p className="mt-1 text-[0.62rem] text-brand-cream/50">
            {shortDesc.length}/160 — appears on the directory card.
          </p>
        </div>

        <div>
          <label htmlFor="ld" className="block text-[0.72rem] font-bold uppercase tracking-wide text-brand-cream/70">
            Full description
          </label>
          <textarea
            id="ld"
            value={longDesc}
            onChange={(e) => setLongDesc(e.target.value)}
            rows={5}
            className="mt-1 w-full rounded-md border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-brand-cream focus:border-brand-gold focus:outline-none"
            placeholder="Materials, dimensions, finish, origin, lead-time. Buyers see this on the detail page."
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cat" className="block text-[0.72rem] font-bold uppercase tracking-wide text-brand-cream/70">
              Category
            </label>
            <select
              id="cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as ImSellerListingCategory)}
              className="mt-1 w-full rounded-md border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-brand-cream focus:border-brand-gold focus:outline-none"
            >
              {Object.entries(SELLER_LISTING_CATEGORY_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[0.72rem] font-bold uppercase tracking-wide text-brand-cream/70">
              Price
            </label>
            <div className="mt-1 flex gap-2">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="rounded-md border border-brand-card-border bg-brand-card-input px-2 py-2 text-sm text-brand-cream focus:border-brand-gold focus:outline-none"
                aria-label="Currency"
              >
                <option value="GBP">GBP</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="IDR">IDR</option>
              </select>
              <input
                value={priceMajor}
                onChange={(e) => setPriceMajor(e.target.value)}
                inputMode="decimal"
                className="min-w-0 flex-1 rounded-md border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-brand-cream focus:border-brand-gold focus:outline-none"
                placeholder={currency === 'IDR' ? '250000' : '29.99'}
                required
              />
            </div>
            <p className="mt-1 text-[0.62rem] text-brand-cream/50">
              Enter the whole price. GBP/USD/EUR are stored in pence/cents;
              IDR is stored as whole rupiah.
            </p>
          </div>
        </div>

        {/* Image management — paste a URL, or pick a local file. The
            local file is read as a data URL so no upload target is
            required in demo mode. */}
        <div>
          <label className="block text-[0.72rem] font-bold uppercase tracking-wide text-brand-cream/70">
            Images (up to 10)
          </label>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Paste an image URL or path, e.g. /products/sample.png"
              className="min-w-[14rem] flex-1 rounded-md border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-brand-cream focus:border-brand-gold focus:outline-none"
            />
            <button
              type="button"
              onClick={addImageUrl}
              className="inline-flex items-center gap-1 rounded-md border border-brand-card-border bg-brand-card-dark/60 px-3 py-2 text-xs font-bold uppercase tracking-wide text-brand-cream hover:border-brand-gold/50"
            >
              <Plus className="h-3 w-3" aria-hidden="true" /> Add URL
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-brand-card-border bg-brand-card-dark/60 px-3 py-2 text-xs font-bold uppercase tracking-wide text-brand-cream hover:border-brand-gold/50">
              <Plus className="h-3 w-3" aria-hidden="true" /> Upload files
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="sr-only"
                onChange={onFilePicked}
              />
            </label>
          </div>
          {images.length > 0 ? (
            <ul className="mt-3 grid grid-cols-5 gap-2">
              {images.map((src, idx) => (
                <li key={idx} className="relative aspect-square overflow-hidden rounded-md border border-brand-card-border bg-brand-card-dark/60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-contain" />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    aria-label={`Remove image ${idx + 1}`}
                    className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white hover:bg-black/90"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[0.62rem] italic text-brand-cream/50">
              No images yet — directory card will render a placeholder gradient.
            </p>
          )}
        </div>

        {error ? (
          <p className="rounded-md border border-red-400/40 bg-red-500/10 px-3 py-2 text-[0.75rem] text-red-200">
            {error}
          </p>
        ) : null}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={status === 'saving'}
            className="inline-flex items-center gap-2 rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep disabled:opacity-60"
          >
            {status === 'saving' ? 'Saving…' : 'Create listing'}
          </button>
          <Link
            href="/account/seller/listings"
            className="text-[0.72rem] font-bold uppercase tracking-wide text-brand-cream/60 hover:text-brand-cream"
          >
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}
