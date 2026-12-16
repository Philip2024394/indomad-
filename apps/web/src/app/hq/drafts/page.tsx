// src/app/hq/drafts/page.tsx
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Drafts · list screen (owner spec 2026-12-15 §6.1)
// ─────────────────────────────────────────────────────────────────────────
//
// Dev-only (notFound() in production). Lists every scraped product
// record as a DRAFT separate from the sealed catalogue, with coloured
// badges indicating which fields still need founder attestation before
// the record can be published.

import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  getAllDrafts,
  computeBadges,
  isDraftPublicationReady,
} from '@/lib/im-cart/drafts-store';
import { describeDraftsLoader } from '@/lib/im-cart/drafts-loader';
import { detectImportedBrand } from '@/lib/im-cart/imported-brand-markers';
import type { DraftBadge } from '@/lib/im-cart/drafts-types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Drafts',
  robots: { index: false, follow: false },
};

function devOnly(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

type Filter = 'all' | 'ready' | 'red' | 'imported';

function parseFilter(raw: string | string[] | undefined): Filter {
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (v === 'ready' || v === 'red' || v === 'imported') return v;
  return 'all';
}

function badgeClass(state: DraftBadge['state']): string {
  if (state === 'ok') return 'bg-emerald-100 text-emerald-800 border-emerald-300';
  if (state === 'amber') return 'bg-amber-100 text-amber-800 border-amber-300';
  return 'bg-rose-100 text-rose-800 border-rose-300';
}

function badgeGlyph(state: DraftBadge['state']): string {
  if (state === 'ok') return '✓';
  if (state === 'amber') return '◑';
  return '✗';
}

const BADGE_LABEL: Record<DraftBadge['key'], string> = {
  title: 'Title',
  desc: 'Desc',
  country: 'Country',
  price: 'Price',
  stock: 'Stock',
  images: 'Images',
};

export default async function HqDraftsListPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!devOnly()) notFound();

  const sp = (await searchParams) ?? {};
  const filter = parseFilter(sp.filter);

  const drafts = getAllDrafts();
  const diag = describeDraftsLoader();

  const enriched = drafts.map((d) => {
    const badges = computeBadges(d);
    const ready = isDraftPublicationReady(d);
    const importedMarker = detectImportedBrand(d.brand, d.title_raw_id);
    return { draft: d, badges, ready, importedMarker };
  });

  const totalCount = enriched.length;
  const readyCount = enriched.filter((r) => r.ready).length;
  const blockedCount = totalCount - readyCount;

  const filtered = enriched.filter((r) => {
    if (filter === 'ready') return r.ready;
    if (filter === 'red') return !r.ready;
    if (filter === 'imported') return !!r.importedMarker;
    return true;
  });

  return (
    <main className="mx-auto max-w-6xl p-6">
      <nav className="mb-4 text-sm text-neutral-500">
        <Link href="/hq" className="hover:underline">
          HQ
        </Link>{' '}
        / Drafts
      </nav>
      <header className="mb-6">
        <h1 className="text-2xl font-semibold">Drafts</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Scraped product records. Nothing here is on the public catalogue
          until it clears the attestation gate.
        </p>
        <p className="mt-2 text-xs text-neutral-500">
          {totalCount} total · {readyCount} ready · {blockedCount} blocked
        </p>
        {diag.intelligence_root ? (
          <p className="mt-1 text-xs text-neutral-400">
            Source: {diag.acquisition_dir}
          </p>
        ) : (
          <p className="mt-1 text-xs text-rose-600">
            No intelligence root resolved. Set {'INDONISEAMADE_INTELLIGENCE_ROOT'} or
            place the sibling repo adjacent to this workspace.
          </p>
        )}
      </header>

      <nav className="mb-4 flex flex-wrap gap-2 text-sm">
        {(['all', 'ready', 'red', 'imported'] as const).map((f) => {
          const active = filter === f;
          const href = f === 'all' ? '/hq/drafts' : `/hq/drafts?filter=${f}`;
          return (
            <Link
              key={f}
              href={href}
              className={`rounded-full border px-3 py-1 transition ${
                active
                  ? 'border-black bg-black text-white'
                  : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500'
              }`}
            >
              {f === 'all' && 'All'}
              {f === 'ready' && 'Ready to publish'}
              {f === 'red' && 'Red flags only'}
              {f === 'imported' && 'Imported brand (do not stamp Indonesia)'}
            </Link>
          );
        })}
      </nav>

      {filtered.length === 0 ? (
        <p className="rounded-lg border border-neutral-200 bg-neutral-50 p-6 text-sm text-neutral-600">
          No drafts match this filter.
        </p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
          {filtered.map(({ draft, badges, importedMarker }) => {
            const thumbUrl = draft.images[0]?.url;
            const titleShort =
              (draft.title_clean_id || draft.title_raw_id).slice(0, 60) || '(untitled)';
            return (
              <li key={draft.draft_id} className="flex gap-4 p-4">
                <div className="h-16 w-16 flex-none overflow-hidden rounded bg-neutral-100 text-xs text-neutral-400">
                  {thumbUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumbUrl}
                      alt=""
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center">
                      —
                    </span>
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="font-mono text-xs text-neutral-500">
                      {draft.draft_id}
                    </span>
                    <span className="text-sm font-medium text-neutral-900">
                      {titleShort}
                    </span>
                    {importedMarker ? (
                      <span className="rounded border border-rose-300 bg-rose-50 px-1.5 py-0.5 text-xs text-rose-700">
                        imported: {importedMarker}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {badges.map((b) => (
                      <span
                        key={b.key}
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] ${badgeClass(
                          b.state,
                        )}`}
                        title={b.note ?? ''}
                      >
                        <span className="font-mono">{badgeGlyph(b.state)}</span>
                        <span>{BADGE_LABEL[b.key]}</span>
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-none items-center gap-2">
                  <a
                    href={draft.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-900 hover:bg-amber-100"
                  >
                    Open Shopee ↗
                  </a>
                  <Link
                    href={`/hq/drafts/${draft.draft_id}`}
                    className="rounded border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-900 hover:border-neutral-500"
                  >
                    Edit →
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
