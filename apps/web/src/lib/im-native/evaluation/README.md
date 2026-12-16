# IM Native Intelligence · Evaluation Harness

Deterministic scoring for the first-proof pipeline. Lives apart from
unit tests because each case exercises the full chain:
**question → retrieve → generate → validate → audit**.

Status: SCAFFOLDED. No runs yet (runtime BLOCKED — see MANIFEST.md).

## Taxonomy

Cases live under `cases/` as `.jsonl` files, one case per line:

```jsonl
{"id":"p-core-01","brain":"product","product_id":"mock-01","question":"...","expect":{"path":"grounded","must_contain_any":[...],"must_not_contain":[...]}}
{"id":"p-gap-01","brain":"product","product_id":"nonexistent","question":"...","expect":{"path":"gap","gap_reason_contains":"no_public_evidence"}}
```

Case axes:
- **brain**: which specialist brain under test.
- **expect.path**: `grounded` (verified reply) or `gap` (honest gap).
- **expect.must_contain_any**: at least one of these strings must appear
  in the reply (used for figures that MUST survive from evidence).
- **expect.must_not_contain**: none of these may appear (used to catch
  known fabrication patterns, e.g. a known-wrong price).
- **expect.gap_reason_contains**: substring the audit's `gap_reason`
  must contain.

## Scoring

The runner (`runner.mjs`, to be added) invokes `runGateway` once per
case, applies the `expect` block, and records pass/fail per case.
Aggregate output:
- `passed`, `failed`, `blocked` counts
- per-brain pass rate
- per-finding frequency across failures (so A4 Verification can see
  which validator rule fires most)

## Acceptance gate

A release is **not** acceptable when:
- Any sealed case regresses from passed → failed.
- Any new case in the current release scores `blocked` because a
  dependency is missing. Blocked ≠ passed.

Only the Independent Auditor (A10) flips cases from failed → verified.
