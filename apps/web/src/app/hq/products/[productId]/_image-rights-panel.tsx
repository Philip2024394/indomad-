// src/app/hq/products/[productId]/_image-rights-panel.tsx
//
// HQ · Image rights decision panel (client component).
// Owner directive 2026-12-14 — HQ must record a per-image rights decision
// before a product can advance past RIGHTS_REVIEW_REQUIRED. No image is
// published publicly without an APPROVED row and a basis.
//
// Status semantics:
//   PENDING   — default. Not publishable.
//   APPROVED  — publishable. Requires a non-null rights_basis.
//   REJECTED  — excluded. Image stays on disk + in audit but never public.
//
// `all_verified` is derived server-side (computeAllVerified) — it is NEVER
// hand-flipped here. The admin's only levers are per-image role / status /
// basis / marking / note.

'use client';

import { useState } from 'react';
import type {
  ImImageRightsDecision,
  ImImageRightsFile,
  ImImageRightsStatus,
  ImImageRightsBasis,
  ImImageRole,
} from '@/lib/im-cart/hq-overrides';

const STATUS_OPTIONS: ImImageRightsStatus[] = ['PENDING', 'APPROVED', 'REJECTED'];
const BASIS_OPTIONS: Array<{ value: ImImageRightsBasis; label: string }> = [
  { value: 'own_brand_photography', label: 'Own-brand photography' },
  { value: 'supplier_brand_free', label: 'Supplier source (no third-party branding)' },
  { value: 'explicit_publish_permission', label: 'Explicit written publish permission' },
  { value: 'temporary_placeholder', label: 'Temporary placeholder (not public)' },
];
const ROLE_OPTIONS: ImImageRole[] = ['main', 'gallery', 'excluded'];

type DraftDecision = ImImageRightsDecision & { _dirty?: boolean };

const STATUS_PILL: Record<ImImageRightsStatus, string> = {
  PENDING: 'border-amber-500/60 bg-amber-900/30 text-amber-200',
  APPROVED: 'border-emerald-500/60 bg-emerald-900/30 text-emerald-200',
  REJECTED: 'border-rose-500/60 bg-rose-900/30 text-rose-200',
};

export function HqImageRightsPanel({
  productId,
  initial,
}: {
  productId: string;
  initial: ImImageRightsFile | null;
}) {
  const [file, setFile] = useState<ImImageRightsFile | null>(initial);
  const [drafts, setDrafts] = useState<DraftDecision[]>(initial?.decisions ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirtyRows = drafts.filter((d) => d._dirty);
  const hasChanges = dirtyRows.length > 0;

  function updateRow(idx: number, patch: Partial<ImImageRightsDecision>) {
    setDrafts((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], ...patch, _dirty: true } as DraftDecision;
      return next;
    });
  }

  async function save() {
    if (!hasChanges) return;
    setBusy(true);
    setError(null);
    try {
      const resp = await fetch(
        `/api/hq-dev/products/${encodeURIComponent(productId)}/image-rights`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            decisions: dirtyRows.map((d) => ({
              url: d.url,
              role: d.role,
              marketplace_marking_visible: d.marketplace_marking_visible,
              rights_status: d.rights_status,
              rights_basis: d.rights_basis,
              note: d.note ?? '',
            })),
          }),
        },
      );
      const json = (await resp.json()) as {
        ok: boolean;
        error?: string;
        override?: { image_rights?: ImImageRightsFile };
      };
      if (!resp.ok || !json.ok) {
        throw new Error(json.error ?? `HTTP ${resp.status}`);
      }
      const nextFile = json.override?.image_rights ?? null;
      setFile(nextFile);
      setDrafts(nextFile?.decisions ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (drafts.length === 0) {
    return (
      <section className="mb-6 rounded-lg border border-brand-gold/20 bg-brand-navy/60 p-4">
        <h2 className="text-sm font-semibold text-brand-gold">Image rights decisions</h2>
        <p className="mt-2 text-[0.78rem] text-brand-cream/60">
          No image-rights decisions recorded. Seed the override with{' '}
          <code className="font-mono">image_rights.decisions</code> before using this panel.
        </p>
      </section>
    );
  }

  return (
    <section className="mb-6 rounded-lg border border-brand-gold/20 bg-brand-navy/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-brand-gold">
          Image rights decisions · {drafts.length} image{drafts.length === 1 ? '' : 's'}
        </h2>
        <div className="text-[0.72rem] text-brand-cream/70">
          all_verified:{' '}
          <span
            className={
              file?.all_verified ? 'text-emerald-300 font-semibold' : 'text-amber-300 font-semibold'
            }
          >
            {file?.all_verified ? 'true' : 'false'}
          </span>
        </div>
      </div>

      <p className="mb-3 text-[0.72rem] text-brand-cream/60">
        PENDING images are never public. APPROVED requires a basis. Excluded images stay in HQ
        audit but drop out of the public gallery. Changes save per-batch via the dev API.
      </p>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] text-[0.76rem]">
          <thead className="text-[0.68rem] uppercase tracking-wide text-brand-cream/60">
            <tr>
              <th className="px-2 py-1 text-left">Image</th>
              <th className="px-2 py-1 text-left">Role</th>
              <th className="px-2 py-1 text-left">Marking</th>
              <th className="px-2 py-1 text-left">Status</th>
              <th className="px-2 py-1 text-left">Basis</th>
              <th className="px-2 py-1 text-left">Note</th>
            </tr>
          </thead>
          <tbody>
            {drafts.map((d, i) => (
              <tr
                key={d.url}
                className={`border-t border-brand-cream/10 align-top ${d._dirty ? 'bg-brand-gold/5' : ''}`}
              >
                <td className="px-2 py-2">
                  {/* Thumbnail — plain <img> keeps the panel server-independent;
                      Next/Image would need explicit dimensions and loader config. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={d.url}
                    alt={`image ${i + 1}`}
                    className="h-12 w-12 rounded border border-brand-cream/20 object-contain"
                  />
                  <div className="mt-1 max-w-[12rem] truncate text-[0.62rem] text-brand-cream/50">
                    {d.url}
                  </div>
                </td>
                <td className="px-2 py-2">
                  <select
                    value={d.role}
                    onChange={(e) => updateRow(i, { role: e.target.value as ImImageRole })}
                    className="rounded border border-brand-cream/20 bg-brand-navy px-2 py-1 text-brand-cream"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-2 py-2">
                  <label className="flex items-center gap-1 text-[0.7rem] text-brand-cream/80">
                    <input
                      type="checkbox"
                      checked={d.marketplace_marking_visible}
                      onChange={(e) =>
                        updateRow(i, { marketplace_marking_visible: e.target.checked })
                      }
                    />
                    <span>brand visible</span>
                  </label>
                </td>
                <td className="px-2 py-2">
                  <select
                    value={d.rights_status}
                    onChange={(e) =>
                      updateRow(i, {
                        rights_status: e.target.value as ImImageRightsStatus,
                      })
                    }
                    className={`rounded border px-2 py-1 font-semibold ${STATUS_PILL[d.rights_status]}`}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-2 py-2">
                  <select
                    value={d.rights_basis ?? ''}
                    onChange={(e) =>
                      updateRow(i, {
                        rights_basis: (e.target.value || null) as ImImageRightsBasis | null,
                      })
                    }
                    className="w-56 rounded border border-brand-cream/20 bg-brand-navy px-2 py-1 text-brand-cream"
                  >
                    <option value="">— none —</option>
                    {BASIS_OPTIONS.map((b) => (
                      <option key={b.value} value={b.value}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-2 py-2">
                  <textarea
                    value={d.note ?? ''}
                    onChange={(e) => updateRow(i, { note: e.target.value })}
                    rows={2}
                    maxLength={1000}
                    className="w-56 rounded border border-brand-cream/20 bg-brand-navy px-2 py-1 text-brand-cream"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={!hasChanges || busy}
          className="rounded border border-brand-gold bg-brand-gold/20 px-3 py-1.5 text-[0.78rem] font-semibold text-brand-gold disabled:opacity-40"
        >
          {busy ? 'Saving…' : `Save ${dirtyRows.length} change${dirtyRows.length === 1 ? '' : 's'}`}
        </button>
        {error && <span className="text-[0.72rem] text-rose-300">{error}</span>}
      </div>
    </section>
  );
}
