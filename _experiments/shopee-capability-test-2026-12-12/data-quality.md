# data-quality.md — Evidence status per field

_Generated 2026-12-12T14:35:16.249Z. 56 records analysed._

Counts of how each field was obtained across the extracted dataset. Definitions in Founder Directive §6.

| Field | VERIFIED | SOURCE-DISPLAYED | SUPPLIER_CONFIRMATION | UNAVAILABLE | ESTIMATE |
|---|---:|---:|---:|---:|---:|
| `product_title` | 56 | 0 | 0 | 0 | 0 |
| `product_sku` | 56 | 0 | 0 | 0 | 0 |
| `product_url` | 56 | 0 | 0 | 0 | 0 |
| `supplier_display_name` | 56 | 0 | 0 | 0 | 0 |
| `listed_price` | 0 | 3 | 19 | 34 | 0 |
| `availability_label` | 0 | 22 | 0 | 34 | 0 |
| `breadcrumb_path` | 56 | 0 | 0 | 0 | 0 |
| `description_excerpt` | 56 | 0 | 0 | 0 | 0 |
| `image_source_urls` | 56 | 0 | 0 | 0 | 0 |
| `minimum_order_quantity` | 0 | 37 | 0 | 19 | 0 |
| `last_updated_source` | 0 | 56 | 0 | 0 | 0 |
| `variations` | 0 | 0 | 0 | 56 | 0 |
| `specifications` | 0 | 0 | 0 | 56 | 0 |
| `dimensions_weight` | 0 | 0 | 0 | 56 | 0 |
| `packaging_info` | 0 | 0 | 0 | 56 | 0 |
| `seller_location` | 0 | 0 | 0 | 56 | 0 |
| `indonesian_manufacture_claim` | 0 | 0 | 56 | 0 | 0 |
| `offering_type` | 0 | 0 | 56 | 0 | 0 |

## Key uncertainties

### Pricing
- **19** of 56 records emit the Indonetwork placeholder value `Rp 123` in `offers.price`. This is the site's convention for "price on request" — the number MUST NOT be treated as a real quotation. These are tagged `SUPPLIER_CONFIRMATION` in the evidence block.
- **3** records carry a numeric price different from the placeholder.
- Marketplace price ≠ factory quotation. Even a real listed price is a marketplace offer and still requires supplier confirmation for commercial-scale orders.

### Indonesian manufacture claim
- **0** records currently carry a verified claim. The source does not expose a structured "country of manufacture" or "manufacturer vs reseller" field. Products whose titles contain foreign-brand names (e.g. Grundfos, PILZ, VALQUA, Nitto) are likely resold imports, not Indonesian manufacture.
- A product-level `origin_verification` workflow is required before any claim of Indonesian manufacture reaches a buyer.

### Offering type (manufacturer / wholesaler / retailer)
- **0** records classified. Indonetwork sellers self-label as "Agen / Supplier / Distributor / Pabrik" in their titles but there is no structured field for this on the product page. Manual review of the supplier profile (separate page, not fetched here) would be needed per listing.

### Images
- Image URLs recorded as metadata only. Copyright is presumed to belong to the seller or brand owner. **Images are NOT rehosted or republished** by this experiment, and no image file has been downloaded into the sandbox. Any production use would require explicit written licence from each supplier.

### Variations, specifications, dimensions, packaging
- Indonetwork product pages render spec/variation data as free-form seller-authored HTML inside the main body — not in structured schema. Retrieving them reliably needs per-listing heuristic parsing or a second pass with a per-listing extraction schema. Not attempted in this capability test.

### Seller location
- Not extracted. Indonetwork displays city/region on the supplier profile page (a separate URL per listing). Not fetched in this run — a one-pass joiner (product → supplier-profile → location) would resolve this on a future run.

