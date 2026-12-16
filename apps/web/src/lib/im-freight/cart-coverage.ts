// src/lib/im-freight/cart-coverage.ts
//
// Coverage + provenance roll-up used by the fulfilment viz to render
// an honest badge. The viz MUST surface the worst-basis label from
// across all lines (never the best) so the buyer is never oversold.

import type { ImCbmTotals } from './cbm';
import { worseBasis, hasAnyProductOnlyDim } from './cbm';

export type ImCoverageLevel = 'none' | 'partial' | 'full';
export type ImCoverageKind = 'dims' | 'weights';

export interface ImCoverage {
  readonly level: ImCoverageLevel;
  readonly pct: number;
  readonly covered: number;
  readonly total: number;
}

function coverageOf(covered: number, total: number): ImCoverage {
  if (total === 0) {
    return { level: 'none', pct: 0, covered: 0, total: 0 };
  }
  if (covered === 0) return { level: 'none', pct: 0, covered, total };
  if (covered >= total) return { level: 'full', pct: 1, covered, total };
  return { level: 'partial', pct: covered / total, covered, total };
}

export interface ImCartCoverage {
  readonly dims: ImCoverage;
  readonly weights: ImCoverage;
  /** Worst (least-strong) basis across lines that have dims.
   *  null when no line has dims. */
  readonly worst_dim_basis:
    | 'supplier_declared'
    | 'researcher_estimated'
    | 'physically_verified'
    | null;
  /** Same but for weight basis. */
  readonly worst_weight_basis:
    | 'supplier_declared'
    | 'researcher_estimated'
    | 'physically_verified'
    | null;
  /** True when any priced line reports its dims as product_only
   *  (NOT packed_shipping). Freight tooling must warn in that case —
   *  packing-dimensions and product-dimensions are distinct under
   *  the sealed Freight Data Foundation doctrine. */
  readonly has_product_only_dims: boolean;
}

export function computeCartCoverage(totals: ImCbmTotals): ImCartCoverage {
  const dims = coverageOf(totals.lines_with_dims, totals.total_lines);
  const weights = coverageOf(totals.lines_with_weight, totals.total_lines);

  let worst_dim: ImCartCoverage['worst_dim_basis'] = null;
  let worst_wt: ImCartCoverage['worst_weight_basis'] = null;
  for (const l of totals.lines) {
    if (l.has_dims) worst_dim = worseBasis(worst_dim, l.dim_basis);
    if (l.has_weight) worst_wt = worseBasis(worst_wt, l.weight_basis);
  }

  return {
    dims,
    weights,
    worst_dim_basis: worst_dim,
    worst_weight_basis: worst_wt,
    has_product_only_dims: hasAnyProductOnlyDim(totals),
  };
}

export function basisLabel(
  b: 'supplier_declared' | 'researcher_estimated' | 'physically_verified' | null,
): string {
  switch (b) {
    case 'physically_verified':
      return 'Physically verified';
    case 'supplier_declared':
      return 'Supplier declared';
    case 'researcher_estimated':
      return 'Researcher estimate';
    case null:
      return 'Unconfirmed';
  }
}
