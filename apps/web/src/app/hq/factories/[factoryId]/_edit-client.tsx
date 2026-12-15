// src/app/hq/factories/[factoryId]/_edit-client.tsx
//
// HQ · Factory edit form (client).
// Owner-sealed directive 2026-12-15 (Factory Directory POC).
//
// Controls:
//   - publication_status            (dropdown; four states)
//   - admin_note                    (textarea; internal reviewer text)
//   - associated_product_ids        (searchable picker + chip list;
//                                    add existing / remove association)
//
// POSTs PATCH /api/hq-dev/factories/[factoryId]. The server validates
// known product IDs and allowed publication statuses — this client is
// a thin form, not an authority.

'use client';

import { useMemo, useState, useTransition } from 'react';
import type {
  ImMockFactory,
  ImFactoryPublicationStatus,
} from '@/lib/im-factory/types';

type CatalogueRow = {
  id: string;
  name: string;
  category_slug: string;
  source: 'mock' | 'cycle4';
  /**
   * Lifecycle finding evaluated on the server for this product, so the
   * HQ factory editor can show per-associated-product publication
   * status + eligibility without re-running the gate in the client.
   * Owner directive §2 (2026-12-15).
   */
  publication_mode: 'hidden' | 'coming_soon' | 'published';
  public_visible: boolean;
  purchasable: boolean;
  next_action: string;
};

type Override = {
  publication_status?: ImFactoryPublicationStatus;
  associated_product_ids?: ReadonlyArray<string>;
  admin_note?: string;
  updated_at: string;
  updated_by: string;
} | null;

const PUB_STATUSES: ReadonlyArray<{
  value: ImFactoryPublicationStatus;
  label: string;
}> = [
  { value: 'draft', label: 'Draft' },
  { value: 'pending_review', label: 'Pending review' },
  { value: 'published', label: 'Published' },
  { value: 'unpublished', label: 'Unpublished' },
];

export function HqFactoryEditClient({
  factory,
  override,
  catalogue,
}: {
  factory: ImMockFactory;
  override: Override;
  catalogue: ReadonlyArray<CatalogueRow>;
}) {
  const [publicationStatus, setPublicationStatus] =
    useState<ImFactoryPublicationStatus>(
      factory.publication_status ?? 'published',
    );
  const [adminNote, setAdminNote] = useState<string>(
    override?.admin_note ?? '',
  );
  const [associatedIds, setAssociatedIds] = useState<ReadonlyArray<string>>(
    factory.associated_product_ids ?? [],
  );
  const [pickerQuery, setPickerQuery] = useState('');
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<
    { kind: 'ok' | 'err'; text: string } | null
  >(null);

  const catalogueById = useMemo(() => {
    const m = new Map<string, CatalogueRow>();
    for (const r of catalogue) m.set(r.id, r);
    return m;
  }, [catalogue]);

  const pickerMatches = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    const associated = new Set(associatedIds);
    const available = catalogue.filter((r) => !associated.has(r.id));
    if (q === '') return available.slice(0, 12);
    return available
      .filter(
        (r) =>
          r.id.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q) ||
          r.category_slug.toLowerCase().includes(q),
      )
      .slice(0, 12);
  }, [catalogue, pickerQuery, associatedIds]);

  function addProduct(id: string) {
    setAssociatedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }
  function removeProduct(id: string) {
    setAssociatedIds((prev) => prev.filter((x) => x !== id));
  }

  function save() {
    setMsg(null);
    startTransition(async () => {
      try {
        const res = await fetch(
          `/api/hq-dev/factories/${encodeURIComponent(factory.id)}`,
          {
            method: 'PATCH',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              publication_status: publicationStatus,
              associated_product_ids: associatedIds,
              admin_note: adminNote,
            }),
          },
        );
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as
            | { error?: string }
            | null;
          setMsg({
            kind: 'err',
            text: `Save failed (${res.status}): ${
              body?.error ?? 'unknown_error'
            }`,
          });
          return;
        }
        setMsg({ kind: 'ok', text: 'Saved.' });
      } catch (e) {
        setMsg({
          kind: 'err',
          text: `Save failed: ${e instanceof Error ? e.message : String(e)}`,
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* ───────── Publication status ───────── */}
      <section className="rounded-xl border border-white/10 bg-white/5 p-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-brand-gold">
          Publication status
        </h2>
        <p className="mt-1 text-[0.7rem] text-brand-cream/60">
          Only <code>published</code> factories render on the public
          /factories grid. Research-sample records still carry a
          disclosure banner on the profile and the Ask Seller CTA is
          disabled.
        </p>
        <select
          value={publicationStatus}
          onChange={(e) =>
            setPublicationStatus(
              e.target.value as ImFactoryPublicationStatus,
            )
          }
          className="mt-3 w-full max-w-xs rounded border border-white/15 bg-brand-navy px-2 py-1.5 text-[0.8rem] text-brand-cream"
        >
          {PUB_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </section>

      {/* ───────── Associated products ───────── */}
      <section className="rounded-xl border border-white/10 bg-white/5 p-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-brand-gold">
          Associated products ({associatedIds.length})
        </h2>
        <p className="mt-1 text-[0.7rem] text-brand-cream/60">
          Link existing products to this factory. The underlying product
          record is never duplicated — the same product may appear in
          multiple factories. Removing a product here does not delete
          the product itself.
        </p>

        {associatedIds.length === 0 ? (
          <p className="mt-3 rounded bg-white/5 px-3 py-2 text-[0.72rem] italic text-brand-cream/55">
            No associated products yet.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-white/5 rounded border border-white/10">
            {associatedIds.map((id) => {
              const row = catalogueById.get(id);
              return (
                <li
                  key={id}
                  className="flex items-center justify-between gap-3 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[0.78rem] font-semibold text-brand-cream">
                      {row?.name ?? id}
                    </div>
                    <div className="text-[0.62rem] text-brand-cream/50">
                      {id}
                      {row ? (
                        <>
                          {' · '}
                          {row.category_slug}
                          {' · '}
                          <span
                            className={
                              row.source === 'mock'
                                ? 'text-amber-200'
                                : 'text-emerald-200'
                            }
                          >
                            {row.source}
                          </span>
                        </>
                      ) : (
                        <span className="ml-1 text-rose-300">
                          unknown id (will fail validation)
                        </span>
                      )}
                    </div>
                    {row ? (
                      <div className="mt-1 flex flex-wrap items-center gap-1 text-[0.6rem]">
                        <span
                          className={
                            row.public_visible
                              ? row.purchasable
                                ? 'rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 font-semibold uppercase tracking-wider text-emerald-200'
                                : 'rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-semibold uppercase tracking-wider text-amber-200'
                              : 'rounded border border-rose-400/40 bg-rose-500/15 px-1.5 py-0.5 font-semibold uppercase tracking-wider text-rose-200'
                          }
                          title={row.next_action}
                        >
                          {row.publication_mode.replace('_', ' ')}
                          {row.public_visible
                            ? row.purchasable
                              ? ' · visible · purchasable'
                              : ' · visible · not purchasable'
                            : ' · hidden'}
                        </span>
                        {!row.public_visible ? (
                          <span className="text-[0.6rem] italic text-rose-300/80">
                            Not rendered on public factory profile.
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`/hq/products/${encodeURIComponent(id)}`}
                      className="rounded border border-brand-gold/40 bg-brand-gold/10 px-2 py-0.5 text-[0.65rem] font-semibold text-brand-gold hover:bg-brand-gold/20"
                      title="Open this product in the HQ product editor"
                    >
                      Open editor ↗
                    </a>
                    <button
                      type="button"
                      onClick={() => removeProduct(id)}
                      className="rounded border border-rose-400/40 bg-rose-500/10 px-2 py-0.5 text-[0.65rem] font-semibold text-rose-200 hover:bg-rose-500/20"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-4">
          <label className="text-[0.62rem] font-bold uppercase tracking-wider text-brand-cream/60">
            Add product
          </label>
          <input
            type="text"
            value={pickerQuery}
            onChange={(e) => setPickerQuery(e.target.value)}
            placeholder="Search by id, name, or category…"
            className="mt-1 w-full rounded border border-white/15 bg-brand-navy px-2 py-1.5 text-[0.78rem] text-brand-cream placeholder-brand-cream/35"
          />
          {pickerMatches.length === 0 ? (
            <p className="mt-2 text-[0.7rem] italic text-brand-cream/50">
              No matches.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-white/5 rounded border border-white/10">
              {pickerMatches.map((row) => (
                <li
                  key={row.id}
                  className="flex items-center justify-between gap-3 px-3 py-1.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[0.74rem] text-brand-cream">
                      {row.name}
                    </div>
                    <div className="text-[0.6rem] text-brand-cream/50">
                      {row.id} · {row.category_slug} ·{' '}
                      <span
                        className={
                          row.source === 'mock'
                            ? 'text-amber-200'
                            : 'text-emerald-200'
                        }
                      >
                        {row.source}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => addProduct(row.id)}
                    className="rounded border border-brand-gold/50 bg-brand-gold/10 px-2 py-0.5 text-[0.65rem] font-semibold text-brand-gold hover:bg-brand-gold/20"
                  >
                    Add
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* ───────── Admin note ───────── */}
      <section className="rounded-xl border border-white/10 bg-white/5 p-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-brand-gold">
          Admin note
        </h2>
        <p className="mt-1 text-[0.7rem] text-brand-cream/60">
          Internal reviewer text. Not rendered to the public. Max 2000
          characters (server-truncated).
        </p>
        <textarea
          value={adminNote}
          onChange={(e) => setAdminNote(e.target.value)}
          rows={4}
          className="mt-2 w-full rounded border border-white/15 bg-brand-navy px-2 py-1.5 text-[0.78rem] text-brand-cream placeholder-brand-cream/35"
          placeholder="e.g. Verified manufacturer status with on-site visit 2026-12-20"
        />
        <div className="mt-1 text-right text-[0.6rem] text-brand-cream/40">
          {adminNote.length} / 2000
        </div>
      </section>

      {/* ───────── Save ───────── */}
      <section className="flex items-center justify-between gap-3">
        <div className="text-[0.65rem] text-brand-cream/50">
          {override ? (
            <>
              Last override by <strong>{override.updated_by}</strong> ·{' '}
              {new Date(override.updated_at).toLocaleString()}
            </>
          ) : (
            'No override saved yet.'
          )}
        </div>
        <div className="flex items-center gap-3">
          {msg ? (
            <span
              className={`text-[0.72rem] font-semibold ${
                msg.kind === 'ok' ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {msg.text}
            </span>
          ) : null}
          <button
            type="button"
            onClick={save}
            disabled={isPending}
            className="rounded bg-brand-gold px-4 py-1.5 text-[0.78rem] font-bold text-brand-navy hover:bg-brand-gold/90 disabled:opacity-50"
          >
            {isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </section>
    </div>
  );
}
