// src/lib/im-variants/templates.ts
//
// Size-chart templates for IndoniseaMade. Re-authored from
// `nexapp/src/lib/nex-native/variant-templates.ts` on 2026-12-12 per
// owner's direct command. The NEX repo is not touched.
//
// Each template is a named, ordered list of variant values plus a
// `wantsSizeChart` flag that the product page uses to decide whether
// to render the size chart block alongside the variant picker.

import type { ImVariantAxis } from './axes';

export interface ImVariantTemplate {
  readonly key: string;
  readonly label: string;
  readonly axis: ImVariantAxis;
  /** Short hint shown next to the template in a seller picker. */
  readonly hint: string;
  readonly values: ReadonlyArray<string>;
  /** When true, the product page renders a size chart block whenever
   *  this template drives the variant group. */
  readonly wantsSizeChart?: boolean;
}

export const IM_VARIANT_TEMPLATES: ReadonlyArray<ImVariantTemplate> = [
  {
    key: 'clothing_letter',
    label: 'Clothing — XS to 3XL',
    axis: 'size',
    hint: 'Letter sizes for apparel',
    values: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'],
    wantsSizeChart: true,
  },
  {
    key: 'shoe_eu',
    label: 'Shoe — EU 35 to 46',
    axis: 'size',
    hint: 'European shoe sizes',
    values: ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46'],
    wantsSizeChart: true,
  },
  {
    key: 'shoe_us_men',
    label: 'Shoe — US men 6 to 13',
    axis: 'size',
    hint: 'US men shoe sizes',
    values: ['6', '7', '8', '9', '10', '11', '12', '13'],
    wantsSizeChart: true,
  },
  {
    key: 'shoe_us_women',
    label: 'Shoe — US women 5 to 11',
    axis: 'size',
    hint: 'US women shoe sizes',
    values: ['5', '6', '7', '8', '9', '10', '11'],
    wantsSizeChart: true,
  },
  {
    key: 'shoe_uk',
    label: 'Shoe — UK 3 to 12',
    axis: 'size',
    hint: 'UK shoe sizes',
    values: ['3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
    wantsSizeChart: true,
  },
  {
    key: 'ring_us',
    label: 'Ring — US 4 to 13',
    axis: 'size',
    hint: 'US ring sizes',
    values: ['4', '5', '6', '7', '8', '9', '10', '11', '12', '13'],
    wantsSizeChart: true,
  },
  {
    key: 'belt_cm',
    label: 'Belt — 70 cm to 120 cm',
    axis: 'size',
    hint: 'Belt waist circumference (cm)',
    values: ['70', '75', '80', '85', '90', '95', '100', '105', '110', '115', '120'],
    wantsSizeChart: true,
  },
  {
    key: 'custom_size',
    label: 'Custom sizes',
    axis: 'size',
    hint: 'Seller-authored size list',
    values: [],
    wantsSizeChart: true,
  },
];

export function findImTemplate(key: string): ImVariantTemplate | null {
  return IM_VARIANT_TEMPLATES.find((t) => t.key === key) ?? null;
}
