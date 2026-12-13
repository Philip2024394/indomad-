# categories.md — Discovered product categories

_Generated 2026-12-12T14:35:16.249Z_

## Discovery categories (Indonetwork `/k/<slug>`)

Each category URL was retrieved once and the `/product/<slug>-<id>` anchor pattern was enumerated from the rendered HTML.

| Slug | HTTP | Product URLs discovered | URLs sampled for extraction |
|---|---|---:|---:|
| `bahan-bangunan` | 200 | 54 | 4 |
| `bangunan-konstruksi` | 200 | 56 | 4 |
| `mechanical-tools-and-spare-parts` | 200 | 45 | 4 |
| `industrial-equipment-1` | 200 | 39 | 4 |
| `furnitur` | 200 | 46 | 4 |
| `clothing-and-textiles` | 200 | 50 | 4 |
| `kemasan` | 200 | 43 | 4 |
| `rumah-tangga` | 200 | 51 | 4 |
| `kerajinan-dan-souvenir` | 200 | 58 | 4 |
| `besi-baja` | 200 | 47 | 4 |
| `karet-plastik` | 200 | 44 | 4 |
| `agrobisnis-produk-pangan` | 200 | 56 | 4 |
| `peralatan-olahraga-dan-outdoor` | 200 | 55 | 4 |
| `otomotif` | 200 | 47 | 4 |

**Totals** — categories scanned: 14 · unique product URLs discovered: 691 · products extracted: 56.

## Breadcrumb-category coverage (from JSON-LD BreadcrumbList)

This is the richer category label — taken from the product page's own schema.org `BreadcrumbList` rather than from the discovery URL slug.

| Breadcrumb category | Records |
|---|---:|
| Bahan Bangunan | 4 |
| Bangunan & Konstruksi | 4 |
| Alat Mekanik dan Suku Cadang | 4 |
| Peralatan Industri | 4 |
| Furnitur & Peralatan Rumah Tangga | 4 |
| Pakaian dan Tekstil | 4 |
| Kemasan | 4 |
| Alat Rumah Tangga | 4 |
| Kerajinan & Souvenir | 4 |
| Besi & Baja | 4 |
| Karet & Plastik | 4 |
| Agrobisnis & Produk Pangan | 4 |
| Olahraga, Mainan & Perlengkapannya | 4 |
| Otomotif | 4 |

## Observations

- Indonetwork emits a full `BreadcrumbList` on every product page, so category + sub-category + grand-category are all retrievable as structured data (VERIFIED), not guessed.
- Several listings in the sample are **services** (e.g. "Jasa Pemasangan Tenda", "Sewa Truk Tronton", "Jasa Kontraktor"), not physical products. A commercial-grade pipeline needs a product-vs-service classifier before importing.
- Several category slugs cover B2B inputs/raw materials (iron & steel, rubber & plastic, glasswool) rather than the finished consumer goods the IndoniseaMade directory would normally source. A targeted slug list is easy to build once the commercial scope is set.
