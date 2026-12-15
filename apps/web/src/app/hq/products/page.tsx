// src/app/hq/products/page.tsx
//
// ─────────────────────────────────────────────────────────────────────────
// HQ · Product Management · list screen
// Owner-sealed directive 2026-12-14 (integrated HQ product-management POC)
// ─────────────────────────────────────────────────────────────────────────
//
// Scope
// -----
// Lists every catalogue product with its admin override state. Rows link
// to the per-product edit screen (/hq/products/[id]). Deactivated and
// unchanged products are shown together — HQ needs to see everything to
// be able to re-activate.
//
// Honesty boundaries
// ------------------
//   - This is the DEV-ONLY admin surface. notFound() in production.
//   - No real HQ auth yet (Workstream A pending). Guarded by env check.
//   - Writes go through the /api/hq-dev/products/* routes; this page is
//     a read-only list.

import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getMergedProducts, readOverrides } from '@/lib/im-cart/hq-overrides';
import { categoryLabel } from '@/lib/im-cart/categories';
import {
  deriveLifecycleStatus,
  LIFECYCLE_LABELS,
  LIFECYCLE_TONES,
  LIFECYCLE_STATUSES,
  tallyLifecycle,
  type LifecycleStatus,
  type LifecycleFinding,
} from '@/lib/im-cart/im-lifecycle';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Products',
  robots: { index: false, follow: false },
};

function devOnly(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

function stockLabelFor(
  status: 'in_stock' | 'made_to_order' | 'sold_out',
  stock: { basis: string; count: number | null },
): string {
  if (status === 'sold_out') return 'Sold out';
  if (status === 'made_to_order') return 'Made to order';
  if (stock.basis === 'awaiting_supplier_confirmation') return 'In stock · unverified';
  return `In stock · ${stock.count ?? '—'}`;
}

type HqView = 'all' | 'standard' | 'research';

function parseView(raw: string | string[] | undefined): HqView {
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (v === 'standard' || v === 'research' || v === 'all') return v;
  return 'all';
}

function parseStatusFilter(
  raw: string | string[] | undefined,
): LifecycleStatus | null {
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (!v) return null;
  return (LIFECYCLE_STATUSES as readonly string[]).includes(v)
    ? (v as LifecycleStatus)
    : null;
}

export default async function HqProductsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!devOnly()) notFound();

  const sp = (await searchParams) ?? {};
  const view = parseView(sp.view);
  const statusFilter = parseStatusFilter(sp.status);

  const all = getMergedProducts({ includeInactive: true });
  const overrides = readOverrides();

  // Derive lifecycle status for every product (owner directive 2026-12-14:
  // "Separate HQ Visibility From Public Publication"). Status comes from
  // the catalogue record + admin override + evidence predicates. The
  // evidence inputs are the ones we actually have on disk — unverified
  // supplier/rights evidence is NEVER fabricated.
  const findings = new Map<string, LifecycleFinding>();
  for (const p of all) {
    findings.set(
      p.id,
      deriveLifecycleStatus({
        product: p,
        override: overrides[p.id],
        // Evidence predicates: absent means "not yet verified". These
        // will be wired to real supplier/rights evidence files in a
        // subsequent cycle. Today, zero products have supplier_verified
        // or image_rights_all_verified, which is the honest current
        // state of the 95-product corpus.
        evidence: {
          supplier_verified: false,
          image_rights_all_verified: false,
          hq_review_approved: Boolean(
            overrides[p.id]?.hq_review_approval?.approver &&
              overrides[p.id]?.hq_review_approval?.ts,
          ),
          live_fetch_200: false,
        },
      }),
    );
  }

  // Partition by research-sample flag (sealed Cycle 4 Phase A import
  // 2026-12-14). Research samples sort to the bottom of the "all" view
  // so the nine standard products — the only ones currently eligible
  // for activation — are immediately visible at the top.
  const standard = all.filter((p) => !p.is_research_sample);
  const research = all.filter((p) => p.is_research_sample);

  const viewProducts =
    view === 'standard'
      ? standard
      : view === 'research'
        ? research
        : [...standard, ...research];

  const products = statusFilter
    ? viewProducts.filter((p) => findings.get(p.id)?.status === statusFilter)
    : viewProducts;

  const lifecycleCounts = tallyLifecycle(Array.from(findings.values()));

  // Catalogue audit (owner-sealed 2026-12-14): track image coverage so the
  // "every listing has an image" rule is visible at a glance. "Missing"
  // means zero image_urls entries. "Missing but active" is the policy
  // violation — such rows must not exist once the gate is fully live.
  const audit = {
    total: all.length,
    standard: standard.length,
    research: research.length,
    with_images: all.filter((p) => p.image_urls.length > 0).length,
    missing_images: all.filter((p) => p.image_urls.length === 0).length,
    active: all.filter((p) => {
      const o = overrides[p.id];
      return !o || o.is_active !== false;
    }).length,
    missing_but_active: all.filter((p) => {
      const o = overrides[p.id];
      const isActive = !o || o.is_active !== false;
      return isActive && p.image_urls.length === 0;
    }).length,
    // Round-2 evidence promotion (owner directive 2026-12-14): any
    // override carrying a free-form `evidence_state` block is counted
    // here. Gate state is unchanged — this only measures how many
    // records have the structured 7-step chain captured.
    rd2_evidence_promoted: Object.values(overrides).filter(
      (o) => (o as Record<string, unknown>)['evidence_state'] != null,
    ).length,
  };

  return (
    <main className="min-h-dvh bg-brand-navy px-4 py-10 text-brand-cream">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-brand-gold">HQ · Products</h1>
          <p className="mt-2 text-sm text-brand-cream/80">
            Dev-only product-management console. Edits land in
            <code className="mx-1 rounded bg-black/40 px-1 py-0.5 text-[0.75rem]">
              apps/web/data/hq-product-overrides.json
            </code>
            and are audit-logged. The sealed catalogue source is never
            mutated.
          </p>
          <p className="mt-1 text-[0.72rem] text-brand-cream/60">
            Showing {products.length} of {audit.total} product
            {audit.total === 1 ? '' : 's'}
            {view !== 'all' ? ` · filter: ${view}` : ''}.{' '}
            {Object.keys(overrides).length} of them currently carry admin
            overrides.
          </p>

          {/* View filter — Cycle 4 Phase A import surface. Lets admin focus
              on the nine curated standard products OR the 95 research
              samples awaiting review. Default = all (standard first). */}
          <div className="mt-3 flex flex-wrap gap-2">
            <ViewTab href="/hq/products?view=all" active={view === 'all'}>
              All · {audit.total}
            </ViewTab>
            <ViewTab
              href="/hq/products?view=standard"
              active={view === 'standard'}
            >
              Standard · {audit.standard}
            </ViewTab>
            <ViewTab
              href="/hq/products?view=research"
              active={view === 'research'}
            >
              Research samples · {audit.research}
            </ViewTab>
            <Link
              href="/hq/products/completion"
              className="rounded-full border border-brand-gold/60 bg-brand-navy/60 px-3 py-1 text-[0.72rem] font-medium text-brand-gold hover:bg-brand-gold hover:text-brand-navy"
            >
              Completion dashboard →
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-6">
            <AuditTile label="Total" value={audit.total} />
            <AuditTile
              label="Standard"
              value={audit.standard}
              tone="ok"
            />
            <AuditTile
              label="Research samples"
              value={audit.research}
              tone={audit.research > 0 ? 'warn' : 'neutral'}
            />
            <AuditTile label="Active" value={audit.active} />
            <AuditTile
              label="Missing image"
              value={audit.missing_images}
              tone={audit.missing_images > 0 ? 'warn' : 'ok'}
            />
            <AuditTile
              label="Missing · active"
              value={audit.missing_but_active}
              tone={audit.missing_but_active > 0 ? 'danger' : 'ok'}
            />
            <AuditTile
              label="Rd-2 evidence"
              value={audit.rd2_evidence_promoted}
              tone={audit.rd2_evidence_promoted > 0 ? 'ok' : 'neutral'}
            />
          </div>
          {audit.research > 0 && (
            <p className="mt-2 rounded border border-amber-500/50 bg-amber-900/20 px-3 py-2 text-[0.72rem] text-amber-200">
              {audit.research} research sample{audit.research === 1 ? '' : 's'}{' '}
              imported from Cycle 4 Shopee discovery on 2026-12-14. These are
              hidden from customers (<code>is_active:false</code>) and marked{' '}
              <code>is_research_sample:true</code>. Click a row to inspect.
              Before activating any of them, verify the supplier, obtain image
              rehost permission and confirm Indonesian manufacture per
              owner-sealed golden listing rule.
            </p>
          )}
          {audit.missing_but_active > 0 && (
            <p className="mt-2 rounded border border-rose-500/60 bg-rose-900/30 px-3 py-2 text-[0.72rem] text-rose-200">
              Policy violation: {audit.missing_but_active} active product
              {audit.missing_but_active === 1 ? '' : 's'} currently have no
              image. Per owner-sealed rule 2026-12-14, no product may be
              active without at least one image. Edit each to add an image
              or deactivate. (New activation attempts will be blocked.)
            </p>
          )}

          {/* Lifecycle status breakdown — owner directive 2026-12-14
              ("Separate HQ Visibility From Public Publication"). Clickable
              chips filter the list. Counts are derived from the catalogue
              + override + real evidence only — fabricated verification
              never advances the count. */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[0.72rem] font-semibold uppercase tracking-wide text-brand-cream/70">
                Lifecycle status
              </h2>
              {statusFilter && (
                <Link
                  href={{
                    pathname: '/hq/products',
                    query: view === 'all' ? {} : { view },
                  }}
                  className="text-[0.68rem] text-brand-gold hover:underline"
                >
                  clear filter ×
                </Link>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {LIFECYCLE_STATUSES.map((s) => {
                const count = lifecycleCounts[s];
                const active = statusFilter === s;
                const tone = LIFECYCLE_TONES[s];
                const toneCls = toneClasses(tone, active);
                return (
                  <Link
                    key={s}
                    href={{
                      pathname: '/hq/products',
                      query: {
                        ...(view !== 'all' ? { view } : {}),
                        status: s,
                      },
                    }}
                    className={`rounded-full border px-3 py-1 text-[0.68rem] font-medium ${toneCls}`}
                    title={LIFECYCLE_LABELS[s]}
                  >
                    {LIFECYCLE_LABELS[s]} · {count}
                  </Link>
                );
              })}
            </div>
            <p className="mt-2 text-[0.68rem] text-brand-cream/50">
              HQ shows every record. Public catalogue only renders{' '}
              <code className="rounded bg-black/40 px-1 py-0.5">PUBLISHED</code>{' '}
              /{' '}
              <code className="rounded bg-black/40 px-1 py-0.5">LIVE_VERIFIED</code>{' '}
              today;{' '}
              <code className="rounded bg-black/40 px-1 py-0.5">COMING_SOON</code>{' '}
              rendering awaits separate owner approval.
            </p>
          </div>
        </header>

        <div className="overflow-x-auto rounded-lg border border-brand-card-border/60">
          <table className="w-full min-w-[1120px] text-sm">
            <thead className="bg-brand-navy/70 text-left text-[0.72rem] uppercase tracking-wide text-brand-cream/70">
              <tr>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Lifecycle</th>
                <th className="px-3 py-2">Stock</th>
                <th className="px-3 py-2">Images</th>
                <th className="px-3 py-2">Public</th>
                <th className="px-3 py-2">Override</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const o = overrides[p.id];
                const isActive = !o || o.is_active !== false;
                const lf = findings.get(p.id);
                return (
                  <tr
                    key={p.id}
                    className="border-t border-brand-card-border/40 align-top"
                  >
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="font-medium text-brand-cream">
                          {p.name}
                        </div>
                        {p.is_research_sample && (
                          <span
                            title="Research sample — imported from Cycle 4 Shopee discovery. Supplier, image rights and country of manufacture NOT verified. Not activatable until full verification."
                            className="rounded-full border border-amber-500/60 bg-amber-900/30 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-amber-200"
                          >
                            Research sample
                          </span>
                        )}
                      </div>
                      <div className="text-[0.7rem] text-brand-cream/50">
                        {p.id}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-brand-cream/90">
                      {categoryLabel(p.category_slug, 'en')}
                      <div className="text-[0.7rem] text-brand-cream/50">
                        {p.category_slug}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      {lf && (
                        <>
                          <span
                            className={`inline-block rounded-full border px-2 py-0.5 text-[0.65rem] font-semibold ${toneClasses(
                              LIFECYCLE_TONES[lf.status],
                              false,
                            )}`}
                          >
                            {LIFECYCLE_LABELS[lf.status]}
                          </span>
                          <div
                            className="mt-1 max-w-[18rem] text-[0.65rem] text-brand-cream/55"
                            title={lf.next_action}
                          >
                            {lf.next_action}
                          </div>
                        </>
                      )}
                    </td>
                    <td className="px-3 py-2 text-brand-cream/90">
                      {stockLabelFor(p.stock_status, p.stock)}
                    </td>
                    <td className="px-3 py-2 text-brand-cream/90">
                      {p.image_urls.length === 0 ? (
                        <span className="rounded-full bg-rose-900/40 px-2 py-0.5 text-[0.7rem] text-rose-200">
                          Missing
                        </span>
                      ) : (
                        <span>{p.image_urls.length}</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {lf?.public_visible ? (
                        <span className="rounded-full bg-emerald-900/40 px-2 py-0.5 text-[0.7rem] text-emerald-200">
                          {lf.purchasable ? 'Published' : 'Coming soon'}
                        </span>
                      ) : (
                        <span className="rounded-full bg-rose-900/40 px-2 py-0.5 text-[0.7rem] text-rose-200">
                          Hidden
                        </span>
                      )}
                      <div className="mt-1 text-[0.62rem] text-brand-cream/45">
                        {isActive ? 'is_active:true' : 'is_active:false'}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-[0.72rem] text-brand-cream/70">
                      {o ? (
                        <>
                          <div>{o.updated_by ?? '—'}</div>
                          <div className="text-brand-cream/50">
                            {o.updated_at
                              ? new Date(o.updated_at).toISOString().slice(0, 16)
                              : '—'}
                          </div>
                          {(o as Record<string, unknown>)['evidence_state'] != null && (
                            <span className="mt-1 inline-block rounded-full border border-emerald-500/50 bg-emerald-900/30 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-emerald-200">
                              Evidence
                            </span>
                          )}
                          {(o as Record<string, unknown>)['variants_matrix'] != null && (
                            <span className="ml-1 mt-1 inline-block rounded-full border border-sky-500/50 bg-sky-900/30 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-sky-200">
                              Matrix
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-brand-cream/40">none</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Link
                        href={`/hq/products/${p.id}`}
                        className="rounded border border-brand-gold/60 px-2 py-1 text-[0.72rem] font-medium text-brand-gold hover:bg-brand-gold hover:text-brand-navy"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <footer className="mt-6 text-[0.68rem] leading-relaxed text-brand-cream/50">
          Dev-only surface · the real production HQ console is blocked on
          §44 v1.5 Activation + Workstream A auth + Business Gateway /hq/
          authorisation + DB migration. This POC uses a local JSON store so
          the workflow can be built and tested ahead of those dependencies.
        </footer>
      </div>
    </main>
  );
}

function ViewTab({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  const cls = active
    ? 'border-brand-gold bg-brand-gold/10 text-brand-gold'
    : 'border-brand-card-border/60 bg-brand-navy/60 text-brand-cream/80 hover:border-brand-gold/60 hover:text-brand-gold';
  return (
    <Link
      href={href}
      className={`rounded-full border px-3 py-1 text-[0.72rem] font-medium ${cls}`}
    >
      {children}
    </Link>
  );
}

function toneClasses(
  tone: 'neutral' | 'ok' | 'warn' | 'danger',
  active: boolean,
): string {
  if (active) {
    // Filter-active chips get a solid fill in their tone.
    if (tone === 'ok') return 'border-emerald-400 bg-emerald-500/30 text-emerald-100';
    if (tone === 'warn') return 'border-amber-400 bg-amber-500/30 text-amber-100';
    if (tone === 'danger') return 'border-rose-400 bg-rose-500/30 text-rose-100';
    return 'border-brand-gold bg-brand-gold/20 text-brand-gold';
  }
  if (tone === 'ok')
    return 'border-emerald-500/50 bg-emerald-900/20 text-emerald-200 hover:bg-emerald-900/40';
  if (tone === 'warn')
    return 'border-amber-500/50 bg-amber-900/20 text-amber-200 hover:bg-amber-900/40';
  if (tone === 'danger')
    return 'border-rose-500/50 bg-rose-900/20 text-rose-200 hover:bg-rose-900/40';
  return 'border-brand-card-border/60 bg-brand-navy/60 text-brand-cream/80 hover:bg-brand-navy/90';
}

function AuditTile({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: number;
  tone?: 'neutral' | 'ok' | 'warn' | 'danger';
}) {
  const toneCls =
    tone === 'ok'
      ? 'border-emerald-500/50 bg-emerald-900/20 text-emerald-200'
      : tone === 'warn'
        ? 'border-amber-500/50 bg-amber-900/20 text-amber-200'
        : tone === 'danger'
          ? 'border-rose-500/50 bg-rose-900/20 text-rose-200'
          : 'border-brand-card-border/60 bg-brand-navy/60 text-brand-cream';
  return (
    <div className={`rounded border px-3 py-2 ${toneCls}`}>
      <div className="text-[0.62rem] uppercase tracking-wide opacity-80">
        {label}
      </div>
      <div className="mt-0.5 text-lg font-semibold">{value}</div>
    </div>
  );
}
