// src/app/hq/products/completion/page.tsx
//
// HQ · Catalogue completion dashboard (dev-only)
// Owner directive 2026-12-14: pivot from infrastructure to completion.
//
// Shows per-product status across 7 fields for every cycle4 research
// product, plus aggregate counts. Does not fabricate data — fields
// that are missing render as "—" with the honest status chip.
//
// Sources merged:
//   - IM_CYCLE4_RESEARCH_PRODUCTS   (catalogue record)
//   - data/cycle4-image-library/_manifest.json  (originals count per slug)
//   - data/hq-image-review.json      (admin decisions, rights_status)
//   - data/cycle4-research-provenance.json      (variants, evidence)
//
// Dev-only; notFound() in production. Robots: noindex.

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import fs from 'node:fs';
import path from 'node:path';
import { IM_MOCK_PRODUCTS, type ImMockProduct } from '@/lib/im-cart/mock-catalogue';
import {
  readReviewFile,
  resolveLibraryRoot,
  type ImProductImageReview,
} from '@/lib/im-cart/hq-image-review';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'HQ · Catalogue Completion',
  robots: { index: false, follow: false, nocache: true },
};

type ManifestItem = { slug: string; idx: number; download_ok: boolean };
type Manifest = { items: ManifestItem[] };

function loadImageCounts(): Map<string, { total: number; ok: number }> {
  const out = new Map<string, { total: number; ok: number }>();
  try {
    const p = path.join(resolveLibraryRoot(), '_manifest.json');
    const file = JSON.parse(fs.readFileSync(p, 'utf8')) as Manifest;
    for (const it of file.items) {
      const prev = out.get(it.slug) ?? { total: 0, ok: 0 };
      prev.total += 1;
      if (it.download_ok) prev.ok += 1;
      out.set(it.slug, prev);
    }
  } catch {
    // leave empty
  }
  return out;
}

type ProvenanceVariantPrice = {
  model_id?: string;
  variant_label?: string;
  price?: number | null;
  stock?: number | null;
  is_available?: boolean;
};
type ProvenanceEntry = {
  source_shop_name?: string;
  source_shop_url?: string;
  source_url?: string;
  original_variations?: unknown;
  original_variant_prices?: ProvenanceVariantPrice[];
  price_evidence?: unknown;
  image_rights_status?: string;
  publishable_status?: string;
  publishable_blockers?: string[];
  indonesian_origin_evidence?: unknown;
};

function loadProvenance(): Record<string, ProvenanceEntry> {
  try {
    const p = path.join(
      resolveLibraryRoot(),
      '..',
      'cycle4-research-provenance.json',
    );
    return JSON.parse(fs.readFileSync(p, 'utf8')) as Record<string, ProvenanceEntry>;
  } catch {
    return {};
  }
}

type StatusTone = 'green' | 'amber' | 'red' | 'neutral';

type FieldStatus = {
  tone: StatusTone;
  label: string;
  detail?: string;
};

type Row = {
  id: string;
  name: string;
  category: string;
  images: FieldStatus;
  price: FieldStatus;
  variants: FieldStatus;
  manufacturer: FieldStatus;
  origin: FieldStatus;
  rights: FieldStatus;
  publishable: FieldStatus;
  ready: boolean;
};

function imageStatus(
  p: ImMockProduct,
  originals: { total: number; ok: number } | undefined,
  review: ImProductImageReview | undefined,
): FieldStatus {
  const originalsOk = originals?.ok ?? 0;
  const replacements = review?.replacements.length ?? 0;
  const published = p.image_urls.length;
  if (published > 0) {
    return {
      tone: 'green',
      label: `${published} published`,
      detail: `${originalsOk} orig + ${replacements} repl`,
    };
  }
  if (originalsOk + replacements > 0) {
    return {
      tone: 'amber',
      label: `${originalsOk} orig${replacements ? ` + ${replacements} repl` : ''}`,
      detail: 'HQ-only (image_urls empty)',
    };
  }
  return { tone: 'red', label: '0', detail: 'No images' };
}

function priceStatus(p: ImMockProduct): FieldStatus {
  const en = p.price_by_locale.en.minor;
  const id = p.price_by_locale.id.minor;
  const basis = p.price_basis ?? 'prototype_mock';
  if (basis === 'supplier_confirmed') {
    return { tone: 'green', label: 'supplier_confirmed', detail: `en=${en} id=${id}` };
  }
  if (basis === 'indicative_reference' && (en > 0 || id > 0)) {
    return { tone: 'amber', label: 'indicative', detail: `en=${en} id=${id}` };
  }
  return {
    tone: 'red',
    label: 'none',
    detail: `basis=${basis}, price=0`,
  };
}

function variantStatus(
  p: ImMockProduct,
  prov: ProvenanceEntry | undefined,
): FieldStatus {
  const vp = prov?.original_variant_prices ?? [];
  if (vp.length === 0) {
    return { tone: 'neutral', label: 'no variants', detail: 'Single-SKU listing' };
  }
  const priced = vp.filter((v) => v.price !== null && v.price !== undefined).length;
  const total = vp.length;
  void p;
  if (priced === total && total > 0) {
    return { tone: 'green', label: `${priced}/${total} priced`, detail: '' };
  }
  if (priced > 0) {
    return { tone: 'amber', label: `${priced}/${total} priced`, detail: '' };
  }
  return { tone: 'red', label: `0/${total} priced`, detail: 'All variant prices null' };
}

function manufacturerStatus(p: ImMockProduct): FieldStatus {
  if (p.supplier.verified === true) {
    return {
      tone: 'green',
      label: 'verified',
      detail: p.supplier.display_name,
    };
  }
  return {
    tone: 'red',
    label: 'unverified',
    detail: p.supplier.display_name,
  };
}

function originStatus(
  p: ImMockProduct,
  prov: ProvenanceEntry | undefined,
): FieldStatus {
  // Platform constant: country of manufacture = Indonesia for every
  // product (owner directive). This is a declared constant, NOT an
  // independent verification. Separate evidence is required for the
  // "verified" tone.
  const hasSpecConstant = p.spec.some(
    (s) =>
      s.label.toLowerCase().includes('country of manufacture') &&
      s.value.toLowerCase().includes('indonesia'),
  );
  const evidence = prov?.indonesian_origin_evidence;
  const evidenceIsSubstantive =
    evidence !== undefined &&
    evidence !== null &&
    evidence !== '' &&
    evidence !== 'UNAVAILABLE' &&
    JSON.stringify(evidence) !== '{}';
  if (!hasSpecConstant) {
    return { tone: 'red', label: 'missing constant', detail: 'Spec lacks country row' };
  }
  if (evidenceIsSubstantive) {
    return { tone: 'amber', label: 'evidence recorded', detail: 'Awaiting independent verification' };
  }
  return { tone: 'amber', label: 'constant only', detail: 'Independent evidence outstanding' };
}

function rightsStatus(review: ImProductImageReview | undefined): FieldStatus {
  const s = review?.rights_status ?? 'UNVERIFIED';
  if (s === 'VERIFIED') return { tone: 'green', label: 'VERIFIED' };
  if (s === 'EVIDENCE_PENDING') return { tone: 'amber', label: 'EVIDENCE_PENDING' };
  return { tone: 'red', label: 'UNVERIFIED' };
}

function publicationReady(row: {
  images: FieldStatus;
  price: FieldStatus;
  manufacturer: FieldStatus;
  rights: FieldStatus;
  published: boolean;
  isMock: boolean;
  isResearchSample: boolean;
}): FieldStatus {
  const reasons: string[] = [];
  if (row.isMock) reasons.push('is_mock=true');
  if (row.isResearchSample) reasons.push('is_research_sample=true');
  if (row.price.tone === 'red') reasons.push('no price');
  if (row.manufacturer.tone === 'red') reasons.push('unverified supplier');
  if (row.rights.tone === 'red') reasons.push('rights UNVERIFIED');
  if (!row.published) reasons.push('no image_urls');
  if (reasons.length === 0) {
    return { tone: 'green', label: 'READY', detail: '' };
  }
  return {
    tone: 'red',
    label: 'NOT READY',
    detail: reasons.join(' · '),
  };
}

function toneClasses(t: StatusTone): string {
  switch (t) {
    case 'green':
      return 'bg-emerald-900/50 text-emerald-200 border-emerald-500/40';
    case 'amber':
      return 'bg-amber-900/50 text-amber-200 border-amber-500/40';
    case 'red':
      return 'bg-red-900/40 text-red-200 border-red-500/40';
    default:
      return 'bg-brand-navy/40 text-brand-cream/60 border-brand-card-border/40';
  }
}

export default async function CatalogueCompletionPage() {
  if (process.env.NODE_ENV === 'production') notFound();

  const cycle4 = IM_MOCK_PRODUCTS.filter((p) => p.id.startsWith('cycle4-'));
  const imageCounts = loadImageCounts();
  const prov = loadProvenance();
  const reviewFile = readReviewFile();

  const rows: Row[] = cycle4.map((p) => {
    const originals = imageCounts.get(p.id);
    const review = reviewFile.products[p.id];
    const provenance = prov[p.id];

    const images = imageStatus(p, originals, review);
    const price = priceStatus(p);
    const variants = variantStatus(p, provenance);
    const manufacturer = manufacturerStatus(p);
    const origin = originStatus(p, provenance);
    const rights = rightsStatus(review);
    const publishable = publicationReady({
      images,
      price,
      manufacturer,
      rights,
      published: p.image_urls.length > 0,
      isMock: p.is_mock,
      isResearchSample: p.is_research_sample ?? false,
    });

    return {
      id: p.id,
      name: p.name,
      category: p.category_slug,
      images,
      price,
      variants,
      manufacturer,
      origin,
      rights,
      publishable,
      ready: publishable.tone === 'green',
    };
  });

  rows.sort((a, b) => a.name.localeCompare(b.name));

  const tally = {
    total: rows.length,
    has_originals: rows.filter((r) => r.images.tone !== 'red').length,
    has_price: rows.filter((r) => r.price.tone !== 'red').length,
    has_both_images_and_price: rows.filter(
      (r) => r.images.tone !== 'red' && r.price.tone !== 'red',
    ).length,
    rights_verified: rows.filter((r) => r.rights.tone === 'green').length,
    manufacturer_verified: rows.filter((r) => r.manufacturer.tone === 'green').length,
    publication_ready: rows.filter((r) => r.ready).length,
  };

  // Blocker histogram — every NOT-READY reason across the catalogue.
  const blockerCounts: Record<string, number> = {};
  for (const r of rows) {
    if (r.publishable.tone === 'green') continue;
    const reasons = (r.publishable.detail ?? '').split(' · ').filter(Boolean);
    for (const reason of reasons) {
      blockerCounts[reason] = (blockerCounts[reason] ?? 0) + 1;
    }
  }
  const blockers = Object.entries(blockerCounts).sort((a, b) => b[1] - a[1]);

  return (
    <main className="min-h-dvh bg-brand-navy px-6 py-10 text-brand-cream">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 border-b border-brand-gold/30 pb-4">
          <p className="text-[0.65rem] uppercase tracking-[0.2em] text-brand-gold/70">
            HQ · Internal · Dev-only · Catalogue completion
          </p>
          <h1 className="mt-1 text-2xl font-bold text-brand-gold">
            Catalogue Completion · Cycle 4
          </h1>
          <p className="mt-2 text-sm text-brand-cream/80">
            Owner directive 2026-12-14: move from image infrastructure to
            product completion. Every row below reflects actual data from
            the catalogue record, the HQ image-review file, and the
            research provenance file. Nothing is fabricated — missing data
            is shown as missing.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-[0.75rem] sm:grid-cols-4">
            <TallyCard label="Total products" value={tally.total} />
            <TallyCard
              label="With originals"
              value={`${tally.has_originals}/${tally.total}`}
            />
            <TallyCard
              label="With real price"
              value={`${tally.has_price}/${tally.total}`}
            />
            <TallyCard
              label="With both images + price"
              value={`${tally.has_both_images_and_price}/${tally.total}`}
            />
            <TallyCard
              label="Rights verified"
              value={`${tally.rights_verified}/${tally.total}`}
            />
            <TallyCard
              label="Supplier verified"
              value={`${tally.manufacturer_verified}/${tally.total}`}
            />
            <TallyCard
              label="Publication ready"
              value={`${tally.publication_ready}/${tally.total}`}
            />
            <div className="rounded border border-brand-card-border/40 bg-brand-navy/40 px-3 py-2">
              <div className="text-[0.6rem] uppercase tracking-wide text-brand-cream/50">
                Image library
              </div>
              <div className="text-sm text-brand-gold">
                <Link href="/hq/products/image-review" className="hover:underline">
                  Review workflow →
                </Link>
              </div>
            </div>
          </div>
        </header>

        {blockers.length > 0 && (
          <section className="mb-6 rounded-md border border-red-500/30 bg-red-900/10 p-4">
            <h2 className="text-sm font-semibold text-red-200">
              Publication blockers (catalogue-wide)
            </h2>
            <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-[0.75rem] text-brand-cream/80 sm:grid-cols-2">
              {blockers.map(([reason, n]) => (
                <li key={reason}>
                  <span className="font-mono text-red-300">{n}</span>{' '}
                  <span className="text-brand-cream/70">{reason}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="overflow-x-auto rounded-md border border-brand-card-border/60 bg-brand-navy/20">
          <table className="w-full table-auto text-left text-[0.72rem]">
            <thead className="border-b border-brand-card-border/40 text-brand-cream/60">
              <tr>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2 text-center">Images</th>
                <th className="px-3 py-2 text-center">Price</th>
                <th className="px-3 py-2 text-center">Variants</th>
                <th className="px-3 py-2 text-center">Supplier</th>
                <th className="px-3 py-2 text-center">Origin</th>
                <th className="px-3 py-2 text-center">Rights</th>
                <th className="px-3 py-2 text-center">Publishable</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-brand-card-border/20 last:border-0 align-top hover:bg-brand-navy/40"
                >
                  <td className="px-3 py-2">
                    <Link
                      href={`/hq/products/${r.id}/image-review`}
                      className="text-brand-gold hover:underline"
                    >
                      {r.name}
                    </Link>
                    <div className="text-[0.6rem] text-brand-cream/40">
                      <code>{r.id}</code>
                    </div>
                    <div className="text-[0.6rem] text-brand-cream/50">
                      {r.category}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-center">
                    <StatusPill s={r.images} />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <StatusPill s={r.price} />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <StatusPill s={r.variants} />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <StatusPill s={r.manufacturer} />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <StatusPill s={r.origin} />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <StatusPill s={r.rights} />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <StatusPill s={r.publishable} />
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-3 py-6 text-center text-brand-cream/60"
                  >
                    No cycle4 products in the catalogue.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}

function TallyCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded border border-brand-card-border/40 bg-brand-navy/40 px-3 py-2">
      <div className="text-[0.6rem] uppercase tracking-wide text-brand-cream/50">
        {label}
      </div>
      <div className="text-sm font-semibold text-brand-gold">{value}</div>
    </div>
  );
}

function StatusPill({ s }: { s: FieldStatus }) {
  return (
    <span
      title={s.detail ?? ''}
      className={`inline-block rounded border px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide ${toneClasses(s.tone)}`}
    >
      {s.label}
    </span>
  );
}
