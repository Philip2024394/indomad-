// src/lib/im-variants/axes.ts
//
// Variant axis constants for IndoniseaMade. Re-authored from the NEX
// `VARIANT_AXES` constant (nexapp/src/components/nex-native/product-create/
// VariantsBuilder.tsx) on 2026-12-12 per owner's direct command to carry
// the full 10-axis set over to IM product pages. The NEX repo is not
// touched — this file re-states the same union locally so IM is
// self-contained and can evolve independently.

export const IM_VARIANT_AXES = [
  { value: 'size', label: 'Size' },
  { value: 'colour', label: 'Colour' },
  { value: 'material', label: 'Material' },
  { value: 'package', label: 'Package' },
  { value: 'duration', label: 'Duration' },
  { value: 'style', label: 'Style / Model' },
  { value: 'finish', label: 'Finish' },
  { value: 'fit', label: 'Fit' },
  { value: 'pack_size', label: 'Pack size' },
  { value: 'other', label: 'Other' },
] as const;

export type ImVariantAxis = (typeof IM_VARIANT_AXES)[number]['value'];

export function imAxisLabel(axis: ImVariantAxis): string {
  return IM_VARIANT_AXES.find((a) => a.value === axis)?.label ?? axis;
}
