// src/lib/im-freight/container-fit.ts
//
// Volume + payload fit against a container's internal capacity. Pure
// division — NOT a geometric packer. The viz presents this as an
// *estimate*, with the honest coverage badge indicating how trustworthy
// the input volume is.
//
// Two gates are checked independently:
//   - volume:  total_m3 vs. container internal m³  (× 0.85 stow factor)
//   - weight:  total_kg vs. container max_payload_kg (× 0.95 margin)
// The *worse* of the two drives the verdict, because either one will
// stop a container in a real booking.

import {
  type ImContainerInternal,
  type ImContainerKind,
  containerInternalM3,
  ALL_CONTAINERS,
} from './container-sizes';

/** Industry rule-of-thumb usable fraction of a container's gross
 *  internal volume after accounting for carton geometry gaps. Used
 *  the same way the pallet efficiency factor is — to avoid claiming
 *  a load fits when real-world stow loss hasn't been accounted for. */
export const CONTAINER_STOW_FACTOR = 0.85;
/** Weight margin — avoid proposing a load that lands within 5% of the
 *  advertised payload limit. */
export const CONTAINER_WEIGHT_MARGIN = 0.95;

export type ImFitVerdict =
  | 'fits_comfortably'
  | 'fits_tight'
  | 'overflows_volume'
  | 'overflows_weight'
  | 'overflows_both';

export interface ImContainerFit {
  readonly container: ImContainerInternal;
  readonly volume_usable_m3: number;
  readonly weight_usable_kg: number;
  readonly volume_pct: number;
  readonly weight_pct: number;
  readonly verdict: ImFitVerdict;
  /** The driving ratio (worst of volume/weight) for progress bars. */
  readonly worst_pct: number;
}

export function fitInContainer(
  container: ImContainerInternal,
  total_m3: number,
  total_kg: number,
): ImContainerFit {
  const volume_usable_m3 = containerInternalM3(container) * CONTAINER_STOW_FACTOR;
  const weight_usable_kg = container.max_payload_kg * CONTAINER_WEIGHT_MARGIN;
  const volume_pct = volume_usable_m3 > 0 ? total_m3 / volume_usable_m3 : 0;
  const weight_pct = weight_usable_kg > 0 ? total_kg / weight_usable_kg : 0;
  const over_vol = volume_pct > 1;
  const over_wt = weight_pct > 1;
  const worst_pct = Math.max(volume_pct, weight_pct);

  let verdict: ImFitVerdict;
  if (over_vol && over_wt) verdict = 'overflows_both';
  else if (over_vol) verdict = 'overflows_volume';
  else if (over_wt) verdict = 'overflows_weight';
  else if (worst_pct >= 0.9) verdict = 'fits_tight';
  else verdict = 'fits_comfortably';

  return {
    container,
    volume_usable_m3,
    weight_usable_kg,
    volume_pct,
    weight_pct,
    verdict,
    worst_pct,
  };
}

/** Convenience: fit the totals against every standard container. */
export function fitInAllContainers(
  total_m3: number,
  total_kg: number,
): ReadonlyArray<ImContainerFit> {
  return ALL_CONTAINERS.map((c) => fitInContainer(c, total_m3, total_kg));
}

/** Smallest container in which the load does not overflow either
 *  gate. Returns null when even the largest option overflows — the
 *  viz uses that signal to recommend splitting the shipment. */
export function smallestFittingContainer(
  total_m3: number,
  total_kg: number,
): ImContainerFit | null {
  const order: ReadonlyArray<ImContainerKind> = ['20FT', '40FT', '40HC'];
  for (const kind of order) {
    const c = ALL_CONTAINERS.find((x) => x.kind === kind)!;
    const f = fitInContainer(c, total_m3, total_kg);
    if (f.verdict !== 'overflows_both' &&
        f.verdict !== 'overflows_volume' &&
        f.verdict !== 'overflows_weight') {
      return f;
    }
  }
  return null;
}
