'use client';

// src/components/cart/cart-fulfilment-viz.tsx
//
// Header-mounted fulfilment visualisation for the cart side drawer.
// Owner-sealed 2026-12-16 intent: as the buyer shops, the top of the
// cart surfaces a live picture of how the cumulative load would move —
// pallet count (top-down 2D) and container utilisation (side elevation
// 2D) with a toggle to switch between 20FT / 40FT / 40HC, and clear
// provenance copy so a promise is never made from unverified data.
//
// Honesty rules (hard):
//   - Zero dimensional coverage → render an informational card that
//     says HQ will confirm after the enquiry; NO fake filled bars, NO
//     synthesised numbers.
//   - Partial coverage → prefix every number with "Est." and show
//     "N of M lines" so the buyer sees the sample size.
//   - product_only scope anywhere → packed-dim warning (packed vs
//     product dimensions are distinct under the Freight Data
//     Foundation doctrine).
//   - Worst-basis label drives the badge — never show "verified" when
//     any contributing line is only declared or estimated.
//
// Component is `'use client'` because it subscribes to the cart via
// `useSyncExternalStore` through the items prop (parent passes a
// subscribed snapshot) and manages its own toggle state.

import * as React from 'react';
import type { ImCartItem } from '@/lib/im-cart/cart-types';
import {
  computeCbmTotals,
  type ImDimensionsByProductId,
} from '@/lib/im-freight/cbm';
import { estimatePallets } from '@/lib/im-freight/pallet-estimator';
import {
  fitInContainer,
  type ImFitVerdict,
} from '@/lib/im-freight/container-fit';
import {
  getContainerByKind,
  type ImContainerKind,
} from '@/lib/im-freight/container-sizes';
import {
  computeCartCoverage,
  basisLabel,
} from '@/lib/im-freight/cart-coverage';

export interface CartFulfilmentVizProps {
  readonly items: ReadonlyArray<ImCartItem>;
  /** Optional id → dims lookup. Empty map (or omitted) renders the
   *  fully-honest "no dimensions recorded yet" state. */
  readonly dimensionsByProductId?: ImDimensionsByProductId;
}

type ViewMode = 'pallets' | '20FT' | '40FT' | '40HC';

const TOGGLE_LABEL: Record<ViewMode, string> = {
  pallets: 'Pallets',
  '20FT': "20'",
  '40FT': "40'",
  '40HC': '40 HC',
};

const VERDICT_COPY: Record<ImFitVerdict, { label: string; tone: string }> = {
  fits_comfortably: {
    label: 'Fits comfortably',
    tone: 'text-emerald-300',
  },
  fits_tight: {
    label: 'Tight — consider the next size up',
    tone: 'text-amber-300',
  },
  overflows_volume: {
    label: 'Overflows on volume — split the shipment',
    tone: 'text-rose-300',
  },
  overflows_weight: {
    label: 'Overflows on weight — split the shipment',
    tone: 'text-rose-300',
  },
  overflows_both: {
    label: 'Overflows on both — split the shipment',
    tone: 'text-rose-300',
  },
};

function fmtM3(v: number): string {
  if (v === 0) return '0.000 m³';
  if (v < 0.001) return `${(v * 1000).toFixed(2)} dm³`;
  return `${v.toFixed(3)} m³`;
}

function fmtKg(v: number): string {
  if (v === 0) return '0 kg';
  if (v < 1) return `${(v * 1000).toFixed(0)} g`;
  return `${v.toFixed(2)} kg`;
}

export function CartFulfilmentViz({
  items,
  dimensionsByProductId,
}: CartFulfilmentVizProps) {
  const [mode, setMode] = React.useState<ViewMode>('pallets');

  // All math is memoised on items + dims identity so the viz doesn't
  // recompute on every drawer re-render (e.g. open/close animation).
  const totals = React.useMemo(
    () => computeCbmTotals(items, dimensionsByProductId ?? {}),
    [items, dimensionsByProductId],
  );
  const coverage = React.useMemo(() => computeCartCoverage(totals), [totals]);
  const palletEst = React.useMemo(
    () => estimatePallets(totals.total_m3),
    [totals.total_m3],
  );

  // No cart content yet → render nothing. The empty-cart state in the
  // drawer already says enough.
  if (items.length === 0) {
    return null;
  }

  const hasAnyDims = coverage.dims.level !== 'none';
  const estPrefix = coverage.dims.level === 'full' ? '' : 'Est. ';

  return (
    <section
      data-im-cart-fulfilment-viz
      aria-label="Shipment preview"
      className="mx-4 mt-3 rounded-lg border border-brand-gold/25 bg-brand-navy-card/80 p-3"
    >
      {/* Header + toggles */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-black uppercase tracking-wider text-brand-cream/55">
            Shipment preview
          </div>
          <div className="mt-0.5 text-[13px] font-black text-brand-cream">
            {estPrefix}
            {fmtM3(totals.total_m3)} · {fmtKg(totals.total_kg)}
          </div>
        </div>
        <div
          role="tablist"
          aria-label="Shipment view mode"
          className="inline-flex rounded-full bg-brand-navy p-0.5 text-[10px] font-black uppercase tracking-wide"
        >
          {(Object.keys(TOGGLE_LABEL) as ViewMode[]).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={mode === k}
              onClick={() => setMode(k)}
              data-im-fulfilment-toggle={k}
              className={`rounded-full px-2.5 py-1 transition ${
                mode === k
                  ? 'bg-brand-gold text-brand-navy'
                  : 'text-brand-cream/70 hover:text-brand-cream'
              }`}
            >
              {TOGGLE_LABEL[k]}
            </button>
          ))}
        </div>
      </div>

      {/* Honest coverage + basis badge */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-brand-cream/70">
        {hasAnyDims ? (
          <span>
            Dimensions: <strong>{coverage.dims.covered}</strong> of{' '}
            {coverage.dims.total} lines ·{' '}
            <span className="text-brand-cream">
              {basisLabel(coverage.worst_dim_basis)}
            </span>
          </span>
        ) : (
          <span data-im-fulfilment-no-dims>
            No packed dimensions recorded yet — HQ confirms after enquiry.
          </span>
        )}
        {coverage.weights.covered > 0 ? (
          <span>
            Weights: <strong>{coverage.weights.covered}</strong> of{' '}
            {coverage.weights.total} lines ·{' '}
            <span className="text-brand-cream">
              {basisLabel(coverage.worst_weight_basis)}
            </span>
          </span>
        ) : null}
        {coverage.has_product_only_dims ? (
          <span className="text-amber-300" data-im-fulfilment-product-only>
            Some dims are product-only; packed size may be larger.
          </span>
        ) : null}
      </div>

      {/* Graphic body — collapse when there's nothing to render */}
      <div className="mt-3">
        {hasAnyDims ? (
          mode === 'pallets' ? (
            <PalletsView
              pallets={palletEst.pallets}
              lastFill={palletEst.last_pallet_fill}
              totalM3={totals.total_m3}
              usableM3={palletEst.pallet_usable_m3}
            />
          ) : (
            <ContainerView
              kind={mode}
              totalM3={totals.total_m3}
              totalKg={totals.total_kg}
              isEstimate={coverage.dims.level !== 'full'}
            />
          )
        ) : (
          <div className="rounded-md border border-dashed border-brand-cream/20 p-3 text-center text-[11px] text-brand-cream/55">
            Graphics will appear once this cart has at least one line with
            packed dimensions.
          </div>
        )}
      </div>
    </section>
  );
}

// ─── Pallets view ────────────────────────────────────────────────────

interface PalletsViewProps {
  readonly pallets: number;
  readonly lastFill: number;
  readonly totalM3: number;
  readonly usableM3: number;
}

/** Grid of top-down pallet rectangles, 1200×1000 drawn at 36×30 px.
 *  Last pallet renders with a partial fill overlay reflecting its
 *  utilisation. */
function PalletsView({
  pallets,
  lastFill,
  totalM3,
  usableM3,
}: PalletsViewProps) {
  const display = Math.min(pallets, 12);
  const palletW = 36;
  const palletH = 30;
  const gap = 6;
  const perRow = 6;
  const rows = Math.ceil(display / perRow);
  const svgW = perRow * palletW + (perRow - 1) * gap;
  const svgH = rows * palletH + (rows - 1) * gap;

  const rects: React.ReactNode[] = [];
  for (let i = 0; i < display; i++) {
    const r = Math.floor(i / perRow);
    const c = i % perRow;
    const x = c * (palletW + gap);
    const y = r * (palletH + gap);
    const isLast = i === display - 1 && display === pallets;
    const fill = isLast ? Math.max(0.08, lastFill) : 1;
    rects.push(
      <g key={i}>
        <rect
          x={x}
          y={y}
          width={palletW}
          height={palletH}
          rx={2}
          fill="#1e293b"
          stroke="rgba(214,166,61,0.55)"
          strokeWidth={1}
        />
        <rect
          x={x + 2}
          y={y + palletH - (palletH - 4) * fill - 2}
          width={palletW - 4}
          height={(palletH - 4) * fill}
          rx={1}
          fill="rgba(214,166,61,0.75)"
        />
      </g>,
    );
  }

  return (
    <div>
      <svg
        role="img"
        aria-label={`${pallets} pallet${pallets === 1 ? '' : 's'}`}
        width="100%"
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="h-auto max-h-28 w-full"
      >
        {rects}
      </svg>
      <div className="mt-2 text-[11px] text-brand-cream/80">
        <strong className="text-brand-cream">
          Est. {pallets} pallet{pallets === 1 ? '' : 's'}
        </strong>
        {pallets > 12 ? ' (12 shown)' : ''} · last pallet ~{Math.round(lastFill * 100)}%
        full · {totalM3.toFixed(3)} m³ / {usableM3.toFixed(3)} m³ usable each
      </div>
      <div className="mt-0.5 text-[10px] text-brand-cream/50">
        1200 × 1000 × 1800 mm pallet, 85% packing efficiency. Rough
        count — final load plan from the carrier.
      </div>
    </div>
  );
}

// ─── Container view ──────────────────────────────────────────────────

interface ContainerViewProps {
  readonly kind: ImContainerKind;
  readonly totalM3: number;
  readonly totalKg: number;
  readonly isEstimate: boolean;
}

/** Side-elevation 2D of the chosen container with a filled rectangle
 *  tracking volume utilisation. Weight bar sits below. */
function ContainerView({
  kind,
  totalM3,
  totalKg,
  isEstimate,
}: ContainerViewProps) {
  const container = getContainerByKind(kind);
  const fit = fitInContainer(container, totalM3, totalKg);
  const verdict = VERDICT_COPY[fit.verdict];

  // Container drawn to its length:height aspect (height exaggerated
  // slightly for mobile legibility — ratio is noted in the sublabel).
  const svgW = 280;
  const aspect = container.height_mm / container.length_mm;
  const bodyH = Math.max(36, svgW * aspect * 2.2);
  const svgH = bodyH + 12;

  // Fill grows from the floor up to simulate a partially-loaded box.
  const fillPct = Math.min(1, fit.volume_pct);
  const fillH = bodyH * fillPct;

  const volPctRounded = Math.round(fit.volume_pct * 100);
  const wtPctRounded = Math.round(fit.weight_pct * 100);

  return (
    <div>
      <svg
        role="img"
        aria-label={`${container.label} — ${volPctRounded}% volume full`}
        width="100%"
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="h-auto w-full"
      >
        {/* Container body */}
        <rect
          x={1}
          y={1}
          width={svgW - 2}
          height={bodyH}
          rx={3}
          fill="#0f172a"
          stroke="rgba(214,166,61,0.5)"
          strokeWidth={1}
        />
        {/* Door line at the right */}
        <line
          x1={svgW - 18}
          y1={2}
          x2={svgW - 18}
          y2={bodyH - 1}
          stroke="rgba(214,166,61,0.3)"
          strokeDasharray="2 2"
        />
        {/* Load fill */}
        <rect
          x={2}
          y={1 + bodyH - fillH}
          width={svgW - 22}
          height={fillH}
          fill={
            fit.verdict === 'fits_comfortably'
              ? 'rgba(52,211,153,0.55)'
              : fit.verdict === 'fits_tight'
                ? 'rgba(252,211,77,0.6)'
                : 'rgba(251,113,133,0.6)'
          }
        />
        {/* Ground line */}
        <line
          x1={1}
          y1={bodyH + 6}
          x2={svgW - 1}
          y2={bodyH + 6}
          stroke="rgba(214,166,61,0.25)"
          strokeWidth={1}
        />
      </svg>

      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div className="text-[12px] font-black text-brand-cream">
          {container.label}
          {isEstimate ? ' (est.)' : ''}
        </div>
        <div className={`text-[11px] font-black ${verdict.tone}`}>
          {verdict.label}
        </div>
      </div>

      <div className="mt-2 space-y-1.5">
        <FitBar
          label="Volume"
          pct={fit.volume_pct}
          usedLabel={`${fmtM3(totalM3)} / ${fmtM3(fit.volume_usable_m3)}`}
          pctLabel={`${volPctRounded}%`}
        />
        <FitBar
          label="Weight"
          pct={fit.weight_pct}
          usedLabel={`${fmtKg(totalKg)} / ${fmtKg(fit.weight_usable_kg)}`}
          pctLabel={`${wtPctRounded}%`}
        />
      </div>

      <div className="mt-2 text-[10px] text-brand-cream/50">
        Internal dims {container.length_mm}×{container.width_mm}×
        {container.height_mm} mm · 85% stow, 95% weight margin. Rough
        fit — the carrier's load plan is authoritative.
      </div>
    </div>
  );
}

interface FitBarProps {
  readonly label: string;
  readonly pct: number;
  readonly usedLabel: string;
  readonly pctLabel: string;
}

function FitBar({ label, pct, usedLabel, pctLabel }: FitBarProps) {
  const clamped = Math.max(0, Math.min(1, pct));
  const over = pct > 1;
  return (
    <div>
      <div className="flex items-baseline justify-between text-[10.5px] text-brand-cream/70">
        <span>{label}</span>
        <span className="font-mono">{usedLabel}</span>
        <span className={over ? 'font-black text-rose-300' : 'font-black text-brand-cream'}>
          {pctLabel}
        </span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-brand-navy">
        <div
          className={
            over
              ? 'h-full rounded-full bg-rose-400'
              : pct >= 0.9
                ? 'h-full rounded-full bg-amber-300'
                : 'h-full rounded-full bg-emerald-400'
          }
          style={{ width: `${clamped * 100}%` }}
        />
      </div>
    </div>
  );
}
