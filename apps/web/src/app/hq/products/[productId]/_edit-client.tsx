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
import type {
  ImImageHistoryEntry,
  ImProductOverride,
  ImSellingPointDraft,
} from '@/lib/im-cart/hq-overrides';
import { HqImageEditorDialog } from './_image-editor';
import { HqImageEnlargeDialog } from './_image-enlarge';

type CategoryOption = {
  slug: string;
  label: string;
  parent_slug: string | null;
};

type ImageEditorState = {
  index: number;
  source_url: string;
} | null;

// Enlarged-preview dialog state. When set, the click-to-enlarge modal
// is open; from there the admin picks Replace or Edit.
type ImageEnlargeState = {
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
  // Owner directive 2026-12-15 — brand/manufacturer attribution. Empty
  // string in the input means "no brand" and is sent as null on save
  // (the PATCH validator rejects empty strings — null is the "clear" wire
  // value). Never inferred from seller shop / marketplace handle; admin
  // types the real brand or leaves blank.
  const [brand, setBrand] = useState(
    typeof product.brand === 'string' ? product.brand : '',
  );
  const [shortDescription, setShortDescription] = useState(
    product.short_description,
  );
  const [longDescription, setLongDescription] = useState(
    product.long_description,
  );
  // "Why this product" bullets — up to 3 short strong reasons rendered
  // above the price on the product page. Stored as a fixed-length 3-slot
  // array in local state so the three inputs stay side-by-side; empty
  // slots are stripped before send.
  const initialSellingPoints: [string, string, string] = [
    product.selling_points?.[0] ?? '',
    product.selling_points?.[1] ?? '',
    product.selling_points?.[2] ?? '',
  ];
  const [sellingPoints, setSellingPoints] =
    useState<[string, string, string]>(initialSellingPoints);

  // Owner decision 2026-12-15 — SUPERVISED SELLING-POINT DRAFTS.
  // Draft bullets live on the override (`selling_points_draft`) and
  // never render publicly until the admin approves them. State mirrors
  // the override list; Approve promotes the bullet's text into the
  // matching sellingPoints slot and marks the draft `approved`. Reject
  // marks it `rejected`. Edit flips to an inline textarea; saving the
  // edit stamps `edited` and bumps `reviewed_by/reviewed_at`.
  const [draftBullets, setDraftBullets] = useState<ImSellingPointDraft[]>(
    (override?.selling_points_draft ?? []).map((d) => ({ ...d })),
  );
  const [draftEditingIdx, setDraftEditingIdx] = useState<number | null>(null);
  const [draftEditText, setDraftEditText] = useState('');

  function approveDraft(i: number) {
    setDraftBullets((prev) => {
      const next = prev.map((d) => ({ ...d }));
      if (!next[i]) return prev;
      next[i] = {
        ...next[i],
        status: 'approved',
        reviewed_at: new Date().toISOString(),
      };
      return next;
    });
    // Promote the approved text into the first empty slot of the
    // public selling_points array (or the matching index if free).
    setSellingPoints((prev) => {
      const nextPts: [string, string, string] = [...prev];
      const target =
        nextPts[i]?.trim() === ''
          ? i
          : nextPts.findIndex((s) => s.trim() === '');
      if (target >= 0 && target < 3) {
        nextPts[target] = draftBullets[i]?.text ?? '';
      }
      return nextPts;
    });
  }
  function rejectDraft(i: number) {
    setDraftBullets((prev) => {
      const next = prev.map((d) => ({ ...d }));
      if (!next[i]) return prev;
      next[i] = {
        ...next[i],
        status: 'rejected',
        reviewed_at: new Date().toISOString(),
      };
      return next;
    });
  }
  function startEditDraft(i: number) {
    setDraftEditingIdx(i);
    setDraftEditText(draftBullets[i]?.text ?? '');
  }
  function commitEditDraft() {
    if (draftEditingIdx === null) return;
    const idx = draftEditingIdx;
    const trimmed = draftEditText.trim();
    setDraftBullets((prev) => {
      const next = prev.map((d) => ({ ...d }));
      if (!next[idx]) return prev;
      next[idx] = {
        ...next[idx],
        text: trimmed.slice(0, 80),
        status: trimmed === prev[idx]?.text ? next[idx].status : 'edited',
        reviewed_at: new Date().toISOString(),
      };
      return next;
    });
    setDraftEditingIdx(null);
    setDraftEditText('');
  }
  function cancelEditDraft() {
    setDraftEditingIdx(null);
    setDraftEditText('');
  }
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
  const [imageHistory, setImageHistory] = useState<ImImageHistoryEntry[]>(
    override?.image_history ? [...override.image_history] : [],
  );
  const [isActive, setIsActive] = useState<boolean>(
    override?.is_active !== false,
  );

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ImageEditorState>(null);
  const [enlarging, setEnlarging] = useState<ImageEnlargeState>(null);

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
      // Owner directive 2026-12-15 — brand. Local empty input ↔ catalogue
      // null. When the admin clears the field we send literal `null` to
      // the validator (empty strings are rejected). A whitespace-only
      // input is normalised to null here so we don't trip the server-side
      // non-empty check.
      {
        const trimmedBrand = brand.trim();
        const nextBrand: string | null =
          trimmedBrand.length === 0 ? null : trimmedBrand;
        const currentBrand: string | null =
          typeof product.brand === 'string' && product.brand.length > 0
            ? product.brand
            : null;
        if (nextBrand !== currentBrand) {
          patch.brand = nextBrand;
        }
      }
      if (shortDescription !== product.short_description) {
        patch.short_description = shortDescription;
      }
      if (longDescription !== product.long_description) {
        patch.long_description = longDescription;
      }
      // Selling points — compare the trimmed, non-empty projection to
      // the merged catalogue value. Diff only when the list actually
      // differs so a touch-and-save of the three empty slots on a
      // product that never had points doesn't ship a no-op PATCH.
      const trimmedPoints = sellingPoints
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      const basePoints = (product.selling_points ?? []).map((s) => s.trim());
      const pointsDiffer =
        trimmedPoints.length !== basePoints.length ||
        trimmedPoints.some((p, i) => p !== basePoints[i]);
      if (pointsDiffer) {
        if (trimmedPoints.some((p) => p.length > 80)) {
          throw new Error('Each selling point must be ≤ 80 characters.');
        }
        patch.selling_points = trimmedPoints;
      }
      // Draft bullets — diff against the override so an unopened edit
      // page doesn't rewrite them on save.
      const draftBefore = JSON.stringify(
        override?.selling_points_draft ?? null,
      );
      const draftAfter = JSON.stringify(draftBullets);
      if (draftBefore !== draftAfter) {
        patch.selling_points_draft = draftBullets;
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

      // image_history: include whenever it differs from what was loaded.
      // This is how a session's edits become persistently restorable —
      // the entries live in the override JSON and are read back the next
      // time the admin opens this product.
      const loadedHistory = override?.image_history ?? [];
      const historyDiffers =
        imageHistory.length !== loadedHistory.length ||
        imageHistory.some((h, i) => {
          const prev = loadedHistory[i];
          return (
            !prev ||
            prev.url !== h.url ||
            prev.original_url !== h.original_url ||
            prev.saved_at !== h.saved_at ||
            prev.saved_by !== h.saved_by
          );
        });
      if (historyDiffers) patch.image_history = imageHistory;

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

  function openEnlarge(index: number) {
    const src = imageUrls[index];
    if (!src) return;
    setEnlarging({ index, source_url: src });
  }

  /** Persist the current image_urls + image_history to the override JSON
   *  immediately. Called by the editor + replace flows so admins don't
   *  have to click the outer "Save changes" afterwards — a single click
   *  on "Save as new version" (or Replace) writes the file AND updates
   *  the override in one action. Errors surface in the shared error
   *  banner; local state is still up to date so a retry via the outer
   *  "Save changes" button will re-send. */
  async function persistImageChange(
    nextUrls: string[],
    nextHistory: ImImageHistoryEntry[],
  ) {
    try {
      const res = await fetch(`/api/hq-dev/products/${product.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          'x-hq-dev-user': 'hq-dev-ui',
        },
        body: JSON.stringify({
          image_urls: nextUrls,
          image_history: nextHistory,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error ?? `HTTP ${res.status}`);
      }
      setMessage('Image saved to product.');
      router.refresh();
    } catch (err) {
      setError(
        `Image file was written on disk but the product override did not update: ${
          err instanceof Error ? err.message : String(err)
        }. Click "Save changes" below to retry persistence.`,
      );
    }
  }

  /** Replace behaviour (owner-sealed 2026-12-14): the uploaded image
   *  REPLACES the image at `replaceIndex` in place. The original file on
   *  disk is still kept (the API wrote a new file next to it) and a
   *  history row is recorded so "Restore original" continues to work.
   *  Persists the override immediately so the admin does not need a
   *  second "Save changes" click to commit the change. */
  async function handleImageReplaced(savedUrl: string, replaceIndex: number) {
    const sourceUrl = imageUrls[replaceIndex] ?? '';
    const chainedOriginal =
      imageHistory.find((h) => h.url === sourceUrl)?.original_url ?? sourceUrl;
    const nextUrls = [...imageUrls];
    nextUrls[replaceIndex] = savedUrl;

    let nextHistory = imageHistory;
    if (!imageHistory.some((h) => h.url === savedUrl)) {
      const entry: ImImageHistoryEntry = {
        url: savedUrl,
        original_url: chainedOriginal,
        saved_at: new Date().toISOString(),
        saved_by: 'hq-dev-ui',
      };
      nextHistory = [...imageHistory, entry];
      if (nextHistory.length > 100) {
        nextHistory = nextHistory.slice(nextHistory.length - 100);
      }
    }

    setImageUrls(nextUrls);
    setImageHistory(nextHistory);
    setEnlarging(null);
    setError(null);
    setMessage(null);
    await persistImageChange(nextUrls, nextHistory);
  }

  async function handleImageEditorSaved(savedUrl: string, replaceIndex: number) {
    // Insert the edited image immediately after the original so the
    // admin can compare — then collapse down by deleting the original if
    // desired via the row's "Delete" button. Keeping both preserves the
    // "original is always recoverable" promise even inside this session.
    const sourceUrl = imageUrls[replaceIndex] ?? '';
    // Resolve the "true original": if sourceUrl was itself derived from
    // an earlier edit, point back to its own original_url so a chain of
    // edits all restore to the same root file.
    const chainedOriginal =
      imageHistory.find((h) => h.url === sourceUrl)?.original_url ?? sourceUrl;
    const nextUrls = [...imageUrls];
    nextUrls.splice(replaceIndex + 1, 0, savedUrl);

    let nextHistory = imageHistory;
    // De-dupe: if this savedUrl already has a row, don't double-record.
    if (!imageHistory.some((h) => h.url === savedUrl)) {
      const entry: ImImageHistoryEntry = {
        url: savedUrl,
        original_url: chainedOriginal,
        saved_at: new Date().toISOString(),
        saved_by: 'hq-dev-ui',
      };
      nextHistory = [...imageHistory, entry];
      // Cap at 100 to match the server validator.
      if (nextHistory.length > 100) {
        nextHistory = nextHistory.slice(nextHistory.length - 100);
      }
    }

    setImageUrls(nextUrls);
    setImageHistory(nextHistory);
    setEditing(null);
    setError(null);
    setMessage(null);
    await persistImageChange(nextUrls, nextHistory);
  }

  /** True if `url` is a derived image whose original is recoverable. */
  function historyEntryFor(url: string): ImImageHistoryEntry | undefined {
    return imageHistory.find((h) => h.url === url);
  }

  /** Replace a derived image in the list with its original_url (in place).
   *  The derived URL is removed; the original is inserted at the same
   *  index. If the original is already elsewhere in the list we just
   *  remove the derived row to avoid a duplicate. */
  function restoreOriginal(index: number) {
    const current = imageUrls[index];
    if (!current) return;
    const entry = historyEntryFor(current);
    if (!entry) return;
    setImageUrls((prev) => {
      const next = [...prev];
      if (next.includes(entry.original_url)) {
        next.splice(index, 1);
      } else {
        next.splice(index, 1, entry.original_url);
      }
      return next;
    });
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

          <Field label="Brand (optional — leave blank for none)">
            <input
              className={inputCls}
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              maxLength={100}
              placeholder="e.g. Chicmore"
            />
            <p className="mt-1 text-xs text-brand-cream/60">
              Shown as the first spec row on the product page. Never infer
              from a seller shop name or marketplace handle — type the real
              brand or leave blank.
            </p>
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

          {draftBullets.length > 0 ? (
            <Field label="Selling-point drafts (HQ approval — not public until approved)">
              <ul className="flex flex-col gap-2">
                {draftBullets.map((d, i) => {
                  const noEvidence = !d.evidence || d.evidence.length === 0;
                  const statusColour =
                    d.status === 'approved'
                      ? 'text-emerald-300 border-emerald-500/40'
                      : d.status === 'rejected'
                        ? 'text-rose-300 border-rose-500/40'
                        : d.status === 'edited'
                          ? 'text-amber-300 border-amber-500/40'
                          : 'text-brand-cream/80 border-brand-card-border';
                  const isEditing = draftEditingIdx === i;
                  return (
                    <li
                      key={d.id}
                      data-im-draft-bullet-id={d.id}
                      data-im-draft-bullet-status={d.status}
                      className={`flex flex-col gap-1 rounded-md border p-2 ${statusColour}`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[0.7rem] uppercase tracking-wide">
                        <span>
                          {d.status}
                          {noEvidence ? ' · manual review' : ''}
                        </span>
                        <span className="text-brand-cream/50">
                          evidence: {d.evidence?.join(', ') || 'none'}
                        </span>
                      </div>
                      {isEditing ? (
                        <>
                          <textarea
                            rows={2}
                            maxLength={80}
                            className={textareaCls}
                            value={draftEditText}
                            onChange={(e) => setDraftEditText(e.target.value)}
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={commitEditDraft}
                              className="rounded-md bg-brand-gold px-3 py-1 text-xs font-bold text-brand-navy"
                            >
                              Save edit
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditDraft}
                              className="rounded-md border border-brand-card-border px-3 py-1 text-xs font-bold text-brand-cream/80"
                            >
                              Cancel
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="text-sm text-brand-cream">{d.text}</p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => approveDraft(i)}
                              disabled={noEvidence || d.status === 'approved'}
                              className="rounded-md bg-emerald-500/80 px-3 py-1 text-xs font-bold text-brand-navy disabled:cursor-not-allowed disabled:opacity-50"
                              title={
                                noEvidence
                                  ? 'Hand-edit this bullet first — no attested evidence is recorded.'
                                  : 'Approve and promote into the public selling_points list.'
                              }
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditDraft(i)}
                              className="rounded-md border border-brand-card-border px-3 py-1 text-xs font-bold text-brand-cream/80"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => rejectDraft(i)}
                              disabled={d.status === 'rejected'}
                              className="rounded-md border border-rose-500/50 px-3 py-1 text-xs font-bold text-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-[0.68rem] text-brand-cream/55">
                Drafts generated from attested product fields on 2026-12-15.
                Approvals promote bullets into the public &quot;Why this
                product&quot; list on save. Bullets without evidence require a
                hand-edit before they can be approved — the generator never
                fabricates to reach three.
              </p>
            </Field>
          ) : null}

          <Field label="Why this product (up to 3 short bullets, max 80 chars each)">
            <div className="flex flex-col gap-2">
              {[0, 1, 2].map((i) => (
                <input
                  key={i}
                  type="text"
                  maxLength={80}
                  className={inputCls}
                  placeholder={`Reason ${i + 1}${i === 0 ? ' — e.g. temperature-controlled for solder joints that last' : ''}`}
                  value={sellingPoints[i]}
                  onChange={(e) =>
                    setSellingPoints((prev) => {
                      const next: [string, string, string] = [...prev];
                      next[i] = e.target.value;
                      return next;
                    })
                  }
                />
              ))}
            </div>
            <p className="mt-1 text-[0.68rem] text-brand-cream/50">
              Rendered as a 3-row list above the price on the product page.
              Leave blank to hide. Write fresh — do not copy seller marketing
              copy or make claims the supplier has not confirmed.
            </p>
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
          {imageUrls.map((url, i) => {
            const history = historyEntryFor(url);
            const isDerived = Boolean(history);
            return (
            <li
              key={`${url}-${i}`}
              className="rounded border border-brand-card-border/60 bg-brand-navy/40 p-2"
            >
              <button
                type="button"
                onClick={() => openEnlarge(i)}
                className="relative block aspect-square w-full overflow-hidden rounded bg-black/40 ring-brand-gold/60 transition hover:ring-2 focus:outline-none focus-visible:ring-2"
                title="Click to enlarge, then replace or edit"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`image ${i + 1}`}
                  className="h-full w-full object-contain"
                />
                {isDerived && (
                  <span
                    className="absolute left-1 top-1 rounded bg-brand-navy/80 px-1.5 py-0.5 text-[0.6rem] uppercase tracking-wide text-brand-gold"
                    title={`Edited from ${history!.original_url}`}
                  >
                    edited
                  </span>
                )}
              </button>
              <div className="mt-1 break-all text-[0.65rem] text-brand-cream/60">
                {url}
              </div>
              {isDerived && (
                <div className="mt-0.5 break-all text-[0.6rem] text-brand-cream/40">
                  original: {history!.original_url}
                </div>
              )}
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
                {isDerived && (
                  <button
                    type="button"
                    className={btnCls}
                    onClick={() => restoreOriginal(i)}
                    title="Replace this edited image with its original. The derived file stays on disk and in history — this is non-destructive."
                  >
                    Restore original
                  </button>
                )}
                <button
                  type="button"
                  className={btnDangerCls}
                  onClick={() => removeImage(i)}
                >
                  Delete
                </button>
              </div>
            </li>
            );
          })}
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

      {enlarging && !editing && (
        <HqImageEnlargeDialog
          productId={product.id}
          sourceUrl={enlarging.source_url}
          sourceIndex={enlarging.index}
          onClose={() => setEnlarging(null)}
          onEdit={() => {
            // Hand off to the full editor; close the enlarge dialog.
            setEditing({
              index: enlarging.index,
              source_url: enlarging.source_url,
            });
            setEnlarging(null);
          }}
          onReplaced={handleImageReplaced}
        />
      )}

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
