// src/lib/im-cart/spec-translation.ts
//
// Owner directive 2026-12-14 (FOUNDER ORDER — FINISH THE ACTUAL PRODUCT
// LISTINGS):
//
//   "Preserve original variant labels and map them into customer-readable
//    English."
//   "Trace every product field from its original research record through…
//    Fix the underlying mapping and persistence problems. Do not manually
//    patch the same missing field separately in several UI components."
//
// The cycle4 research pipeline captured Indonesian attribute LABELS and
// VALUES verbatim from the source platform and the mock catalogue copied
// them straight into `spec`. They flowed through the merge layer to the
// customer page in Indonesian ("Berat Produk", "Masa Penyimpanan",
// "Halal", "Home-made", "Ya"). This module is the single boundary
// translation layer:
//
//   catalogue(spec) → applyOverride → toCustomerSpec() → render
//
// Internal HQ views keep the raw Indonesian label (so the admin can
// reconcile against the source listing). Only the customer-facing render
// path calls toCustomerSpec().
//
// No invention. Every mapping is either:
//   - a direct 1:1 marketplace-attribute translation documented in the
//     scraper's attribute-id space, or
//   - a safe token translation for a commonly-recurring Indonesian word
//     ("Ya" / "Tidak" / "Baru" / "Halal") where the English equivalent
//     is unambiguous.
// Unknown tokens pass through untouched — never guessed.

import { toCustomerSpecValue } from './spec-display';

/**
 * Indonesian → English specification LABEL map. Source: direct
 * marketplace-attribute translations as they appear in
 * `cycle4-research-provenance.json`. Unknown labels pass through
 * unchanged so new attributes never silently mistranslate.
 */
const LABEL_MAP: Record<string, string> = {
  Acara: 'Occasion',
  'Alat Musik Tradisional': 'Traditional musical instrument',
  'Asal Produk': 'Country of origin',
  Bahan: 'Material',
  'Bahan Non Halal': 'Non-halal ingredients',
  'Bentuk Bunga': 'Flower shape',
  'Berat Produk': 'Weight',
  'Build-in Battery': 'Built-in battery',
  'Crop Top': 'Crop top',
  'Dimensi (P x L x T)': 'Dimensions (L × W × H)',
  Fitur: 'Features',
  'Fitur Smartwatch': 'Smartwatch features',
  'Furniture Lipat': 'Foldable furniture',
  'Garis Leher': 'Neckline',
  Gaya: 'Style',
  'Gaya Kalung/Gelang Tangan': 'Necklace / bracelet style',
  'Jenis Atasan': 'Top type',
  'Jenis Bahan Bakar Motor': 'Fuel type',
  'Jenis Bunga': 'Flower type',
  'Jenis Garansi': 'Warranty type',
  'Jenis Kelamin': 'Gender',
  'Jenis Kulit': 'Leather type',
  'Jenis Makanan': 'Food type',
  'Jenis Penyimpanan': 'Storage type',
  'Jenis Sepeda Motor': 'Motorbike type',
  'Jenis Transmisi Motor': 'Transmission type',
  'Jumlah Produk Dalam Kemasan': 'Quantity per pack',
  'Jumlah Tempat Duduk': 'Number of seats',
  'Kain Pelapis': 'Upholstery fabric',
  'Kapasitas Penyimpanan': 'Storage capacity',
  'Kapasitas Silinder Sepeda Motor': 'Engine capacity',
  Kecil: 'Small',
  'Kesesuaian Platform': 'Platform compatibility',
  'Keunggulan Matras': 'Mattress feature',
  'Koleksi Barang Antik': 'Antiques collection',
  Kondisi: 'Condition',
  'Masa Garansi': 'Warranty duration',
  'Masa Penyimpanan': 'Shelf life',
  'Material Strap': 'Strap material',
  'Menu Makanan Khusus': 'Dietary preference',
  Model: 'Model',
  'Model Celana': 'Trouser style',
  'Model Kancing': 'Button style',
  'Model Motor': 'Motorbike model',
  'Model Sepatu': 'Shoe style',
  'Model Tas': 'Bag style',
  Motif: 'Pattern',
  Musim: 'Season',
  'Mystery Box': 'Mystery box',
  'No. Izin Edar ( Alkes , PKRT )': 'Medical-device registration no.',
  'No. Sertifikasi (Halal)': 'Halal certification no.',
  'No.Sertifikat (POSTEL)': 'POSTEL certificate no.',
  'No.Sertifikat (SNI,K3L,UTTP)': 'SNI / K3L / UTTP certificate no.',
  'Panjang Atasan': 'Top length',
  'Panjang Celana': 'Trouser length',
  'Panjang Dress/Rok': 'Dress / skirt length',
  'Panjang Lengan': 'Sleeve length',
  'Panjang Luaran': 'Outerwear length',
  'Penutup Tas': 'Bag closure',
  'Produk Custom': 'Custom product',
  'Quantity per Pack': 'Quantity per pack',
  Rasa: 'Flavour',
  'Rekomendasi Usia': 'Recommended age',
  'SIRIM Certified': 'SIRIM certified',
  'Sertifikat Halal': 'Halal certificate',
  'Set Tas': 'Bag set',
  'Spesies Tanaman': 'Plant species',
  'Tahan Air': 'Water-resistant',
  'Tahun Rilis': 'Release year',
  'Tampilan Kulit': 'Leather finish',
  Tegangan: 'Voltage',
  'Tekstur Kulit': 'Leather texture',
  'Tinggi Hak': 'Heel height',
  'Tinggi Pinggang': 'Waist height',
  'Tipe Bawahan': 'Bottoms type',
  'Tipe Jaket': 'Jacket type',
  'Tipe Kerah': 'Collar type',
  'Tipe Paket': 'Pack type',
  'Tipe Pengikat': 'Fastener type',
  'Tipe Sepeda': 'Bicycle type',
  'Tipe Ujung Sepatu': 'Shoe toe shape',
  'Ukuran Jumbo': 'Jumbo size',
  'Ukuran Layar': 'Screen size',
  'Ukuran Per Produk': 'Size per unit',
  'Ukuran Tas': 'Bag size',
  'Wide Fit': 'Wide fit',
  'Zat Aktif': 'Active ingredient',
};

/**
 * Single-token Indonesian → English value translations. Applied per
 * comma-separated segment so compound values like
 * "Atletis, Basic, Street Style" translate token-by-token.
 */
const VALUE_TOKEN_MAP: Record<string, string> = {
  // boolean-ish
  Ya: 'Yes',
  Iya: 'Yes',
  Tidak: 'No',
  Ada: 'Yes',
  'Belum Ada': 'None yet',
  'belum ada': 'None yet',
  belum: 'Not yet',
  // condition
  Baru: 'New',
  Bekas: 'Used',
  // warranty
  'Garansi Internasional': 'International warranty',
  'Garansi Supplier': 'Supplier warranty',
  'Tidak Garansi': 'No warranty',
  'Tidak garansi': 'No warranty',
  // gender
  Wanita: 'Women',
  Pria: 'Men',
  Unisex: 'Unisex',
  // materials
  Katun: 'Cotton',
  Kulit: 'Leather',
  'Kulit sintetis': 'Synthetic leather',
  Denim: 'Denim',
  Rajut: 'Knit',
  Polos: 'Plain',
  Timbul: 'Textured',
  Sutra: 'Silk',
  Karet: 'Rubber',
  Busa: 'Foam',
  Kain: 'Fabric',
  Plastik: 'Plastic',
  Silikon: 'Silicone',
  Mesh: 'Mesh',
  Satin: 'Satin',
  Lainnya: 'Other',
  lainnya: 'Other',
  Berlian: 'Diamond',
  'Lapisan Logam': 'Metal plating',
  Titanium: 'Titanium',
  'Bismuth & Magnet': 'Bismuth & magnet',
  // patterns / motifs
  'Bunga-bunga': 'Floral',
  'Garis-garis': 'Striped',
  Grafik: 'Graphic',
  Logo: 'Logo',
  Print: 'Print',
  // style
  Kasual: 'Casual',
  Klasik: 'Classic',
  Korean: 'Korean',
  Basic: 'Basic',
  Atletis: 'Athletic',
  athletic: 'Athletic',
  Retro: 'Retro',
  'Street Style': 'Street style',
  Vintage: 'Vintage',
  Elegan: 'Elegant',
  Seksi: 'Sexy',
  Minimalis: 'Minimalist',
  Baroque: 'Baroque',
  // sleeve / neckline / fit
  'Lengan Panjang': 'Long sleeve',
  'Lengan Pendek': 'Short sleeve',
  'Lengan pendek': 'Short sleeve',
  'Kerah Bulat': 'Round collar',
  'Kerah Spread': 'Spread collar',
  Halter: 'Halter',
  'High Waist': 'High-waisted',
  'Wide Leg': 'Wide leg',
  Kulot: 'Culottes',
  Maxi: 'Maxi',
  Panjang: 'Long',
  Medium: 'Medium',
  Straight: 'Straight',
  // closures / details
  Resleting: 'Zipper',
  sleting: 'Zipper',
  Rib: 'Rib',
  Tali: 'Strap',
  Rantai: 'Chain',
  'Rantai & Link': 'Chain & link',
  'Tanpa Hak': 'Flat',
  'Ujung Bulat': 'Round toe',
  Windbreakers: 'Windbreaker',
  'Slot Laptop': 'Laptop slot',
  'Termasuk Organizer': 'Includes organiser',
  'Setengah Lingkaran': 'Half circle',
  // seasons
  'Musim Dingin': 'Winter',
  'Musim Gugur': 'Autumn',
  'Musim Panas': 'Summer',
  'Musim Semi': 'Spring',
  'empat musim': 'All seasons',
  'semua musim': 'All seasons',
  // occasions
  'hari spesial': 'Special occasions',
  'semua acara': 'All occasions',
  // food
  'Home-made': 'Home-made',
  Cupboard: 'Cupboard storage',
  Halal: 'Halal',
  'Tidak mengandung bahan Non Halal': 'No non-halal ingredients',
  'Sajian Besar': 'Large serving',
  Multipack: 'Multipack',
  'mix flavour': 'Mixed flavours',
  'gula pasir, sirup gula (glucose syrup), gelatin sapi (100% halal), vanilla':
    'Sugar, glucose syrup, beef gelatin (100% halal), vanilla',
  // flowers
  Buket: 'Bouquet',
  Bunga: 'Flower',
  Artificial: 'Artificial',
  // bikes / scooters
  'Sepeda Anak': "Children's bike",
  Skuter: 'Scooter',
  'Skuter Listrik': 'Electric scooter',
  Listrik: 'Electric',
  // place
  Indonesia: 'Indonesia',
  Lokal: 'Local',
  // shoes
  Sneakers: 'Sneakers',
  Reguler: 'Regular',
  // wearables / watches
  'Pemantau Kalori': 'Calorie monitor',
  'Tampilan Jam': 'Watch display',
  'Pemantau Detak Jantung': 'Heart-rate monitor',
  'Pemutar Musik': 'Music player',
  'Alat Pengukur Langkah': 'Pedometer',
  // mattress
  'Menyangga Leher & Punggung': 'Neck & back support',
  // age/time singulars
  '1 Bulan': '1 month',
  '3 Bulan': '3 months',
  '12 Bulan': '12 months',
  '3 Tahun': '3 years',
  '4-5 tahun': '4–5 years',
  '8-9 tahun': '8–9 years',
  '>7 tahun': '>7 years',
  '8 Years Above': '8+ years',
  // misc
  Drill: 'Drill',
  Matte: 'Matte',
  Taslan: 'Taslan',
  taslan: 'Taslan',
  velboa: 'Velboa',
  Yes: 'Yes',
  No: 'No',
};

/** Normalise measurement strings like "750g", "220V", "2.3inches",
 *  "155cm*55cm*50cm" into their standard presentation. Single-pass,
 *  idempotent, locale-agnostic. */
function normaliseMeasurement(s: string): string {
  const t = s.trim();
  // compound dimension: 155cm*55cm*50cm → 155 × 55 × 50 cm
  const compound = t.match(/^(\d+)(?:cm)?\s*[*xX×]\s*(\d+)(?:cm)?\s*[*xX×]\s*(\d+)(?:cm)?$/);
  if (compound) {
    return `${compound[1]} × ${compound[2]} × ${compound[3]} cm`;
  }
  // 2x3x4 bare
  const bare3 = t.match(/^(\d+)\s*[xX×]\s*(\d+)\s*[xX×]\s*(\d+)$/);
  if (bare3) return `${bare3[1]} × ${bare3[2]} × ${bare3[3]}`;
  // weight
  const wG = t.match(/^(\d+(?:\.\d+)?)\s*[gG][rR]?$|^(\d+(?:\.\d+)?)[gG]\/[gG][rR]?$/);
  if (wG) return `${wG[1] ?? wG[2]} g`;
  const wG2 = t.match(/^(\d+(?:\.\d+)?)[gG][rR]$/); // 500GR
  if (wG2) return `${wG2[1]} g`;
  const wKg = t.match(/^(\d+(?:\.\d+)?)\s*[kK][gG]$/);
  if (wKg) return `${wKg[1]} kg`;
  // voltage
  const v = t.match(/^(\d+)\s*[vV]$/);
  if (v) return `${v[1]} V`;
  // length cm
  const cm = t.match(/^(\d+)\s*[cC][mM]$/);
  if (cm) return `${cm[1]} cm`;
  // inches
  const inc = t.match(/^(\d+(?:\.\d+)?)\s*inches?$/);
  if (inc) return `${inc[1]} inches`;
  // storage GB/MB
  const gb = t.match(/^(\d+)\s*GB$/i);
  if (gb) return `${gb[1]} GB`;
  // engine cc
  const cc = t.match(/^<\s*(\d+)\s*cc$/i);
  if (cc) return `<${cc[1]} cc`;
  return t;
}

/** Translate a single value token (no comma splitting). */
function translateValueToken(token: string): string {
  const trimmed = token.trim();
  if (!trimmed) return trimmed;
  // Exact match first
  if (VALUE_TOKEN_MAP[trimmed]) return VALUE_TOKEN_MAP[trimmed];
  // Case-insensitive exact match as fallback
  const lowered = trimmed.toLowerCase();
  for (const [k, v] of Object.entries(VALUE_TOKEN_MAP)) {
    if (k.toLowerCase() === lowered) return v;
  }
  // Measurement normalisation (no translation needed; just format)
  const measured = normaliseMeasurement(trimmed);
  if (measured !== trimmed) return measured;
  return trimmed;
}

/** Translate a spec LABEL (Indonesian → English). Unknown labels pass
 *  through unchanged. */
export function toCustomerSpecLabel(label: string): string {
  const trimmed = (label ?? '').trim();
  if (!trimmed) return trimmed;
  if (LABEL_MAP[trimmed]) return LABEL_MAP[trimmed];
  // Case-insensitive fallback
  const lowered = trimmed.toLowerCase();
  for (const [k, v] of Object.entries(LABEL_MAP)) {
    if (k.toLowerCase() === lowered) return v;
  }
  return trimmed;
}

/** Translate a spec VALUE. Splits on comma to handle compound lists like
 *  "Atletis, Basic, Street Style" → "Athletic, Basic, Street style", then
 *  runs each token through the token map / measurement normaliser. Passes
 *  the final result through `toCustomerSpecValue` so missing-value and
 *  seller-attribution rules continue to apply. */
export function toCustomerSpecValueTranslated(
  value: string | null | undefined,
): string {
  if (value == null) return toCustomerSpecValue(value);
  const parts = String(value)
    .split(',')
    .map((p) => translateValueToken(p))
    .filter((p) => p.length > 0);
  const rebuilt = parts.join(', ');
  return toCustomerSpecValue(rebuilt);
}

/** Single-row helper: translate a {label,value} spec row end-to-end for
 *  customer-facing surfaces. Returned object is a fresh row — the input
 *  is not mutated. */
export function toCustomerSpec(row: {
  label: string;
  value: string | null | undefined;
}): { label: string; value: string } {
  return {
    label: toCustomerSpecLabel(row.label),
    value: toCustomerSpecValueTranslated(row.value),
  };
}
