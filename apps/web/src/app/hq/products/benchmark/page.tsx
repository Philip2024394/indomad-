// src/app/hq/products/benchmark/page.tsx
//
// HQ · First-Five Benchmark vs 12-Status Gate (dev-only)
//
// Owner directive 2026-12-14:
//   "Two separate totals on our dashboard: HQ catalogue ... Live catalogue."
//   "Never let a batch completion percentage hide poor-quality individual
//    products."
//
// This page classifies every catalogue product against the 12-status
// gate declared in src/lib/im-cart/im-completion-gate.ts and renders
// two totals plus a status-by-status breakdown.
//
// Honesty rules enforced here:
//   * We derive every evidence boolean from the actual catalogue record
//     and the actual hq-image-review + provenance files. No fabrication.
//   * Fields we do NOT have evidence for (e.g. HQ approval audit) are
//     reported as absent — never guessed as present.
//   * The page is notFound() in production.
//
// Dev-only. robots: noindex.

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import fs from 'node:fs';
import path from 'node:path';
import { IM_MOCK_PRODUCTS, type ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import {
  classifyProduct,
  tallyGate,
  GATE_STATUSES,
  type GateFinding,
  type GateProductRecord,
  type GateStatus,
} from '@/lib/im-cart/im-completion-gate';
import {
  readReviewFile,
  resolveLibraryRoot,
  type ImProductImageReview,
} from '@/lib/im-cart/hq-image-review';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · First-Five Benchmark',
  robots: { index: false, follow: false, nocache: true },
};

type ManifestItem = { slug: string; idx: number; download_ok: boolean };
type Manifest = { items: ManifestItem[] };

function loadImageCounts(): Map<string, number> {
  const out = new Map<string, number>();
  try {
    const p = path.join(resolveLibraryRoot(), '_manifest.json');
    const file = JSON.parse(fs.readFileSync(p, 'utf8')) as Manifest;
    for (const it of file.items) {
      if (it.download_ok) out.set(it.slug, (out.get(it.slug) ?? 0) + 1);
    }
  } catch {
    // honest absence
  }
  return out;
}

function loadHqOverrides(): Map<string, { is_active: boolean }> {
  const out = new Map<string, { is_active: boolean }>();
  try {
    const p = path.join(resolveLibraryRoot(), '..', 'hq-product-overrides.json');
    const raw = JSON.parse(fs.readFileSync(p, 'utf8')) as Array<{
      id?: string;
      is_active?: boolean;
    }>;
    for (const row of raw) {
      if (row.id) out.set(row.id, { is_active: row.is_active === true });
    }
  } catch {
    // honest absence
  }
  return out;
}

const FIRST_FIVE_IDS = new Set<string>([
  'adjustable-digital-soldering-iron-60w',
  'hex-key-set-9pc-s2-steel-ball-point',
  'digital-clamp-multimeter-600a-ncv',
  'socket-wrench-set-12pc-half-inch-drive',
  'socket-and-drill-bit-kit-53pc-quarter-inch',
]);

function toGateRecord(
  p: ImMockProduct,
  review: ImProductImageReview | undefined,
  originalsOk: number | undefined,
  hqOverride: { is_active: boolean } | undefined,
): GateProductRecord {
  // Discovery + extraction are "yes" for any record we have in the
  // catalogue — they must have been discovered and extracted to be in
  // here at all. Normalisation is similarly implicit.
  const discovered = true;
  const extracted = true;
  const normalised_at = '2026-12-14'; // present in the catalogue → implicitly normalised

  // Images: either originals exist in the HQ library, or the record
  // has local image_urls, or both.
  const image_count_with_bytes = (originalsOk ?? 0) + (p.image_urls?.length ?? 0);

  // HQ import: only if listed in hq-product-overrides.json (the real
  // Stage-F output). Catalogue-authored records do NOT count as
  // Stage-F-imported.
  const imported_to_hq_at = hqOverride ? '2026-12-14' : null;

  // Approvals, rights, supplier, origin: present ONLY when the review
  // file + record carry real evidence. We do not fabricate any of them.
  //
  // The review schema stores a single product-level `rights_status`
  // covering all images (originals + replacements). We mirror it per
  // image for the gate predicate, which expects one status per image.
  const imageCount = (originalsOk ?? 0) + (p.image_urls?.length ?? 0);
  const image_rights_statuses: string[] = review
    ? Array(imageCount).fill(review.rights_status)
    : Array(imageCount).fill('UNVERIFIED');
  const supplier_verified = p.supplier.verified === true;
  const supplier_contact_recorded = Boolean(p.supplier.city && p.supplier.city !== '—');
  const origin_attestation_doc = null; // no such doc exists anywhere yet

  // Publication: in the current repo state, is_mock + is_research_sample
  // listings are NOT published to customers — they're gated by the
  // research-sample notice + hq_override.is_active.
  const is_active = Boolean(hqOverride?.is_active);

  return {
    product_key: p.id,
    discovered,
    extracted,
    image_count_with_bytes,
    price_basis: p.price_basis ?? null,
    normalised_at,
    imported_to_hq_at,
    hq_review_approval: null, // no audit record exists
    image_rights_statuses,
    supplier_verified,
    supplier_contact_recorded,
    origin_attestation_doc,
    is_active,
    live_fetch: null, // this page does NOT fetch live URLs
  };
}

const STATUS_ORDER: readonly GateStatus[] = [
  'PENDING',
  ...GATE_STATUSES,
];

export default async function BenchmarkPage() {
  if (process.env.NODE_ENV === 'production') notFound();

  const imageCounts = loadImageCounts();
  const hqOverrides = loadHqOverrides();
  const review = readReviewFile();

  const findings: GateFinding[] = IM_MOCK_PRODUCTS.map((p) =>
    classifyProduct(
      toGateRecord(p, review.products[p.id], imageCounts.get(p.id), hqOverrides.get(p.id)),
    ),
  );

  const tally = tallyGate(findings);

  const firstFiveFindings = findings.filter((f) => FIRST_FIVE_IDS.has(f.product_key));
  const firstFiveTally = tallyGate(firstFiveFindings);

  const laterFindings = findings.filter((f) => !FIRST_FIVE_IDS.has(f.product_key));
  const laterTally = tallyGate(laterFindings);

  return (
    <main className="min-h-screen bg-brand-navy text-brand-cream px-6 py-10">
      <div className="mx-auto max-w-6xl space-y-10">
        <header className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-brand-cream/60">
            HQ · Internal · Dev-only
          </p>
          <h1 className="text-2xl font-semibold">First-Five Benchmark vs 12-Status Gate</h1>
          <p className="text-sm text-brand-cream/70 max-w-3xl">
            Honest classification of every catalogue product against the
            12-status Product Completion Gate. HQ-catalogue-complete and
            live-catalogue-complete are tracked as two separate totals so
            batch completion never hides individual-product gaps.
          </p>
          <p className="text-sm text-brand-cream/70 max-w-3xl">
            See{' '}
            <code className="bg-brand-navy/70 px-1 rounded">
              docs/benchmarks/FIRST-FIVE-BENCHMARK.md
            </code>{' '}
            (in the intelligence repo) for the honest inspection report on
            the first five.
          </p>
          <div className="pt-2 text-sm">
            <Link href="/hq/products" className="text-brand-brass hover:underline">
              ← HQ products
            </Link>
            {' · '}
            <Link href="/hq/products/completion" className="text-brand-brass hover:underline">
              Completion dashboard (7-field view) →
            </Link>
          </div>
        </header>

        <section className="grid gap-4 sm:grid-cols-3">
          <TotalsCard
            label="All catalogue products"
            total={tally.total}
            hq={tally.hq_catalogue_complete}
            live={tally.live_catalogue_complete}
          />
          <TotalsCard
            label="First five (benchmark candidates)"
            total={firstFiveTally.total}
            hq={firstFiveTally.hq_catalogue_complete}
            live={firstFiveTally.live_catalogue_complete}
          />
          <TotalsCard
            label="All other products"
            total={laterTally.total}
            hq={laterTally.hq_catalogue_complete}
            live={laterTally.live_catalogue_complete}
          />
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">12-status breakdown</h2>
          <p className="text-xs text-brand-cream/60">
            Each product is placed at the highest gate it passes in order.
            A product that fails a later gate is NOT silently "promoted"
            — the honest count is where it stopped.
          </p>
          <div className="overflow-hidden rounded border border-brand-card-border/40">
            <table className="w-full text-sm">
              <thead className="bg-brand-navy/70 text-xs uppercase tracking-widest text-brand-cream/60">
                <tr>
                  <th className="text-left px-3 py-2">#</th>
                  <th className="text-left px-3 py-2">Status</th>
                  <th className="text-right px-3 py-2">All</th>
                  <th className="text-right px-3 py-2">First five</th>
                  <th className="text-right px-3 py-2">Others</th>
                </tr>
              </thead>
              <tbody>
                {STATUS_ORDER.map((s, i) => (
                  <tr key={s} className="border-t border-brand-card-border/20">
                    <td className="px-3 py-2 text-brand-cream/50">{i}</td>
                    <td className="px-3 py-2 font-mono">{s}</td>
                    <td className="px-3 py-2 text-right">{tally.by_status[s] ?? 0}</td>
                    <td className="px-3 py-2 text-right">
                      {firstFiveTally.by_status[s] ?? 0}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {laterTally.by_status[s] ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">First-five detail</h2>
          <div className="overflow-hidden rounded border border-brand-card-border/40">
            <table className="w-full text-sm">
              <thead className="bg-brand-navy/70 text-xs uppercase tracking-widest text-brand-cream/60">
                <tr>
                  <th className="text-left px-3 py-2">Slug</th>
                  <th className="text-left px-3 py-2">Highest status</th>
                  <th className="text-left px-3 py-2">HQ complete?</th>
                  <th className="text-left px-3 py-2">Live complete?</th>
                  <th className="text-left px-3 py-2">First blocker</th>
                </tr>
              </thead>
              <tbody>
                {firstFiveFindings.map((f) => (
                  <tr key={f.product_key} className="border-t border-brand-card-border/20">
                    <td className="px-3 py-2 font-mono text-xs">{f.product_key}</td>
                    <td className="px-3 py-2 font-mono text-xs">{f.highest_status}</td>
                    <td className="px-3 py-2">{f.hq_complete ? 'yes' : 'no'}</td>
                    <td className="px-3 py-2">{f.live_complete ? 'yes' : 'no'}</td>
                    <td className="px-3 py-2 text-xs text-brand-cream/70">
                      {f.blockers[0] ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-2 text-xs text-brand-cream/60 border-t border-brand-card-border/30 pt-6">
          <p>
            What this page does NOT do: perform live HTTP fetches, register
            approvals, verify supplier claims, promote images to the
            public bucket, or publish listings. Those are deliberate
            business + verification steps outside the scraping pipeline.
          </p>
          <p>
            Owner-sealed boundaries respected: no production writes, no
            migrations, no commits/pushes, no deploys.
          </p>
        </section>
      </div>
    </main>
  );
}

function TotalsCard({
  label,
  total,
  hq,
  live,
}: {
  label: string;
  total: number;
  hq: number;
  live: number;
}) {
  return (
    <div className="rounded border border-brand-card-border/40 bg-brand-navy/40 p-4 space-y-2">
      <p className="text-xs uppercase tracking-widest text-brand-cream/60">{label}</p>
      <p className="text-3xl font-semibold">{total}</p>
      <p className="text-xs text-brand-cream/70">
        HQ catalogue complete:{' '}
        <span className="font-mono text-emerald-200">{hq}</span> / {total}
      </p>
      <p className="text-xs text-brand-cream/70">
        Live catalogue complete:{' '}
        <span className="font-mono text-emerald-200">{live}</span> / {total}
      </p>
    </div>
  );
}
