# Candidate Record Schema (register.jsonl)

Each line in `register.jsonl` is one JSON object with the following shape. Omit fields that are not evidenced — do not fill with blanks or guesses. All text should be factual summary, not copied content.

```json
{
  "id": "cand_<batch>_<seq>",
  "name": "string — trading or registered name as evidenced",
  "name_alternates": ["string"],
  "classification": "manufacturer | factory | workshop | home_industry | artisan | trader | distributor | unknown",
  "classification_evidence": "string — why this classification, citing source",
  "industry": "furniture | rattan_bamboo | textiles_garments | crafts_decor | metal_engineering | food_beverage | home_industry | other",
  "sub_industry": "string — free text e.g. 'teak outdoor furniture', 'batik tulis'",
  "products": ["string — short factual tags"],
  "province": "string — Indonesian province name",
  "city": "string — if evidenced",
  "district": "string — if evidenced",
  "website": "string — primary business website URL if found",
  "website_status": "live | redirects | unreachable | not_found | unknown",
  "association_membership": [
    { "association": "string", "membership_url": "string" }
  ],
  "sources": [
    {
      "url": "string",
      "source_type": "own_website | government_registry | trade_association | industry_publication | search_engine | other",
      "date_accessed": "YYYY-MM-DD",
      "claim_supported": "string — what this source evidences"
    }
  ],
  "evidence_tier": "VERIFIED | INDICATION | ESTIMATE | UNVERIFIED | UNKNOWN",
  "duplicate_of": "cand_... | null",
  "notes": "string — missing fields, contradictions, researcher flags",
  "research_date": "YYYY-MM-DD",
  "last_checked_date": "YYYY-MM-DD"
}
```

## Deliberately excluded from the register

- Named individuals' personal data (owner names, personal phones, personal emails).
- Images or image URLs (image provenance is a §6.G decision; not now).
- Customer reviews, ratings, or review counts (reputation agent is downstream; licensing not cleared).
- Copied product descriptions.
- Pricing or MOQ (not a public-source attribute for most candidates).
- Any field that would require commercial redistribution rights we don't have.
