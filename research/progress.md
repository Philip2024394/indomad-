# Research Progress

## Cursor
- Current batch: 03 (completed)
- Next proposed batch: 04
- Next pending candidate: `cand_02_0021 PT MEZZANI MAHKOTA MATARAM` (DI Yogyakarta, furniture)
- Full queue: `queue.json` (348 pending, PT-prefixed and food_beverage prioritised)

## Batches

| Batch | Date | Focus | New records | VERIFIED added | Amendments applied | File |
|---|---|---|---|---|---|---|
| 01 | 2026-12-11 | HIMKI Semarang + Jepara + Cirebon rattan own-sites | 523 | 2 | 0 | sessions/2026-12-11-batch-01.md |
| 02 | 2026-12-11 | HIMKI DIY + ASMINDO + API probe + classification sweep | 25 | 1 (via amendment) | 2 | sessions/2026-12-11-batch-02.md |
| 03 | 2026-12-11 | Jepara exporter enrichment × 4 + GAPMMI F&B + East Java + North Sumatra + persistent queue | 29 | 2 new + 4 via amendment | 4 | sessions/2026-12-11-batch-03.md |

## Running totals (coverage.json applied amendments)
- 577 records in register
- 9 VERIFIED (3 batch 01+02 + 4 batch 03 amendments + 2 batch 03 new)
- 568 INDICATION
- 0 UNVERIFIED
- 6 provinces + unknown
  - Central Java 515 · DI Yogyakarta 25 · unknown 32 · West Java 2 · DKI Jakarta 1 · East Java 1 · North Sumatra 1
- 4 industries
  - furniture 536 · food_beverage 27 · crafts_decor 12 · rattan_bamboo 2

## Directory drafts
- `directory-drafts.jsonl` — 9 `DRAFT_PENDING_REVIEW` entries, one per VERIFIED candidate
- `do_not_publish_until` gates attached to every draft (§6.F, §6.G, §44 v1.5, F49-F55, Fnew56-Fnew63, image licensing, defamation/PDP counsel sign-off)
- Not published anywhere. Not written to any production DB.

## Persistent queue
- `queue.json` — new this batch
- `cursor.last_completed_batch = batch-03` · `cursor.next_proposed_batch = batch-04`
- 348 pending · 9 completed_this_session · 7 blocked
- Explicit: queue is a work list, not an executing process. No scheduler installed.

## Open discovery threads (batch 04 targets)

### Immediate
- Resume queue at `cand_02_0021`; target 10-20 own-site enrichments
- East Java: fetch PT Omega Mas · PT. Tunas Furniture Indonesia · PT Romi Violeta · PT. Kali Jaya Putra · PT. Tjakrindo Mas · PT Katwara
- North Sumatra: fetch PT Nitori Furniture Indonesia (ptmi.co.id)
- Bali: begin Celuk silver / Mas wood carving / Ubud artisan discovery
- SILK/SVLK registry cross-check for Gabe · Indoexim · Chakra Naga

### Medium-term
- OSS/NIB government-registry lookup mechanism (access mode unclear)
- API textile — try Bahasa-Indonesia directory variant + per-brand searches
- Shopee / marketplace seller discovery — blocked pending Shopee access assessment
- GAPMMI members with own-sites — per-company research to upgrade INDICATION → VERIFIED

## Explicitly deferred (require legal or budget approval)
- Image collection (even link-only)
- Contact information publication
- Marketplace seller discovery (Shopee URLs)
- Paid APIs, paid registry subscriptions, paid data sources
- Any production DB write
- Any commit or push of this research/ directory
- Any customer-facing directory publication (gated on §44 v1.5, F49-F55, Fnew56-Fnew63, legal counsel)
- Any background execution infrastructure (scheduled task, service, GitHub Actions, VM, `/schedule`) — see `BACKGROUND_EXECUTION.md`

## File inventory
- `register.jsonl` — 577 records, append-only
- `evidence-updates.jsonl` — 6 amendments, append-only, latest-wins at coverage time
- `sources-log.jsonl` — 39 entries
- `queue.json` — persistent research queue (new)
- `directory-drafts.jsonl` — 9 draft listings (new)
- `coverage.json` — recomputed each batch
- `BACKGROUND_EXECUTION.md` — honest capability statement (new)
- `sessions/` — per-batch narrative work logs (3 files)
- `schema.md`, `README.md` — reference
- `_build_register_batch01.py`, `_build_batch02.py`, `_build_batch03.py` — scaffolding scripts retained as audit trail

## Quality rules re-stated
- Trade-association listing is INDICATION, not VERIFIED.
- Classification promotion requires own-site evidence OR a registry filing. Search-engine snippets alone do NOT constitute primary-source evidence.
- Certifications stated on an own-site are recorded as `certifications_self_stated` until cross-checked against the certifier's public registry.
- Amendments live in `evidence-updates.jsonl`; `register.jsonl` is never rewritten in place.
- Unsupported fields are left blank. Do not fabricate.
- Separate legal entities with similar names are not conflated (PT. Cambium Furni Industry ≠ CV. CAMBIUM FURNITURE; Jepara PT Gabe International ≠ Medan "PT Gabe International" at gabeart.com).
