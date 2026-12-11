# IndonesiaMade — Pre-Phase-0 Research Register

**Status:** scoped zero-cost candidate-discovery workspace.
**Founder authorisation:** 2026-12-11 evening (post decision-package).
**Governance:** does NOT override §44.D UX prohibitions, §44.E route prohibition, F19 sealed No on buyer subscription, F49–F55 ⏳, or any Phase 0 gate. See `C:\Users\Victus\indoniseamade.md` §44 and the `project_indoniseamade_directory_commercial_direction_2026_12_11.md` memory for the full governance state.

## Scope — what this is

A local, structured **candidate register** of Indonesian companies identified from permitted public sources using the Claude Max plan's built-in tools (WebSearch, WebFetch) only. Records are **candidates for later full research**, not published supplier profiles.

## Scope — what this is NOT

- Not a production database. No Supabase, no PostgreSQL, no ingestion anywhere.
- Not a published directory. Records never appear on the IndonesiaMade website.
- Not approval of F49–F55, F19 supersession, or any Phase 0 gate.
- Not a basis for claiming coverage, endorsing suppliers, or displaying contact details.
- Not authorisation to contact suppliers, buy data, use paid APIs, or incur any cost.

## Permitted sources (pending legal counsel's Phase 0 review)

- Official company websites (factual attributes with attribution).
- Indonesian government open-data portals (OSS, Kemenperin publications, BPS, Kemendag).
- Trade associations whose public directories are intended for industry reference (ASMINDO, HIMKI, API, GAPMMI, HIPMI, KADIN, etc. — each verified individually).
- Public industry publications (trade press, chamber reports).
- Search engines for discovery.

## Hard restrictions

- No bypass of 403 / 429 / CAPTCHA / login walls. 403 or 429 = "no", move on, log.
- No automated scraping that breaches source ToS.
- No rehosting of images. URLs only.
- No copying of copyrighted descriptions. Record own factual summary with source URL.
- No named-individual personal data beyond what business identity requires. No individual emails/phones. General business contacts (sales@, info@) acceptable to record internally; NOT published anywhere.
- No paid data, no paid APIs, no subscriptions, no outbound contact, no commissioned anything.
- Honour robots.txt and rate limits.
- Use default Claude Code user-agent. No spoofing.

## Evidence tiers (per Founder decision-package §9)

| Tier | Meaning |
|---|---|
| VERIFIED | Supported by reliable primary evidence (company's own website OR government registry OR authoritative association directory). |
| INDICATION | Credible but incomplete — e.g. aggregator mention + one secondary source. |
| ESTIMATE | Explicitly identified estimate (e.g. "likely export-capable based on product scale"). |
| UNVERIFIED | Single weak source, or no secondary confirmation. |
| UNKNOWN | Not established. |

Default evidence tier for fresh candidates with one source: **UNVERIFIED**. Promoted only when a second independent source confirms.

## Classification rules

Marketplace seller ≠ manufacturer. Aggregator mention ≠ manufacturer. A record is classified `manufacturer` only when a primary source (own website, association directory, government filing) shows evidence of manufacturing activity. Otherwise: `trader`, `distributor`, or `unknown`.

## Files

| File | Purpose |
|---|---|
| `README.md` | this file |
| `schema.md` | field definitions |
| `register.jsonl` | append-only candidate records (one JSON object per line) |
| `coverage.json` | province × industry × evidence-tier counts |
| `sources-log.jsonl` | append-only log of every URL fetched + outcome |
| `progress.md` | human-readable progress + next-targets |
| `sessions/YYYY-MM-DD-batch-NN.md` | per-batch work log |
