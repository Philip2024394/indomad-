// Audit price coverage across all publicly-visible products.
import * as fs from 'node:fs';
import { IM_MOCK_PRODUCTS } from '../src/lib/im-cart/mock-catalogue';

const ovr = JSON.parse(fs.readFileSync('./data/hq-product-overrides.json', 'utf8'));

const visible = IM_MOCK_PRODUCTS.filter((p) => {
  const o = ovr[p.id];
  return o && o.publication_mode === 'coming_soon' && o.is_active !== false;
});

console.log('Publicly visible products in catalogue:', visible.length);

let withEnPrice = 0, withIdPrice = 0, withAnyVariants = 0, withVariantOverride = 0;
const noPrice: Array<{ id: string; en: unknown; idp: unknown }> = [];
const noVariantOverride: string[] = [];

for (const p of visible) {
  const en = p.price_by_locale?.en?.minor;
  const idp = p.price_by_locale?.id?.minor;
  if (typeof en === 'number' && en > 0) withEnPrice++;
  if (typeof idp === 'number' && idp > 0) withIdPrice++;
  if (en == null || en === 0) noPrice.push({ id: p.id, en, idp });
  const vrows = p.variants?.rows;
  if (vrows && vrows.length) {
    withAnyVariants++;
    const hasOverride = vrows.some((v: any) => v.price_minor_override != null);
    if (hasOverride) withVariantOverride++;
    else noVariantOverride.push(p.id);
  }
}

console.log('  with en price > 0:', withEnPrice);
console.log('  with id price > 0:', withIdPrice);
console.log('  without a usable price:', noPrice.length);
console.log('  have variants block:', withAnyVariants);
console.log('    with price_minor_override:', withVariantOverride);
console.log('    without price_minor_override:', noVariantOverride.length);

if (noPrice.length) {
  console.log('\nFirst 5 without price:');
  noPrice.slice(0, 5).forEach((x) =>
    console.log(`  ${x.id}  en=${x.en} id=${x.idp}`),
  );
  console.log(`  ... (${noPrice.length} total)`);
}

if (noVariantOverride.length) {
  console.log('\nFirst 5 variant blocks without price_minor_override:');
  noVariantOverride.slice(0, 5).forEach((id) => console.log(`  ${id}`));
  console.log(`  ... (${noVariantOverride.length} total)`);
}
