// src/lib/im-freight/container-sizes.ts
//
// Internal (not external) dimensions of standard dry containers used
// on Indonesia → international lanes. The hard invariant from the
// sealed shipping-dimensions research is: freight tooling MUST use
// internal usable dims, never the external label dims, because the
// external width/length includes the corrugated wall and corner posts
// that cargo cannot occupy.
//
// Numbers are the industry-standard ISO/ shipping-line nominal
// internals (ISO 1496-1 + line-published values that agree within
// mm across MSC / CMA CGM / Evergreen / Maersk published cut-sheets).
// All lengths are millimetres.
//
// This is *reference data*, not a live source of truth — a carrier
// booking will attach the authoritative dims for the actual box
// allocated. The viz uses these to render a *plausible* utilisation
// picture; the honest coverage/basis badge keeps the buyer informed
// that this is an estimate, not a loading plan.

export type ImContainerKind = '20FT' | '40FT' | '40HC';

export interface ImContainerInternal {
  readonly kind: ImContainerKind;
  readonly label: string;
  /** Internal usable length (mm). */
  readonly length_mm: number;
  /** Internal usable width (mm). */
  readonly width_mm: number;
  /** Internal usable height (mm). */
  readonly height_mm: number;
  /** Maximum payload (gross minus tare) in kg, line-advertised nominal. */
  readonly max_payload_kg: number;
}

export const CONTAINER_20FT: ImContainerInternal = {
  kind: '20FT',
  label: "20' Standard",
  length_mm: 5898,
  width_mm: 2352,
  height_mm: 2393,
  max_payload_kg: 28230,
};

export const CONTAINER_40FT: ImContainerInternal = {
  kind: '40FT',
  label: "40' Standard",
  length_mm: 12032,
  width_mm: 2352,
  height_mm: 2393,
  max_payload_kg: 28750,
};

export const CONTAINER_40HC: ImContainerInternal = {
  kind: '40HC',
  label: "40' High-Cube",
  length_mm: 12032,
  width_mm: 2352,
  height_mm: 2698,
  max_payload_kg: 28600,
};

export const ALL_CONTAINERS: ReadonlyArray<ImContainerInternal> = [
  CONTAINER_20FT,
  CONTAINER_40FT,
  CONTAINER_40HC,
];

export function getContainerByKind(kind: ImContainerKind): ImContainerInternal {
  switch (kind) {
    case '20FT':
      return CONTAINER_20FT;
    case '40FT':
      return CONTAINER_40FT;
    case '40HC':
      return CONTAINER_40HC;
  }
}

/** Internal volume in cubic metres (mm³ ÷ 1e9). */
export function containerInternalM3(c: ImContainerInternal): number {
  return (c.length_mm * c.width_mm * c.height_mm) / 1_000_000_000;
}
