// Apply the owner's +10% listing margin to the 5 Round-2 indicative
// prices. Sealed directive 2026-12-14:
//   "prices must be correct copied rp indonisea rp and converted to
//    language currency and also all products have 10% profit added
//    to them during listing"
//
// Source of truth: raw IDR captured from Shopee flash-sale (round-2
// batch) — recorded as `indicative_reference`. Policy:
//   new_idr = round(source_idr * 1.10)
//   new_gbp_pence = round(new_idr / 200)         // 20,000 IDR/GBP
//   variant price_minor_override (GBP pence) = round(old * 1.10)
//
// price_basis stays 'indicative_reference' — not supplier_confirmed,
// coming_soon stays coming_soon, purchasable stays false. Owner has
// explicitly asked to apply the margin before supplier confirmation.

import * as fs from 'node:fs';
import * as path from 'node:path';

const MC = path.resolve('./src/lib/im-cart/mock-catalogue.ts');
let src = fs.readFileSync(MC, 'utf8');

// Raw source IDR captured from hq_records_workshop.json (flash-sale).
const PRICES: Record<string, { old_idr: number; old_gbp: number; variants: Array<[number, number]> }> = {
  'hex-key-set-9pc-s2-steel-ball-point': {
    old_idr: 72_312, old_gbp: 362,
    variants: [[362, 0], [427, 0]], // old → placeholder for new
  },
  'adjustable-digital-soldering-iron-60w': {
    old_idr: 85_300, old_gbp: 427,
    variants: [[427, 0], [598, 0]],
  },
  'digital-clamp-multimeter-600a-ncv': {
    old_idr: 282_992, old_gbp: 1415,
    // Multimeter has no variants block in the catalogue. Leaving this
    // empty so we only touch price_by_locale on this record. Earlier
    // comment suggested a copy-paste bug from socket-wrench, but direct
    // inspection shows no variants field at all on this record.
    variants: [],
  },
  'socket-wrench-set-12pc-half-inch-drive': {
    old_idr: 115_800, old_gbp: 579,
    variants: [[579, 0], [683, 0]],
  },
  'socket-and-drill-bit-kit-53pc-quarter-inch': {
    old_idr: 223_836, old_gbp: 1119,
    variants: [[1119, 0], [1287, 0]],
  },
};

function applyMargin(n: number): number {
  return Math.round(n * 1.10);
}

const report: string[] = [];

for (const [id, spec] of Object.entries(PRICES)) {
  const newIdr = applyMargin(spec.old_idr);
  const newGbp = Math.round(newIdr / 200);

  // Match the price_by_locale block for THIS record only — anchor on
  // the product id's surrounding context (the record block above).
  const idAnchor = `id: '${id}'`;
  const idPos = src.indexOf(idAnchor);
  if (idPos < 0) throw new Error(`id anchor not found: ${id}`);

  // Find the price_by_locale starting after the id anchor.
  const priceStart = src.indexOf('price_by_locale:', idPos);
  if (priceStart < 0) throw new Error(`price_by_locale not found after ${id}`);
  // The block closes with `\n    },` — match the outer brace, not the
  // inner `{ minor: ..., currency: 'GBP' },`.
  const priceEnd = src.indexOf('\r\n    },', priceStart) + '\r\n    },'.length;
  const oldBlock = src.slice(priceStart, priceEnd);
  const oldIdrStr = spec.old_idr.toString().replace(/(\d)(?=(\d{3})+$)/g, '$1_');
  const newIdrStr = newIdr.toString().replace(/(\d)(?=(\d{3})+$)/g, '$1_');

  // Verify the old block contains the expected numbers so we fail fast
  // if anything has changed under our feet.
  if (!oldBlock.includes(spec.old_gbp.toString())) {
    throw new Error(`${id}: expected old GBP ${spec.old_gbp} not found in ${oldBlock}`);
  }
  if (!oldBlock.includes(oldIdrStr)) {
    throw new Error(`${id}: expected old IDR ${oldIdrStr} not found in ${oldBlock}`);
  }

  const newBlock = oldBlock
    .replace(`minor: ${spec.old_gbp}`, `minor: ${newGbp}`)
    .replace(`minor: ${oldIdrStr}`, `minor: ${newIdrStr}`);

  src = src.slice(0, priceStart) + newBlock + src.slice(priceEnd);
  report.push(`${id}: IDR ${spec.old_idr} → ${newIdr}, GBP ${spec.old_gbp}p → ${newGbp}p`);

  // Now the variants: find the variants block scoped to this record.
  // Skip entirely if PRICES says this record has no variants — prevents
  // scribbling into the NEXT record's variants block.
  if (spec.variants.length === 0) {
    report.push(`  (no variants for this record)`);
    continue;
  }
  const variantsPos = src.indexOf('variants:', priceEnd);
  if (variantsPos < 0) {
    report.push(`  (no variants block)`);
    continue;
  }
  // Match the first `\r\n    },\r\n` OR `\r\n    }\r\n` after
  // variantsPos — variants may be the last field in a record (no
  // trailing comma) e.g. the multimeter record. Previous version used
  // `    },\r\n` only and silently ran into the NEXT record's close,
  // scribbling the wrong variants.
  const vEndRe = /\r\n    },?\r\n/;
  const vEndMatch = vEndRe.exec(src.slice(variantsPos));
  if (!vEndMatch) throw new Error(`${id}: variants block end not found`);
  const variantsEnd = variantsPos + vEndMatch.index + vEndMatch[0].length;
  const variantsBlock = src.slice(variantsPos, variantsEnd);

  let newVariantsBlock = variantsBlock;
  for (const [oldP] of spec.variants) {
    const newP = applyMargin(oldP);
    const marker = `price_minor_override: ${oldP}`;
    const replacement = `price_minor_override: ${newP}`;
    if (!newVariantsBlock.includes(marker)) {
      console.error(`DEBUG ${id} variants block:\n${newVariantsBlock}\nEND`);
      throw new Error(`${id}: variant ${oldP} not found`);
    }
    // Replace only the first occurrence to allow identical numbers to
    // appear twice in correct order.
    newVariantsBlock = newVariantsBlock.replace(marker, replacement);
    report.push(`  variant ${oldP}p → ${newP}p`);
  }
  src = src.slice(0, variantsPos) + newVariantsBlock + src.slice(variantsEnd);
}

fs.writeFileSync(MC, src);
console.log('--- Round-2 +10% margin applied ---');
for (const line of report) console.log(line);
