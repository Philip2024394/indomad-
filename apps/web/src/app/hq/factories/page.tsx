// src/app/hq/factories/page.tsx
//
// HQ · Factory Directory · list screen
// Owner-sealed directive 2026-12-15 (integrated Factory Directory +
// HQ product-management POC).
//
// Scope
// -----
// Lists every factory record from both the mock catalogue and the
// research catalogue with its publication status + override state.
// Rows link to the per-factory edit screen (/hq/factories/[id]).
//
// Honesty boundaries
// ------------------
//   - DEV-ONLY admin surface. notFound() in production.
//   - No real HQ auth yet (Workstream A pending). Guarded by env check.
//   - Writes go through /api/hq-dev/factories/* — this page is
//     read-only.

import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getMergedFactories, readOverrides } from '@/lib/im-factory/hq-factory-overrides';
import { effectivePublicationStatus } from '@/lib/im-factory/all-factories';
import { isFactoryHqDevEnabled } from '@/lib/im-factory/dev-gate';
import type {
  ImFactoryClassificationDeclared,
  ImFactoryPublicationStatus,
} from '@/lib/im-factory/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Factories',
  robots: { index: false, follow: false },
};

const PUB_STATUS_LABEL: Record<ImFactoryPublicationStatus, string> = {
  draft: 'Draft',
  pending_review: 'Pending review',
  published: 'Published',
  unpublished: 'Unpublished',
};

const PUB_STATUS_TONE: Record<ImFactoryPublicationStatus, string> = {
  draft: 'bg-slate-700 text-slate-200',
  pending_review: 'bg-amber-700/60 text-amber-100',
  published: 'bg-emerald-700/60 text-emerald-100',
  unpublished: 'bg-rose-700/60 text-rose-100',
};

const CLASSIFICATION_SHORT: Record<ImFactoryClassificationDeclared, string> = {
  manufacturer: 'Mfr',
  factory: 'Fac',
  contract_manufacturer: 'CM',
  workshop: 'Wksp',
  artisan: 'Artisan',
  cooperative: 'Coop',
  agricultural_producer: 'AgPro',
  exporter: 'Exp',
  trading_company: 'Trade',
  intermediary: 'Interm',
  state_owned_enterprise: 'SOE',
  gi_organisation: 'GI',
};

export default function HqFactoriesPage() {
  if (!isFactoryHqDevEnabled()) notFound();

  const factories = getMergedFactories();
  const overrides = readOverrides();

  const total = factories.length;
  const byStatus: Record<ImFactoryPublicationStatus, number> = {
    draft: 0,
    pending_review: 0,
    published: 0,
    unpublished: 0,
  };
  const researchSamples = factories.filter((f) => f.is_research_sample).length;
  for (const f of factories) {
    byStatus[effectivePublicationStatus(f)] += 1;
  }

  return (
    <main className="min-h-dvh bg-brand-navy px-6 py-8 text-brand-cream">
      <div className="mx-auto max-w-6xl">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          HQ · dev
        </p>
        <h1 className="mt-1 text-2xl font-bold text-brand-gold">
          Factory Directory management
        </h1>
        <p className="mt-2 max-w-prose text-[0.78rem] leading-relaxed text-brand-cream/75">
          Dev-only HQ screen. Lists every factory record in the mock +
          research catalogues. Click a row to edit its publication status
          and manage the products associated with that factory (via
          <code className="mx-1 rounded bg-black/40 px-1 py-0.5 text-[0.7rem]">
            associated_product_ids
          </code>
          — the underlying product record is never duplicated). This
          route returns 404 in production.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <Tile label="Total records" value={total} />
          <Tile label="Published" value={byStatus.published} />
          <Tile label="Draft" value={byStatus.draft} />
          <Tile label="Pending review" value={byStatus.pending_review} />
          <Tile label="Research samples" value={researchSamples} />
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border border-white/10 bg-white/5">
          <table className="w-full text-left text-[0.72rem]">
            <thead className="bg-white/5 text-[0.62rem] uppercase tracking-wider text-brand-cream/60">
              <tr>
                <th className="px-3 py-2 font-semibold">Name</th>
                <th className="px-3 py-2 font-semibold">Location</th>
                <th className="px-3 py-2 font-semibold">Classification</th>
                <th className="px-3 py-2 font-semibold">Publication</th>
                <th className="px-3 py-2 font-semibold"># products</th>
                <th className="px-3 py-2 font-semibold">Flags</th>
                <th className="px-3 py-2 font-semibold">Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {factories.map((f) => {
                const status = effectivePublicationStatus(f);
                const products = f.associated_product_ids?.length ?? 0;
                const o = overrides[f.id];
                return (
                  <tr key={f.id} className="hover:bg-white/5">
                    <td className="px-3 py-2">
                      <Link
                        href={`/hq/factories/${f.id}`}
                        className="font-semibold text-brand-gold hover:underline"
                      >
                        {f.name}
                      </Link>
                      <div className="text-[0.65rem] text-brand-cream/50">
                        {f.id}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-brand-cream/80">
                      {f.supplier.city}, {f.supplier.region}
                    </td>
                    <td className="px-3 py-2 text-brand-cream/80">
                      {CLASSIFICATION_SHORT[f.classification.declared]}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wider ${PUB_STATUS_TONE[status]}`}
                      >
                        {PUB_STATUS_LABEL[status]}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-brand-cream/80">{products}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1">
                        {f.is_mock ? (
                          <span className="rounded bg-amber-700/60 px-1.5 py-0.5 text-[0.6rem] font-semibold text-amber-100">
                            Mock
                          </span>
                        ) : null}
                        {f.is_research_sample ? (
                          <span className="rounded bg-amber-500/80 px-1.5 py-0.5 text-[0.6rem] font-semibold text-black">
                            Research
                          </span>
                        ) : null}
                        {f.supplier.verified ? (
                          <span className="rounded bg-emerald-700/70 px-1.5 py-0.5 text-[0.6rem] font-semibold text-emerald-50">
                            Supplier ✓
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-[0.65rem] text-brand-cream/60">
                      {o
                        ? `by ${o.updated_by} · ${new Date(o.updated_at).toLocaleString()}`
                        : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-3">
      <p className="text-[0.6rem] uppercase tracking-wider text-brand-cream/60">
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold text-brand-gold">{value}</p>
    </div>
  );
}
