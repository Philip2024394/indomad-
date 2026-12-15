# Cycle 4 — First-Party Indonesian Manufacturer Product Research

**Started**: 2026-12-14
**Owner directive**: Cycle 4 — Option B (first-party manufacturer research) + Option C (commissioned photography) where images unavailable.
**Target**: 25 publishable product candidates (step 1 toward 100).
**Precedes**: nothing has been uploaded, no production DB write, no customer-facing publication.

## How this cycle differs from the 2026-12-11 research/ work

The 2026-12-11 register (`../register.jsonl`, 577 candidates, 9 VERIFIED) is
**company-level**. Entries describe *businesses* that manufacture in
Indonesia — not individual products.

Cycle 4 needs **product-level** records: specific SKUs with their own
name, description, category, materials, dimensions, image references,
and image-permission status. The 9 VERIFIED companies are the starting
pool; this cycle takes each one through their own catalogue and
extracts product-level records.

## Files in this directory

| File | Purpose |
|---|---|
| `README.md` | this file |
| `product-schema.md` | product-level record shape |
| `batch01-indoexim-products.jsonl` | first product batch, PT Indoexim International |
| `sessions/` | per-batch narrative work logs |

## Governance carried forward from `../README.md`

- No rehosting of images. Record source URL only. Image permission
  status is explicit per record and defaults to `UNVERIFIED`.
- No copying of copyrighted descriptions. Record own factual summary
  from directly-evidenced fields (SKU code, dimensions stated on the
  manufacturer site, materials listed on the manufacturer site).
- Evidence tiers: VERIFIED / INDICATION / UNVERIFIED / UNKNOWN. Default
  for a fresh candidate is UNVERIFIED until two primary sources confirm.
- No outbound contact attempted from this tool. Where Cycle 4 directive
  §4 requires contacting suppliers, that is a separate owner-executed
  action.
- No production DB write. No commit or push without owner
  authorisation.

## Three-number progress rule (per Cycle 4 directive)

Every batch report must state three numbers:

1. **Researched**: product records drafted with any evidence, at any tier.
2. **Verified manufacture + image rights**: product records with
   VERIFIED Indonesian manufacture AND documented image permission.
3. **Published**: product records live on the customer-facing site.

Numbers 2 and 3 are expected to stay at 0 for multiple cycles until
image-licensing and §44 v1.5 gates clear.

## Not in scope

- Publishing to the directory.
- Writing to production Supabase.
- Contacting manufacturers.
- Commissioning photography.
- Reclassifying existing mock or research-sample records to "genuine".
