// src/app/hq/drafts/[draftId]/_editor-client.tsx
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Drafts · editor client component (owner spec 2026-12-15 §6.2)
// ─────────────────────────────────────────────────────────────────────────
//
// Interactive form. Save Draft posts a PATCH; Save & Go Live posts to
// the publish route. The server re-runs the gate — we DO show the
// blocker list client-side so the founder knows what's still red, but
// that list is advisory; the server is authoritative.

'use client';

import { useMemo, useState } from 'react';
import type {
  DraftProduct,
  DraftField,
  DraftImage,
  DraftImageRightsStatus,
  DraftImageRole,
  DraftPriceBasis,
  DraftStockBasis,
  DraftStockStatus,
  DraftCountry,
} from '@/lib/im-cart/drafts-types';
import { detectImportedBrand } from '@/lib/im-cart/imported-brand-markers';
import { EN_DESCRIPTION_MIN_LENGTH } from '@/lib/im-cart/drafts-types';

type Category = { slug: string; label: string };

type Props = {
  initialDraft: DraftProduct;
  initialBlockers: string[];
  categories: Category[];
};

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

function cloneDraft(d: DraftProduct): DraftProduct {
  return JSON.parse(JSON.stringify(d)) as DraftProduct;
}

function withValue<T>(f: DraftField<T>, value: T | null): DraftField<T> {
  if (value === null || value === undefined) {
    return { ...f, value: null, attested: false };
  }
  return { ...f, value, attested: true, attested_at: new Date().toISOString() };
}

export function EditorClient({
  initialDraft,
  initialBlockers,
  categories,
}: Props) {
  const [draft, setDraft] = useState<DraftProduct>(initialDraft);
  const [blockers, setBlockers] = useState<string[]>(initialBlockers);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [serverError, setServerError] = useState<string | null>(null);
  const [publishResult, setPublishResult] = useState<string | null>(null);

  const importedMarker = useMemo(
    () => detectImportedBrand(draft.brand, draft.title_raw_id),
    [draft.brand, draft.title_raw_id],
  );

  const canPublish = blockers.length === 0;
  const publicationMode: 'coming_soon' | 'published' =
    draft.price_basis === 'supplier_confirmed' ? 'published' : 'coming_soon';

  // ── Mutators ───────────────────────────────────────────────────────

  function update(mut: (d: DraftProduct) => void) {
    const next = cloneDraft(draft);
    mut(next);
    setDraft(next);
  }

  function setTitleEn(v: string) {
    update((d) => {
      d.title_en = withValue(d.title_en, v.trim() ? v : null);
    });
  }

  function setDescriptionEn(v: string) {
    update((d) => {
      d.description_en = withValue(d.description_en, v.trim() ? v : null);
    });
  }

  function setCategory(v: string) {
    update((d) => {
      d.category_slug = withValue(d.category_slug, v || null);
    });
  }

  function setCountry(v: DraftCountry | null) {
    update((d) => {
      d.country_of_manufacture = withValue(d.country_of_manufacture, v);
    });
  }

  function setPrice(v: string) {
    const n = Number(v);
    const val = v.trim() === '' || Number.isNaN(n) ? null : n;
    update((d) => {
      d.price_idr_normal = withValue(d.price_idr_normal, val);
    });
  }

  function setPriceBasis(v: DraftPriceBasis) {
    update((d) => {
      d.price_basis = v;
      if (v !== 'supplier_confirmed') d.price_supplier_proof = undefined;
    });
  }

  function setSupplierProof(v: string) {
    update((d) => {
      d.price_supplier_proof = v;
    });
  }

  function setStockStatus(v: DraftStockStatus | '') {
    update((d) => {
      d.stock_status = withValue(d.stock_status, v || null);
    });
  }

  function setStockCount(v: string) {
    const n = Number(v);
    const val = v.trim() === '' || Number.isNaN(n) ? null : n;
    update((d) => {
      d.stock_count = withValue(d.stock_count, val);
    });
  }

  function setStockBasis(v: DraftStockBasis) {
    update((d) => {
      d.stock_basis = v;
    });
  }

  function setWeightGrams(v: string) {
    const n = Number(v);
    const val = v.trim() === '' || Number.isNaN(n) ? null : Math.trunc(n);
    update((d) => {
      d.weight_grams = withValue(d.weight_grams, val);
    });
  }

  function setDimension(
    axis: 'length' | 'width' | 'height',
    v: string,
  ) {
    const n = Number(v);
    const val = v.trim() === '' || Number.isNaN(n) ? null : n;
    update((d) => {
      const prev = d.dimensions_cm ?? { length: null, width: null, height: null };
      const next = { ...prev, [axis]: val };
      const allNull =
        next.length === null && next.width === null && next.height === null;
      d.dimensions_cm = allNull ? null : next;
    });
  }

  function updateImage(idx: number, patch: Partial<DraftImage>) {
    update((d) => {
      d.images = d.images.map((img, i) => (i === idx ? { ...img, ...patch } : img));
    });
  }

  // ── Save / Publish ────────────────────────────────────────────────

  async function save() {
    setSaveState('saving');
    setServerError(null);
    setPublishResult(null);
    try {
      const r = await fetch(`/api/hq-dev/drafts/${draft.draft_id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) {
        setServerError(j.error ?? `HTTP ${r.status}`);
        setSaveState('error');
        return;
      }
      setDraft(j.draft);
      setBlockers(j.blockers ?? []);
      setSaveState('saved');
    } catch (err) {
      setServerError(String(err));
      setSaveState('error');
    }
  }

  async function publish() {
    setSaveState('saving');
    setServerError(null);
    setPublishResult(null);
    try {
      // Save first so the server has the latest attestations.
      const patchR = await fetch(`/api/hq-dev/drafts/${draft.draft_id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const patchJ = await patchR.json();
      if (!patchR.ok || !patchJ.ok) {
        setServerError(patchJ.error ?? `patch failed: HTTP ${patchR.status}`);
        setSaveState('error');
        return;
      }
      setDraft(patchJ.draft);
      setBlockers(patchJ.blockers ?? []);
      if ((patchJ.blockers ?? []).length > 0) {
        setSaveState('error');
        setServerError('Publish blocked: fix the red flags listed below.');
        return;
      }
      const pubR = await fetch(
        `/api/hq-dev/drafts/${draft.draft_id}/publish`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ updated_by: draft.updated_by }),
        },
      );
      const pubJ = await pubR.json();
      if (!pubR.ok || !pubJ.ok) {
        setServerError(pubJ.error ?? `publish failed: HTTP ${pubR.status}`);
        if (Array.isArray(pubJ.blockers)) setBlockers(pubJ.blockers);
        setSaveState('error');
        return;
      }
      setPublishResult(
        `Published as ${pubJ.product_id} in mode ${pubJ.publication_mode}.`,
      );
      setSaveState('saved');
    } catch (err) {
      setServerError(String(err));
      setSaveState('error');
    }
  }

  // ── Render ────────────────────────────────────────────────────────

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* LEFT: scraped reference, read-only */}
      <section className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Reference (scraped, Indonesian)
        </h2>
        <div className="mb-4 text-xs text-neutral-500">
          Source: {draft.source.url}
        </div>
        <a
          href={draft.source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mb-4 inline-flex items-center rounded border border-amber-400 bg-amber-200 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-300"
        >
          Open Shopee page ↗
        </a>

        <div className="mb-3">
          <div className="text-xs font-medium text-neutral-500">
            Scraped title
          </div>
          <div className="mt-1 whitespace-pre-wrap text-sm text-neutral-800">
            {draft.title_clean_id || draft.title_raw_id || '—'}
          </div>
        </div>

        <div className="mb-3">
          <div className="text-xs font-medium text-neutral-500">
            Scraped description (Indonesian — DO NOT paraphrase)
          </div>
          <div className="mt-1 max-h-48 overflow-y-auto whitespace-pre-wrap rounded border border-neutral-200 bg-white p-2 text-xs text-neutral-700">
            {draft.description_raw_id || '—'}
          </div>
        </div>

        <div className="mb-3">
          <div className="text-xs font-medium text-neutral-500">
            Brand (scraped)
          </div>
          <div className="mt-1 text-sm text-neutral-800">
            {draft.brand ?? '—'}
          </div>
        </div>

        <div className="mb-3">
          <div className="text-xs font-medium text-neutral-500">
            Scraped attributes
          </div>
          <table className="mt-1 w-full border-collapse text-xs">
            <tbody>
              {draft.attributes_scraped.length === 0 ? (
                <tr>
                  <td className="py-1 text-neutral-400">—</td>
                </tr>
              ) : (
                draft.attributes_scraped.map((a, i) => (
                  <tr key={i} className="border-t border-neutral-200">
                    <td className="py-1 pr-2 text-neutral-500">{a.label}</td>
                    <td className="py-1 text-neutral-800">{a.value}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mb-3">
          <div className="text-xs font-medium text-neutral-500">
            Scraped variants
          </div>
          <ul className="mt-1 list-disc pl-5 text-xs text-neutral-700">
            {draft.variants.length === 0 ? (
              <li className="list-none text-neutral-400">—</li>
            ) : (
              draft.variants.map((v, i) => <li key={i}>{v.name}</li>)
            )}
          </ul>
        </div>

        <div>
          <div className="text-xs font-medium text-neutral-500">
            Scraped images
          </div>
          <div className="mt-1 grid grid-cols-4 gap-2">
            {draft.images.map((img, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={img.url}
                alt=""
                className="h-16 w-full rounded border border-neutral-200 object-contain"
              />
            ))}
          </div>
        </div>
      </section>

      {/* RIGHT: attestation form */}
      <section className="rounded-lg border border-neutral-200 bg-white p-4">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Attestation (founder — English)
        </h2>

        {importedMarker ? (
          <div className="mb-4 rounded border border-rose-400 bg-rose-50 p-3 text-sm text-rose-800">
            <strong>Imported brand detected</strong> (marker:&nbsp;
            <code>{importedMarker}</code>). Do NOT select
            &quot;Indonesia&quot; unless you have verified the item is actually
            made in Indonesia.
          </div>
        ) : null}

        {/* Title EN */}
        <label className="mb-4 block">
          <span className="text-sm font-medium text-neutral-800">
            English title
          </span>
          <input
            type="text"
            value={draft.title_en.value ?? ''}
            onChange={(e) => setTitleEn(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
            placeholder="Fresh, factual title in English"
          />
        </label>

        {/* Description EN */}
        <label className="mb-4 block">
          <span className="text-sm font-medium text-neutral-800">
            English description
          </span>
          <textarea
            value={draft.description_en.value ?? ''}
            onChange={(e) => setDescriptionEn(e.target.value)}
            rows={6}
            className="mt-1 w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
            placeholder="Write a fresh description from the product's actual facts (size, material, variants). Do not paraphrase the Indonesian text on the left."
          />
          <span className="mt-1 block text-xs text-neutral-500">
            {(draft.description_en.value ?? '').trim().length} /{' '}
            {EN_DESCRIPTION_MIN_LENGTH} chars minimum
          </span>
        </label>

        {/* Category */}
        <label className="mb-4 block">
          <span className="text-sm font-medium text-neutral-800">Category</span>
          <select
            value={draft.category_slug.value ?? ''}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
          >
            <option value="">— select —</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        {/* Country */}
        <fieldset className="mb-4">
          <legend className="text-sm font-medium text-neutral-800">
            Country of manufacture
          </legend>
          <div className="mt-1 space-y-1 text-sm">
            <label className="flex gap-2">
              <input
                type="radio"
                name="country"
                checked={draft.country_of_manufacture.value === 'Indonesia'}
                onChange={() => setCountry('Indonesia')}
              />
              <span>
                Indonesia (I have verified this item is made in Indonesia)
              </span>
            </label>
            <label className="flex gap-2">
              <input
                type="radio"
                name="country"
                checked={draft.country_of_manufacture.value === 'other'}
                onChange={() => setCountry('other')}
              />
              <span>Imported — do not publish as Indonesia-made</span>
            </label>
            <label className="flex gap-2">
              <input
                type="radio"
                name="country"
                checked={draft.country_of_manufacture.value === null}
                onChange={() => setCountry(null)}
              />
              <span>Unknown</span>
            </label>
          </div>
        </fieldset>

        {/* Price */}
        <label className="mb-2 block">
          <span className="text-sm font-medium text-neutral-800">
            Price (IDR, normal / RRP)
          </span>
          <input
            type="number"
            min={0}
            value={draft.price_idr_normal.value ?? ''}
            onChange={(e) => setPrice(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
            placeholder="e.g. 199000"
          />
        </label>
        <label className="mb-4 block">
          <span className="text-sm font-medium text-neutral-800">Price basis</span>
          <select
            value={draft.price_basis}
            onChange={(e) => setPriceBasis(e.target.value as DraftPriceBasis)}
            className="mt-1 w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
          >
            <option value="indicative_reference">indicative_reference</option>
            <option value="supplier_confirmed">supplier_confirmed</option>
          </select>
          {draft.price_basis === 'supplier_confirmed' ? (
            <textarea
              value={draft.price_supplier_proof ?? ''}
              onChange={(e) => setSupplierProof(e.target.value)}
              rows={2}
              className="mt-2 w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
              placeholder="How / when did the supplier confirm?"
            />
          ) : null}
        </label>

        {/* Stock */}
        <label className="mb-2 block">
          <span className="text-sm font-medium text-neutral-800">Stock status</span>
          <select
            value={draft.stock_status.value ?? ''}
            onChange={(e) => setStockStatus(e.target.value as DraftStockStatus | '')}
            className="mt-1 w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
          >
            <option value="">— select —</option>
            <option value="in_stock">in_stock</option>
            <option value="out_of_stock">out_of_stock</option>
            <option value="made_to_order">made_to_order</option>
          </select>
        </label>
        <label className="mb-2 block">
          <span className="text-sm font-medium text-neutral-800">
            Stock count (optional)
          </span>
          <input
            type="number"
            min={0}
            value={draft.stock_count.value ?? ''}
            onChange={(e) => setStockCount(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
          />
        </label>
        <label className="mb-4 block">
          <span className="text-sm font-medium text-neutral-800">Stock basis</span>
          <select
            value={draft.stock_basis}
            onChange={(e) => setStockBasis(e.target.value as DraftStockBasis)}
            className="mt-1 w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
          >
            <option value="awaiting">awaiting</option>
            <option value="seller_declared">seller_declared</option>
            <option value="independently_verified">independently_verified</option>
            <option value="founder_attested">founder_attested</option>
          </select>
        </label>

        {/* Weight (required) + optional dimensions */}
        <label className="mb-2 block">
          <span className="text-sm font-medium text-neutral-800">
            Weight (grams) <span className="text-rose-600">*</span>
          </span>
          <input
            type="number"
            min={1}
            step={1}
            value={draft.weight_grams.value ?? ''}
            onChange={(e) => setWeightGrams(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
            placeholder="e.g. 850"
          />
          <span className="mt-1 block text-xs text-neutral-500">
            Required (positive integer). Used by the 1-Box weight-based
            shipping calculator on the cart.
          </span>
        </label>
        <fieldset className="mb-4">
          <legend className="text-sm font-medium text-neutral-800">
            Dimensions (cm, optional)
          </legend>
          <div className="mt-1 grid grid-cols-3 gap-2">
            {(['length', 'width', 'height'] as const).map((axis) => (
              <label key={axis} className="block text-xs text-neutral-600">
                <span className="capitalize">{axis}</span>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={draft.dimensions_cm?.[axis] ?? ''}
                  onChange={(e) => setDimension(axis, e.target.value)}
                  className="mt-0.5 w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
                />
              </label>
            ))}
          </div>
          <p className="mt-1 text-xs text-neutral-500">
            Displayed on the product page spec table only when all three
            are populated.
          </p>
        </fieldset>

        {/* Images */}
        <div className="mb-6">
          <h3 className="mb-2 text-sm font-medium text-neutral-800">
            Image rights
          </h3>
          <div className="space-y-2">
            {draft.images.map((img, i) => (
              <div
                key={i}
                className="flex items-start gap-2 rounded border border-neutral-200 p-2"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt=""
                  className="h-16 w-16 flex-none rounded object-contain"
                />
                <div className="flex-1 space-y-1 text-xs">
                  <select
                    value={img.rights_status}
                    onChange={(e) =>
                      updateImage(i, {
                        rights_status: e.target.value as DraftImageRightsStatus,
                      })
                    }
                    className="w-full rounded border border-neutral-300 px-1.5 py-1"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="OWNER_OVERRIDE_IMPORTED">
                      OWNER_OVERRIDE_IMPORTED
                    </option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                  <input
                    type="text"
                    value={img.rights_basis ?? ''}
                    onChange={(e) =>
                      updateImage(i, { rights_basis: e.target.value })
                    }
                    placeholder="rights basis (e.g. supplier_brand_free)"
                    className="w-full rounded border border-neutral-300 px-1.5 py-1"
                  />
                  <select
                    value={img.role}
                    onChange={(e) =>
                      updateImage(i, { role: e.target.value as DraftImageRole })
                    }
                    className="w-full rounded border border-neutral-300 px-1.5 py-1"
                  >
                    <option value="main">main</option>
                    <option value="gallery">gallery</option>
                    <option value="excluded">excluded</option>
                  </select>
                </div>
              </div>
            ))}
            {draft.images.length === 0 ? (
              <p className="text-xs text-rose-700">
                No images. Draft cannot publish.
              </p>
            ) : null}
          </div>
        </div>

        {/* Blocker checklist */}
        {blockers.length > 0 ? (
          <div className="mb-4 rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <div className="mb-1 font-medium">Still blocking publish:</div>
            <ul className="list-disc space-y-0.5 pl-5">
              {blockers.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="mb-4 rounded border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            All required fields attested. Ready to publish.
          </div>
        )}

        {/* Actions */}
        <div className="mb-3 flex gap-2">
          <button
            type="button"
            onClick={save}
            disabled={saveState === 'saving'}
            className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-800 hover:border-neutral-500 disabled:opacity-50"
          >
            {saveState === 'saving' ? 'Saving…' : 'Save draft'}
          </button>
          <button
            type="button"
            onClick={publish}
            disabled={!canPublish || saveState === 'saving'}
            className="rounded border border-emerald-500 bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:bg-neutral-300 disabled:border-neutral-300"
            title={canPublish ? '' : blockers.join('; ')}
          >
            Save &amp; Go Live
          </button>
        </div>

        {/* Publish-outcome summary */}
        <div className="text-xs text-neutral-600">
          {publicationMode === 'coming_soon' ? (
            <p>
              This will add the product to the public catalogue with
              <code> publication_mode: &apos;coming_soon&apos; </code>
              (public but not purchasable) because price_basis is
              &apos;indicative_reference&apos;. To unlock Add-to-Cart you need
              a supplier-confirmed wholesale price.
            </p>
          ) : (
            <p>
              This will add the product with
              <code> publication_mode: &apos;published&apos; </code>
              (purchasable) because price_basis is
              &apos;supplier_confirmed&apos; with proof attached. Requires
              every non-excluded image to be APPROVED.
            </p>
          )}
        </div>

        {serverError ? (
          <p className="mt-3 rounded border border-rose-300 bg-rose-50 p-2 text-xs text-rose-800">
            {serverError}
          </p>
        ) : null}
        {publishResult ? (
          <p className="mt-3 rounded border border-emerald-300 bg-emerald-50 p-2 text-xs text-emerald-800">
            {publishResult}
          </p>
        ) : null}
      </section>
    </div>
  );
}
