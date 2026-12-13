'use client';

// src/app/hq/products/[productId]/_edit-client.tsx
//
// HQ · Product edit form (client).
//
// Renders editable controls for the fields covered by the dev-only
// PATCH endpoint: name, short/long description, category, stock_status,
// stock { basis, count }, price_by_locale { en, id }, image_urls,
// is_active. Launches the canvas-based image editor for each image.
//
// On "Save" the form sends only the changed fields via PATCH so audit
// entries stay tight. Images are managed separately (POSTs land a new
// file; this form then stores the resulting public URL in the image list).

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import type { ImProductOverride } from '@/lib/im-cart/hq-overrides';
import { HqImageEditorDialog } from './_image-editor';

type CategoryOption = {
  slug: string;
  label: string;
  parent_slug: string | null;
};

type ImageEditorState = {
  index: number;
  source_url: string;
} | null;

export function HqProductEditClient({
  product,
  override,
  categories,
}: {
  product: ImMockProduct;
  override: ImProductOverride | null;
  categories: CategoryOption[];
}) {
  const router = useRouter();

  const [name, setName] = useState(product.name);
  const [shortDescription, setShortDescription] = useState(
    product.short_description,
  );
  const [longDescription, setLongDescription] = useState(
    product.long_description,
  );
  const [categorySlug, setCategorySlug] = useState(product.category_slug);
  const [stockStatus, setStockStatus] = useState<
    'in_stock' | 'made_to_order' | 'sold_out'
  >(product.stock_status);
  const [stockBasis, setStockBasis] = useState<
    'seller_declared' | 'independently_verified' | 'awaiting_supplier_confirmation'
  >(product.stock.basis);
  const [stockCount, setStockCount] = useState<string>(
    product.stock.count === null ? '' : String(product.stock.count),
  );
  const [priceEnMinor, setPriceEnMinor] = useState<string>(
    String(product.price_by_locale.en.minor),
  );
  const [priceIdMinor, setPriceIdMinor] = useState<string>(
    String(product.price_by_locale.id.minor),
  );
  const [imageUrls, setImageUrls] = useState<string[]>([
    ...product.image_urls,
  ]);
  const [isActive, setIsActive] = useState<boolean>(
    override?.is_active !== false,
  );

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ImageEditorState>(null);

  // Publication gate (owner-sealed 2026-12-14): a product cannot be
  // activated without at least one image. The server validator enforces
  // this too — this is the UX-layer hint so admins don't hit a surprise
  // 400 on save.
  const hasImage = imageUrls.some((u) => typeof u === 'string' && u.trim().length > 0);
  const activationBlocked = isActive && !hasImage;

  // Category picker — grouped by root → children for readability
  const groupedCategories = useMemo(() => {
    const roots = categories.filter((c) => c.parent_slug === null);
    return roots.map((root) => ({
      root,
      children: categories.filter((c) => c.parent_slug === root.slug),
    }));
  }, [categories]);

  async function save() {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      // Only send fields that changed vs the merged product.
      const patch: Record<string, unknown> = {};
      if (name !== product.name) patch.name = name;
      if (shortDescription !== product.short_description) {
        patch.short_description = shortDescription;
      }
      if (longDescription !== product.long_description) {
        patch.long_description = longDescription;
      }
      if (categorySlug !== product.category_slug) {
        patch.category_slug = categorySlug;
      }
      if (stockStatus !== product.stock_status) {
        patch.stock_status = stockStatus;
      }
      // Stock basis / count — always send together when either changed
      const basisChanged = stockBasis !== product.stock.basis;
      const parsedCount =
        stockBasis === 'awaiting_supplier_confirmation'
          ? null
          : stockCount.trim() === ''
            ? NaN
            : parseInt(stockCount, 10);
      const countChanged =
        stockBasis === 'awaiting_supplier_confirmation'
          ? product.stock.count !== null
          : parsedCount !== product.stock.count;
      if (basisChanged || countChanged) {
        if (
          stockBasis !== 'awaiting_supplier_confirmation' &&
          (!Number.isInteger(parsedCount) ||
            (parsedCount as number) < 0 ||
            (parsedCount as number) > 1_000_000)
        ) {
          throw new Error(
            'Stock count must be a non-negative integer when basis is seller_declared or independently_verified.',
          );
        }
        patch.stock = {
          basis: stockBasis,
          count:
            stockBasis === 'awaiting_supplier_confirmation'
              ? null
              : parsedCount,
        };
      }
      const enMinor = parseInt(priceEnMinor, 10);
      const idMinor = parseInt(priceIdMinor, 10);
      if (
        enMinor !== product.price_by_locale.en.minor ||
        idMinor !== product.price_by_locale.id.minor
      ) {
        if (
          !Number.isInteger(enMinor) ||
          enMinor < 0 ||
          !Number.isInteger(idMinor) ||
          idMinor < 0
        ) {
          throw new Error('Prices must be non-negative integer minor units.');
        }
        patch.price_by_locale = {
          en: { minor: enMinor, currency: product.price_by_locale.en.currency },
          id: { minor: idMinor, currency: product.price_by_locale.id.currency },
        };
      }
      // image_urls: always include if the array differs
      const imagesDiffer =
        imageUrls.length !== product.image_urls.length ||
        imageUrls.some((u, i) => u !== product.image_urls[i]);
      if (imagesDiffer) patch.image_urls = imageUrls;

      const existingIsActive = override?.is_active !== false;
      if (isActive !== existingIsActive) patch.is_active = isActive;

      if (Object.keys(patch).length === 0) {
        setMessage('No changes to save.');
        setSaving(false);
        return;
      }

      const res = await fetch(`/api/hq-dev/products/${product.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          'x-hq-dev-user': 'hq-dev-ui',
        },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error ?? `HTTP ${res.status}`);
      }
      setMessage('Saved.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  function moveImage(index: number, dir: -1 | 1) {
    setImageUrls((prev) => {
      const next = [...prev];
      const to = index + dir;
      if (to < 0 || to >= next.length) return prev;
      const [removed] = next.splice(index, 1);
      next.splice(to, 0, removed!);
      return next;
    });
  }

  function removeImage(index: number) {
    setImageUrls((prev) => prev.filter((_, i) => i !== index));
  }

  function openImageEditor(index: number) {
    const src = imageUrls[index];
    if (!src) return;
    setEditing({ index, source_url: src });
  }

  function handleImageEditorSaved(savedUrl: string, replaceIndex: number) {
    // Insert the edited image immediately after the original so the
    // admin can compare — then collapse down by deleting the original if
    // desired via the row's "Delete" button. Keeping both preserves the
    // "original is always recoverable" promise even inside this session.
    setImageUrls((prev) => {
      const next = [...prev];
      next.splice(replaceIndex + 1, 0, savedUrl);
      return next;
    });
    setEditing(null);
  }

  return (
    <>
      {error && (
        <div className="mb-4 rounded border border-rose-500/60 bg-rose-900/30 px-3 py-2 text-sm text-rose-200">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 rounded border border-emerald-500/60 bg-emerald-900/30 px-3 py-2 text-sm text-emerald-200">
          {message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ─── Column 1 ───────────────────────────────────────────── */}
        <section className="space-y-4">
          <Field label="Name">
            <input
              className={inputCls}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>

          <Field label="Short description">
            <textarea
              className={textareaCls}
              rows={3}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
            />
          </Field>

          <Field label="Long description">
            <textarea
              className={textareaCls}
              rows={10}
              value={longDescription}
              onChange={(e) => setLongDescription(e.target.value)}
            />
          </Field>

          <Field label="Category">
            <select
              className={inputCls}
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
            >
              {groupedCategories.map((g) => (
                <optgroup key={g.root.slug} label={g.root.label}>
                  <option value={g.root.slug}>{g.root.label} (root)</option>
                  {g.children.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {g.root.label} › {c.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <p className="mt-1 text-[0.68rem] text-brand-cream/50">
              Categories come from the hierarchical registry. Add new ones
              by appending to <code>src/lib/im-cart/categories.ts</code>.
            </p>
          </Field>

          <Field label="Active">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isActive}
                disabled={!hasImage && !isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              <span>
                {isActive
                  ? 'Visible on customer surfaces.'
                  : 'Hidden from /find-products + related carousels.'}
              </span>
            </label>
            {activationBlocked && (
              <p className="mt-1 rounded border border-amber-500/60 bg-amber-900/30 px-2 py-1 text-[0.7rem] text-amber-200">
                Blocked: this product has no image. Add at least one image
                below before activation (owner-sealed rule 2026-12-14).
              </p>
            )}
            {!hasImage && !isActive && (
              <p className="mt-1 text-[0.68rem] text-amber-200/80">
                Add an image before activating — a product cannot go live
                without at least one visible image.
              </p>
            )}
          </Field>
        </section>

        {/* ─── Column 2 ───────────────────────────────────────────── */}
        <section className="space-y-4">
          <Field label="Stock availability">
            <div className="flex flex-col gap-2 text-sm">
              {(
                [
                  ['in_stock', 'In stock'],
                  ['made_to_order', 'Made to order'],
                  ['sold_out', 'Sold out'],
                ] as const
              ).map(([v, label]) => (
                <label key={v} className="inline-flex items-center gap-2">
                  <input
                    type="radio"
                    name="stock_status"
                    checked={stockStatus === v}
                    onChange={() => setStockStatus(v)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </Field>

          <Field label="Stock basis">
            <select
              className={inputCls}
              value={stockBasis}
              onChange={(e) =>
                setStockBasis(e.target.value as typeof stockBasis)
              }
            >
              <option value="awaiting_supplier_confirmation">
                Awaiting supplier confirmation (count null)
              </option>
              <option value="seller_declared">Seller declared</option>
              <option value="independently_verified">
                Independently verified
              </option>
            </select>
            <p className="mt-1 text-[0.68rem] text-brand-cream/50">
              Never fabricate counts. Leave on
              <em> awaiting_supplier_confirmation </em>
              until a real supplier figure is confirmed.
            </p>
          </Field>

          {stockBasis !== 'awaiting_supplier_confirmation' && (
            <Field label="Stock count (units)">
              <input
                className={inputCls}
                type="number"
                min={0}
                max={1_000_000}
                step={1}
                value={stockCount}
                onChange={(e) => setStockCount(e.target.value)}
              />
            </Field>
          )}

          <Field label="Price · EN (minor units)">
            <div className="flex items-center gap-2">
              <input
                className={inputCls}
                type="number"
                min={0}
                step={1}
                value={priceEnMinor}
                onChange={(e) => setPriceEnMinor(e.target.value)}
              />
              <span className="text-[0.72rem] text-brand-cream/60">
                {product.price_by_locale.en.currency}
              </span>
            </div>
          </Field>

          <Field label="Price · ID (minor units)">
            <div className="flex items-center gap-2">
              <input
                className={inputCls}
                type="number"
                min={0}
                step={1}
                value={priceIdMinor}
                onChange={(e) => setPriceIdMinor(e.target.value)}
              />
              <span className="text-[0.72rem] text-brand-cream/60">
                {product.price_by_locale.id.currency}
              </span>
            </div>
          </Field>
        </section>
      </div>

      {/* ─── Images ─────────────────────────────────────────────── */}
      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold text-brand-gold">Images</h2>
        <p className="mb-3 text-[0.72rem] text-brand-cream/60">
          Reorder, delete, or launch the editor on any image. Edited
          versions save as new files next to the originals — originals are
          never overwritten.
        </p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {imageUrls.map((url, i) => (
            <li
              key={`${url}-${i}`}
              className="rounded border border-brand-card-border/60 bg-brand-navy/40 p-2"
            >
              <div className="relative aspect-square overflow-hidden rounded bg-black/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`image ${i + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="mt-1 break-all text-[0.65rem] text-brand-cream/60">
                {url}
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                <button
                  type="button"
                  className={btnCls}
                  onClick={() => openImageEditor(i)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className={btnCls}
                  onClick={() => moveImage(i, -1)}
                  disabled={i === 0}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={btnCls}
                  onClick={() => moveImage(i, 1)}
                  disabled={i === imageUrls.length - 1}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={btnDangerCls}
                  onClick={() => removeImage(i)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          className="rounded bg-brand-gold px-4 py-2 font-medium text-brand-navy hover:bg-brand-gold/90 disabled:opacity-50"
          onClick={save}
          disabled={saving || activationBlocked}
          title={
            activationBlocked
              ? 'A product cannot be activated without at least one image.'
              : undefined
          }
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        <a
          href={`/find-products/${product.id}`}
          target="_blank"
          rel="noreferrer"
          className="text-[0.75rem] text-brand-gold hover:underline"
        >
          Preview customer page →
        </a>
      </div>

      {editing && (
        <HqImageEditorDialog
          productId={product.id}
          sourceUrl={editing.source_url}
          sourceIndex={editing.index}
          onClose={() => setEditing(null)}
          onSaved={handleImageEditorSaved}
        />
      )}
    </>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[0.72rem] uppercase tracking-wide text-brand-cream/70">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputCls =
  'w-full rounded border border-brand-card-border bg-brand-navy/60 px-2 py-1.5 text-sm text-brand-cream focus:border-brand-gold focus:outline-none';
const textareaCls =
  'w-full rounded border border-brand-card-border bg-brand-navy/60 px-2 py-1.5 text-sm text-brand-cream focus:border-brand-gold focus:outline-none font-mono';
const btnCls =
  'rounded border border-brand-card-border px-2 py-0.5 text-[0.7rem] text-brand-cream hover:bg-brand-navy/60 disabled:opacity-30';
const btnDangerCls =
  'rounded border border-rose-500/60 px-2 py-0.5 text-[0.7rem] text-rose-200 hover:bg-rose-900/40';
