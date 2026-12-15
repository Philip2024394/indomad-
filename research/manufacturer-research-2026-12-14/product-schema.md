# Product-Level Research Record Schema

Each line in a `batch*-*.jsonl` file is one JSON object with the shape
below. Omit fields that are not evidenced; do not fill with blanks or
guesses. Descriptions written here are the researcher's own factual
summary drawn from manufacturer-site content, not copied text.

```json
{
  "id": "prod_<batch>_<seq>",
  "manufacturer_candidate_id": "cand_01_0193",
  "manufacturer_name": "PT. INDOEXIM INTERNATIONAL",
  "manufacturer_evidence_tier": "VERIFIED | INDICATION | UNVERIFIED",
  "manufacturer_website": "https://www.indoexim.com/",

  "product_name": "TGF-001 Folding Chair",
  "product_sku_as_published": "TGF-001",
  "product_category": "furniture | leather_goods | textiles | cosmetics | tools | ...",
  "product_sub_category": "folding chair",

  "description_factual": "Researcher-authored summary of what the manufacturer's page evidences. No copied copy. One paragraph.",

  "materials_stated": ["teak"],
  "materials_evidence_tier": "VERIFIED | INDICATION | UNVERIFIED",

  "dimensions_cm": { "width": 47, "depth": 62, "height": 89, "seat_height": 45 },
  "dimensions_evidence_tier": "VERIFIED | INDICATION | UNVERIFIED",

  "variants_stated": ["Default Title"],

  "country_of_manufacture": "Indonesia",
  "country_of_manufacture_evidence_tier": "VERIFIED | INDICATION | UNVERIFIED",
  "country_of_manufacture_evidence_source": "https://www.indoexim.com/pages/about-us",

  "factory_location_city": "Jepara",
  "factory_location_province": "Central Java",
  "factory_location_address": "Jl. Raya Jepara Bangsri KM. 6, Jepara, Jawa Tengah 59452, Indonesia",

  "price_shown": null,
  "price_currency": null,
  "price_note": "Site displays Rp 0,00 placeholder meaning price not publicly listed (B2B quotation model).",

  "image_source_urls": [
    "//www.indoexim.com/cdn/shop/files/TGF-001FOLDINGCHAIR.jpg?v=1738990431"
  ],
  "image_permission_status": "UNVERIFIED",
  "image_permission_note": "Source URL recorded for research only. No rehost permission obtained. Cycle 4 §3 contact-for-permission step not yet attempted from this tool.",

  "product_url": "https://www.indoexim.com/products/tgf-001-folding-chair",
  "sources": [
    { "url": "https://www.indoexim.com/products/tgf-001-folding-chair", "retrieved": "YYYY-MM-DD", "evidences": "product name, SKU, dimensions, image URL" },
    { "url": "https://www.indoexim.com/pages/about-us", "retrieved": "YYYY-MM-DD", "evidences": "country of manufacture, factory address, certifications" }
  ],

  "publishable_status": "NOT_PUBLISHABLE",
  "publishable_blockers": [
    "image permission not obtained",
    "price not publicly stated (B2B quotation model)",
    "§44 v1.5 directory-publication gate still open",
    "F49–F55 / Fnew56–Fnew63 not resolved"
  ],

  "research_date": "YYYY-MM-DD",
  "notes": "Free-form researcher notes."
}
```

## Field rules

- `manufacturer_evidence_tier` carries over from the company-level
  register. Only `VERIFIED` manufacturers feed product records in this
  cycle. `INDICATION` or lower parents produce no product records.
- `description_factual` is written by the researcher. Do not quote
  copyrighted marketing copy. State dimensions, materials, SKU,
  category — the facts the page evidences.
- `image_permission_status` defaults to `UNVERIFIED`. Promote only when
  the manufacturer gives written permission, recorded with evidence
  URL + date.
- `country_of_manufacture_evidence_tier` is `VERIFIED` only when the
  manufacturer's own site states "Indonesia" or equivalent in a
  factual context. Marketplace listings do not count.
- `publishable_status` is `NOT_PUBLISHABLE` for all records in this
  cycle until gates clear. This is a hard default.
