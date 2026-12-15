// src/app/hq/products/[productId]/image-review/_client.tsx
//
// HQ · Image-review client workflow.
// Owner directive 2026-12-14. Dev-only.
//
// Responsibilities:
//   - Display every original image + every admin-uploaded replacement.
//   - Per image: accept / reject toggle, set-as-main radio, warnings
//     chips (shown but non-blocking), notes.
//   - Replace an original with an uploaded supplier photograph.
//   - Restore-original (clears every decision + replacement for the
//     product; files on disk untouched).
//   - Record rights_status separately from image-quality decisions, and
//     reject VERIFIED without evidence notes.
//   - Flag counterfeit / spec / brand concerns.
//
// All mutations go through /api/hq-dev/products/:productId/image-review
// (or image-replace for uploads). The server re-validates everything.

'use client';

import Link from 'next/link';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  IMAGE_WARNING_VALUES,
  RIGHTS_STATUS_VALUES,
  type ImImageDecision,
  type ImImageReplacement,
  type ImImageRightsStatus,
  type ImImageWarning,
  type ImProductImageReview,
} from '@/lib/im-cart/hq-image-review-types';

type LibraryManifestItem = {
  slug: string;
  idx: number;
  source_url: string;
  download_ok: boolean;
  bytes: number | null;
  width: number | null;
  height: number | null;
  md5: string | null;
  phash_hex: string | null;
};

const WARNING_STYLE: Record<ImImageWarning, string> = {
  WATERMARK: 'bg-orange-900/50 text-orange-200 border-orange-500/40',
  SELLER_BRANDING: 'bg-amber-900/50 text-amber-200 border-amber-500/40',
  PROMOTIONAL_OVERLAY: 'bg-red-900/50 text-red-200 border-red-500/40',
  UNCLEAR: 'bg-purple-900/50 text-purple-200 border-purple-500/40',
};

const RIGHTS_STYLE: Record<ImImageRightsStatus, string> = {
  UNVERIFIED: 'bg-amber-900/50 text-amber-200 border-amber-500/40',
  EVIDENCE_PENDING: 'bg-sky-900/50 text-sky-200 border-sky-500/40',
  VERIFIED: 'bg-emerald-900/50 text-emerald-200 border-emerald-500/40',
};

function formatKB(bytes: number | null): string {
  if (bytes == null) return '—';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('read failed'));
    reader.readAsDataURL(file);
  });
}

export function HqImageReviewClient({
  productId,
  originals,
  initialReview,
}: {
  productId: string;
  originals: LibraryManifestItem[];
  initialReview: ImProductImageReview;
}) {
  const [review, setReview] = useState<ImProductImageReview>(initialReview);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<number | 'addition' | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Rights-tab local state (buffered until the admin clicks Save).
  const [rightsDraft, setRightsDraft] = useState({
    rights_status: initialReview.rights_status,
    rights_evidence_notes: initialReview.rights_evidence_notes ?? '',
    counterfeit_flag: initialReview.counterfeit_flag,
    counterfeit_notes: initialReview.counterfeit_notes ?? '',
    spec_concerns: initialReview.spec_concerns ?? '',
    brand_identity_concerns: initialReview.brand_identity_concerns ?? '',
  });

  const decisionFor = useCallback(
    (idx: number): ImImageDecision => {
      return (
        review.decisions[String(idx)] ?? {
          accepted: false,
          rejected: false,
          warnings: [],
          notes: null,
        }
      );
    },
    [review.decisions],
  );

  const isMainOriginal = useCallback(
    (idx: number) =>
      review.main?.kind === 'original' && review.main.idx === idx,
    [review.main],
  );
  const isMainReplacement = useCallback(
    (id: string) =>
      review.main?.kind === 'replacement' && review.main.id === id,
    [review.main],
  );

  const patchReview = useCallback(
    async (body: Record<string, unknown>) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/hq-dev/products/${productId}/image-review`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          },
        );
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        setReview(data.review as ImProductImageReview);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [productId],
  );

  const toggleAccept = (idx: number) => {
    const d = decisionFor(idx);
    void patchReview({ per_image: { [idx]: { accepted: !d.accepted } } });
  };
  const toggleReject = (idx: number) => {
    const d = decisionFor(idx);
    void patchReview({ per_image: { [idx]: { rejected: !d.rejected } } });
  };
  const toggleWarning = (idx: number, w: ImImageWarning) => {
    const d = decisionFor(idx);
    const next = d.warnings.includes(w)
      ? d.warnings.filter((x) => x !== w)
      : [...d.warnings, w];
    void patchReview({ per_image: { [idx]: { warnings: next } } });
  };
  const setMainOriginal = (idx: number) => {
    void patchReview({ main: { kind: 'original', idx } });
  };
  const setMainReplacement = (id: string) => {
    void patchReview({ main: { kind: 'replacement', id } });
  };
  const clearMain = () => {
    void patchReview({ main: null });
  };

  const restoreOriginal = async () => {
    if (
      !window.confirm(
        'Restore-original clears every per-image decision AND every uploaded replacement reference for this product. The original files on disk are NOT changed. Continue?',
      )
    ) {
      return;
    }
    await patchReview({ action: 'restore-original' });
    // Reset the rights-draft tab too so the UI mirrors the wipe.
    setRightsDraft({
      rights_status: 'UNVERIFIED',
      rights_evidence_notes: '',
      counterfeit_flag: false,
      counterfeit_notes: '',
      spec_concerns: '',
      brand_identity_concerns: '',
    });
    // Note: patchReview already updates `review` — but the restore
    // action overwrites decisions+replacements+main and preserves the
    // rights block on the server side. If the admin wants to clear
    // rights too, they can do it from the rights tab.
  };

  const handleReplace = async (replacesIdx: number | null) => {
    fileInputRef.current?.click();
    setReplaceTarget(replacesIdx ?? 'addition');
  };

  const onFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // let the same file re-trigger later
    if (!file) return;
    const target = replaceTarget;
    setReplaceTarget(null);
    if (file.size > 8 * 1024 * 1024) {
      setError('File too large (max 8 MB).');
      return;
    }
    if (!/^image\/(jpeg|png)$/.test(file.type)) {
      setError('Only image/jpeg or image/png.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await fetch(
        `/api/hq-dev/products/${productId}/image-replace`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            replacement_image_data_url: dataUrl,
            replaces_idx: target === 'addition' ? null : target,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setReview(data.review as ImProductImageReview);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const saveRights = async () => {
    const body: Record<string, unknown> = {
      rights_status: rightsDraft.rights_status,
      rights_evidence_notes: rightsDraft.rights_evidence_notes.trim() || null,
      counterfeit_flag: rightsDraft.counterfeit_flag,
      counterfeit_notes: rightsDraft.counterfeit_notes.trim() || null,
      spec_concerns: rightsDraft.spec_concerns.trim() || null,
      brand_identity_concerns: rightsDraft.brand_identity_concerns.trim() || null,
    };
    await patchReview(body);
  };

  const proposedGalleryCount = useMemo(() => {
    let n = 0;
    for (const o of originals) {
      if (o.download_ok && !decisionFor(o.idx).rejected) n += 1;
    }
    n += review.replacements.length;
    return n;
  }, [originals, review.replacements, decisionFor]);

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png"
        className="hidden"
        onChange={onFilePicked}
      />

      <section className="rounded-md border border-amber-500/40 bg-amber-900/15 p-3 text-[0.72rem] text-brand-cream/80">
        HQ-INTERNAL display only. Warnings are shown but never block
        internal review. Rights verification is a <strong>separate</strong>{' '}
        decision — never promote to VERIFIED without recorded evidence.
        Original files on disk are never modified by this workflow.
      </section>

      <section className="flex flex-wrap items-center gap-3 rounded-md border border-brand-card-border/60 bg-brand-navy/30 p-3 text-[0.72rem]">
        <span className="text-brand-cream/80">
          Proposed customer gallery:{' '}
          <span className="font-semibold text-brand-gold">
            {proposedGalleryCount}
          </span>{' '}
          images
          {review.main ? (
            <>
              {' '}
              · main set{' '}
              <span className="text-emerald-300">
                ({review.main.kind}
                {review.main.kind === 'original'
                  ? ` ${review.main.idx}`
                  : ` ${review.main.id}`}
                )
              </span>
            </>
          ) : (
            <span className="text-amber-300"> · main NOT SET</span>
          )}
        </span>
        <button
          type="button"
          onClick={() => handleReplace(null)}
          disabled={busy}
          className="rounded border border-brand-gold/50 px-2 py-1 text-brand-gold hover:bg-brand-gold/10 disabled:opacity-50"
        >
          + Add supplier photograph
        </button>
        {review.main && (
          <button
            type="button"
            onClick={clearMain}
            disabled={busy}
            className="rounded border border-brand-cream/30 px-2 py-1 text-brand-cream/70 hover:bg-brand-navy/50 disabled:opacity-50"
          >
            Clear main
          </button>
        )}
        <button
          type="button"
          onClick={restoreOriginal}
          disabled={busy}
          className="rounded border border-red-500/40 px-2 py-1 text-red-200 hover:bg-red-900/30 disabled:opacity-50"
        >
          Restore-original (clear decisions)
        </button>
      </section>

      {error && (
        <section className="rounded-md border border-red-500/50 bg-red-900/20 p-3 text-[0.78rem] text-red-200">
          {error}
        </section>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-brand-cream/70">
          Originals ({originals.length})
        </h2>
        {originals.length === 0 && (
          <p className="text-[0.75rem] text-brand-cream/60">
            No original images in the library for this product. Upload a
            supplier photograph above.
          </p>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {originals.map((o) => {
            const d = decisionFor(o.idx);
            const main = isMainOriginal(o.idx);
            return (
              <article
                key={o.idx}
                className={`rounded-md border p-3 ${
                  main
                    ? 'border-brand-gold/60 bg-brand-gold/5'
                    : d.rejected
                    ? 'border-red-500/40 bg-red-900/10'
                    : d.accepted
                    ? 'border-emerald-500/40 bg-emerald-900/10'
                    : 'border-brand-card-border/60 bg-brand-navy/30'
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[0.72rem] font-semibold text-brand-cream/80">
                    #{o.idx}
                    {main && (
                      <span className="ml-2 rounded bg-brand-gold/20 px-1.5 py-0.5 text-[0.6rem] uppercase text-brand-gold">
                        MAIN
                      </span>
                    )}
                  </span>
                  <span className="text-[0.6rem] text-brand-cream/50">
                    {o.width ?? '—'}×{o.height ?? '—'} · {formatKB(o.bytes)}
                  </span>
                </div>
                {o.download_ok ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/hq-dev/cycle4-image/${productId}/${o.idx}`}
                    alt={`${productId} original ${o.idx}`}
                    className="h-auto w-full rounded border border-brand-card-border/30 bg-brand-navy/60"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex aspect-square items-center justify-center rounded border border-red-500/40 bg-red-900/20 text-[0.7rem] text-red-200">
                    download failed
                  </div>
                )}

                <div className="mt-2 flex flex-wrap gap-1">
                  {IMAGE_WARNING_VALUES.map((w) => {
                    const on = d.warnings.includes(w);
                    return (
                      <button
                        key={w}
                        type="button"
                        onClick={() => toggleWarning(o.idx, w)}
                        disabled={busy}
                        className={`rounded border px-1.5 py-0.5 text-[0.55rem] font-semibold uppercase tracking-wide disabled:opacity-50 ${
                          on
                            ? WARNING_STYLE[w]
                            : 'border-brand-cream/20 bg-brand-navy/30 text-brand-cream/40'
                        }`}
                      >
                        {w.replace('_', ' ')}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2 grid grid-cols-2 gap-1 text-[0.65rem]">
                  <button
                    type="button"
                    onClick={() => toggleAccept(o.idx)}
                    disabled={busy}
                    className={`rounded border px-2 py-1 disabled:opacity-50 ${
                      d.accepted
                        ? 'border-emerald-500/60 bg-emerald-900/40 text-emerald-100'
                        : 'border-brand-cream/20 text-brand-cream/70 hover:bg-emerald-900/10'
                    }`}
                  >
                    {d.accepted ? '✓ accepted' : 'accept'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleReject(o.idx)}
                    disabled={busy}
                    className={`rounded border px-2 py-1 disabled:opacity-50 ${
                      d.rejected
                        ? 'border-red-500/60 bg-red-900/40 text-red-100'
                        : 'border-brand-cream/20 text-brand-cream/70 hover:bg-red-900/10'
                    }`}
                  >
                    {d.rejected ? '✗ rejected' : 'reject'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMainOriginal(o.idx)}
                    disabled={busy || d.rejected}
                    title={
                      d.rejected
                        ? 'Un-reject before setting as main'
                        : undefined
                    }
                    className={`rounded border px-2 py-1 disabled:opacity-50 ${
                      main
                        ? 'border-brand-gold/60 bg-brand-gold/20 text-brand-gold'
                        : 'border-brand-cream/20 text-brand-cream/70 hover:bg-brand-gold/10'
                    }`}
                  >
                    {main ? '★ main' : 'set main'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReplace(o.idx)}
                    disabled={busy}
                    className="rounded border border-brand-cream/20 px-2 py-1 text-brand-cream/70 hover:bg-brand-navy/40 disabled:opacity-50"
                  >
                    replace…
                  </button>
                </div>

                <details className="mt-2 text-[0.62rem] text-brand-cream/60">
                  <summary className="cursor-pointer select-none">
                    source + hashes
                  </summary>
                  <div className="mt-1 break-all">
                    <div>
                      <span className="text-brand-cream/40">src:</span>{' '}
                      {o.source_url}
                    </div>
                    <div>
                      <span className="text-brand-cream/40">md5:</span>{' '}
                      {o.md5 ?? '—'}
                    </div>
                    <div>
                      <span className="text-brand-cream/40">pHash:</span>{' '}
                      {o.phash_hex ?? '—'}
                    </div>
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      </section>

      {review.replacements.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-brand-cream/70">
            Admin-uploaded replacements ({review.replacements.length})
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {review.replacements.map((r: ImImageReplacement) => {
              const main = isMainReplacement(r.id);
              return (
                <article
                  key={r.id}
                  className={`rounded-md border p-3 ${
                    main
                      ? 'border-brand-gold/60 bg-brand-gold/5'
                      : 'border-sky-500/40 bg-sky-900/10'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[0.72rem] font-semibold text-sky-200">
                      Replacement {r.id}
                      {main && (
                        <span className="ml-2 rounded bg-brand-gold/20 px-1.5 py-0.5 text-[0.6rem] uppercase text-brand-gold">
                          MAIN
                        </span>
                      )}
                    </span>
                    <span className="text-[0.6rem] text-brand-cream/50">
                      {formatKB(r.bytes)}
                    </span>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/hq-dev/cycle4-image-replacement/${productId}/${r.id}`}
                    alt={`${productId} replacement ${r.id}`}
                    className="h-auto w-full rounded border border-brand-card-border/30 bg-brand-navy/60"
                    loading="lazy"
                  />
                  <div className="mt-2 text-[0.6rem] text-brand-cream/60">
                    Uploaded {new Date(r.uploaded_at).toLocaleString()} by{' '}
                    {r.uploaded_by}
                    {r.replaces_idx !== null && (
                      <> · replaces original #{r.replaces_idx}</>
                    )}
                  </div>
                  <div className="mt-2 flex gap-1 text-[0.65rem]">
                    <button
                      type="button"
                      onClick={() => setMainReplacement(r.id)}
                      disabled={busy}
                      className={`rounded border px-2 py-1 disabled:opacity-50 ${
                        main
                          ? 'border-brand-gold/60 bg-brand-gold/20 text-brand-gold'
                          : 'border-brand-cream/20 text-brand-cream/70 hover:bg-brand-gold/10'
                      }`}
                    >
                      {main ? '★ main' : 'set main'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section className="rounded-md border border-brand-card-border/60 bg-brand-navy/30 p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-brand-cream/70">
          Rights verification (SEPARATE from image-quality)
        </h2>
        <p className="mb-3 text-[0.72rem] text-brand-cream/60">
          Internal HQ display does not establish customer-facing
          publication permission. Set VERIFIED only when evidence is in
          hand (e.g. email, signed licence) — the server rejects VERIFIED
          without evidence notes.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-[0.72rem]">
            <span className="text-brand-cream/70">Rights status</span>
            <select
              value={rightsDraft.rights_status}
              onChange={(e) =>
                setRightsDraft((s) => ({
                  ...s,
                  rights_status: e.target.value as ImImageRightsStatus,
                }))
              }
              className="rounded border border-brand-card-border/60 bg-brand-navy/60 px-2 py-1 text-brand-cream"
            >
              {RIGHTS_STATUS_VALUES.map((s) => (
                <option key={s} value={s}>
                  {s.replace('_', ' ')}
                </option>
              ))}
            </select>
            <span
              className={`mt-1 inline-block w-fit rounded border px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide ${RIGHTS_STYLE[rightsDraft.rights_status]}`}
            >
              {rightsDraft.rights_status.replace('_', ' ')}
            </span>
          </label>
          <label className="flex flex-col gap-1 text-[0.72rem]">
            <span className="text-brand-cream/70">Evidence notes</span>
            <textarea
              value={rightsDraft.rights_evidence_notes}
              onChange={(e) =>
                setRightsDraft((s) => ({
                  ...s,
                  rights_evidence_notes: e.target.value,
                }))
              }
              rows={3}
              placeholder="e.g. email from <supplier> dated YYYY-MM-DD granting IM use of these 5 images."
              className="rounded border border-brand-card-border/60 bg-brand-navy/60 px-2 py-1 text-brand-cream"
            />
          </label>
          <label className="flex items-center gap-2 text-[0.72rem] sm:col-span-2">
            <input
              type="checkbox"
              checked={rightsDraft.counterfeit_flag}
              onChange={(e) =>
                setRightsDraft((s) => ({
                  ...s,
                  counterfeit_flag: e.target.checked,
                }))
              }
            />
            <span>
              Counterfeit / unlicensed-trademark concern (separate from
              image rights)
            </span>
          </label>
          {rightsDraft.counterfeit_flag && (
            <label className="flex flex-col gap-1 text-[0.72rem] sm:col-span-2">
              <span className="text-brand-cream/70">
                Counterfeit notes
              </span>
              <textarea
                value={rightsDraft.counterfeit_notes}
                onChange={(e) =>
                  setRightsDraft((s) => ({
                    ...s,
                    counterfeit_notes: e.target.value,
                  }))
                }
                rows={2}
                className="rounded border border-brand-card-border/60 bg-brand-navy/60 px-2 py-1 text-brand-cream"
              />
            </label>
          )}
          <label className="flex flex-col gap-1 text-[0.72rem]">
            <span className="text-brand-cream/70">Spec concerns</span>
            <textarea
              value={rightsDraft.spec_concerns}
              onChange={(e) =>
                setRightsDraft((s) => ({
                  ...s,
                  spec_concerns: e.target.value,
                }))
              }
              rows={2}
              className="rounded border border-brand-card-border/60 bg-brand-navy/60 px-2 py-1 text-brand-cream"
            />
          </label>
          <label className="flex flex-col gap-1 text-[0.72rem]">
            <span className="text-brand-cream/70">
              Brand-identity concerns
            </span>
            <textarea
              value={rightsDraft.brand_identity_concerns}
              onChange={(e) =>
                setRightsDraft((s) => ({
                  ...s,
                  brand_identity_concerns: e.target.value,
                }))
              }
              rows={2}
              className="rounded border border-brand-card-border/60 bg-brand-navy/60 px-2 py-1 text-brand-cream"
            />
          </label>
        </div>
        <div className="mt-3">
          <button
            type="button"
            onClick={saveRights}
            disabled={busy}
            className="rounded border border-brand-gold/60 bg-brand-gold/20 px-3 py-1.5 text-[0.75rem] font-semibold text-brand-gold hover:bg-brand-gold/30 disabled:opacity-50"
          >
            Save rights + flags
          </button>
        </div>
      </section>

      <section className="rounded-md border border-brand-card-border/50 bg-brand-navy/20 p-3 text-[0.7rem] text-brand-cream/60">
        Image editing (crop, mark-up) lives on the main product edit
        page:{' '}
        <Link
          href={`/hq/products/${productId}`}
          className="text-brand-gold hover:underline"
        >
          /hq/products/{productId}
        </Link>
        . That editor saves edits as new versioned files and never
        overwrites originals.
      </section>
    </div>
  );
}
