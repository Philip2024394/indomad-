# IM Native Intelligence · Milestone 1 Status Report

**Author:** Independent Auditor (A10) voice.
**Date:** 2026-12-15.
**Scope:** Milestone 1 — "repository structure, component extraction
register, agent responsibilities, runtime feasibility, first working
intelligence proof."
**Owner's acceptance line (verbatim):** "Only claim completion when the
entire chain has actually executed."

Status taxonomy used throughout: **BUILT / WIRED / VERIFIED / FAILED /
REMAINING / BLOCKED**.

---

## 1. Headline

The IM Native Intelligence **repository structure, engine code, retriever,
and gateway are BUILT and WIRED**. They are **NOT VERIFIED end-to-end**
because the only runtime dependency that lets the chain execute
(`@huggingface/transformers` + a TS runtime) is not installed. The proof
runner was executed and it correctly reported a BLOCKED stage rather
than fabricating output. That is the honest, authorised state at
milestone 1.

---

## 2. Deliverable-by-deliverable

### 2.1 Repository structure — **BUILT**
- `apps/web/src/lib/im-native/` created with `MANIFEST.md`,
  `EXTRACTION-REGISTER.md`, `RUNTIME-FEASIBILITY.md`,
  `AGENT-REGISTER.md`, `BRAIN-REGISTER.md`, `STATUS-REPORT.md`
  (this file), and `intelligence/` + `evaluation/` subtrees.
- All core engine code lives under
  `apps/web/src/lib/im-native/intelligence/`.
- No NEX code was imported directly — files are ports with explicit
  rename + provenance comments at the top of each file.

### 2.2 Component extraction register — **BUILT**
- `EXTRACTION-REGISTER.md` carries the 29-file classification table
  (7 PORTABLE / 12 ADAPTABLE / 7 REBUILD / 3 EXCLUDE) with concrete
  port notes.
- Dependency gate (`@huggingface/transformers`, `server-only`, `tsx`)
  is listed. No silent installs were performed.

### 2.3 Native Intelligence Core — **BUILT · WIRED · NOT VERIFIED**
Files ported with full rename (`nex*` → `im*`, `NEX_*` → `IM_*`):
- `intelligence/validator.ts`
- `intelligence/telemetry.ts`
- `intelligence/generation-engine.ts`
- `intelligence/models/types.ts`
- `intelligence/models/qwen25-05b-instruct.ts`
- `intelligence/model-registry.ts`
- `intelligence/evidence-context.ts`
- `intelligence/gateway-telemetry.ts`

Newly authored (REBUILD class):
- `intelligence/product-evidence-retriever.ts` — IM-specific retriever
  against `getPublicProductById` via the public visibility gate. No
  fabricated figures; honest-caveat strings emitted when
  basis is `indicative_reference`, `prototype_mock`, or
  `awaiting_supplier_confirmation`.
- `intelligence/im-intelligence-gateway.ts` — composes the five-stage
  chain and returns a `GatewayOutcome` with stage-by-stage status.

**VERIFIED gate for this section is explicitly NOT met**: no end-to-end
run has produced a validated model reply. See §3.

### 2.4 Runtime feasibility — **BUILT**
- `RUNTIME-FEASIBILITY.md` catalogues five runtime options with cost
  shape, latency estimates, and scaling notes. Every number carries
  one of three honesty tags: `[measured]`, `[reference]`,
  `[estimate]`. No `[measured]` numbers are present yet — the
  document is explicit about that.

### 2.5 Agent + Brain registers — **BUILT**
- `AGENT-REGISTER.md` — 10 agents with remit, accept rules, and
  blocking rights. The Independent Auditor (A10) holds reject
  authority; no single other agent can override.
- `BRAIN-REGISTER.md` — 8 brains with inputs, evidence, outputs,
  tools, restrictions, and acceptance tests. The Product brain is
  the only one with a retriever today; the other seven are REMAINING.
- The deterministic-shipping boundary is encoded as a hard rule in
  the Brain register and enforced in the Product retriever
  (physical item emits an explicit "shipping service, not this
  reply" instruction).

### 2.6 Evaluation harness — **BUILT · NOT RUN**
- `evaluation/README.md` defines the case taxonomy.
- `evaluation/cases/product.jsonl` contains four sealed first-pass
  cases including the shipping-boundary test.
- `evaluation/runner.mjs` runs each case against the real gateway
  and scores pass/fail by expect block. No mock-model substitution.

### 2.7 First proof pipeline — **BLOCKED (reported honestly)**
`apps/web/scripts/im-intelligence-first-proof.mjs` was executed on
2026-12-15. Observed stage status:

| Stage | Status | Detail |
|---|---|---|
| import TypeScript gateway | **BLOCKED** | No `tsx`/`ts-node` installed; `node` cannot resolve the `.ts` module. |
| accept | n/a | not reached |
| retrieve | n/a | not reached |
| select_model | n/a | not reached |
| generate | n/a | not reached |
| validate | n/a | not reached |
| audit | n/a | not reached |

Exit code: 2 (per runner's honest-blocked convention).

If the TS runtime were installed, the next blocker that would surface
is `@huggingface/transformers` also missing — `generate` would return
`model_load_failed · Cannot find module '@huggingface/transformers'`.
The gateway is wired to classify that as `blocked` (not `failed`) and
to emit a gap reply, not a fabricated one. That codepath is reviewed
and present in `im-intelligence-gateway.ts` but has not itself been
executed with a live import.

---

## 3. Chain-of-proof scoreboard

Owner's required chain:
`REAL QUESTION → REAL IM EVIDENCE → NATIVE MODEL INFERENCE → CLAIM
VALIDATION → VERIFIED OR HONEST-GAP → PERSISTED AUDIT`.

| Link | Code present? | Code executed? | Verified? |
|---|---|---|---|
| REAL QUESTION | yes | yes | ✓ |
| REAL IM EVIDENCE | yes (retriever against public gate) | **no** (blocked at import) | ✗ |
| NATIVE MODEL INFERENCE | yes (adapter wired) | **no** (dep missing) | ✗ |
| CLAIM VALIDATION | yes (validator present) | **no** | ✗ |
| VERIFIED OR HONEST-GAP | gap codepath present | **no** | ✗ |
| PERSISTED AUDIT | writer present | **no** | ✗ |

**Milestone 1 does NOT claim VERIFIED on any link below REAL QUESTION.**

---

## 4. REMAINING work (ordered)

1. Owner approval to `pnpm add -D tsx` and
   `pnpm add @huggingface/transformers@^4.3.0` (and optionally
   `server-only`) in `apps/web`.
2. Re-run `apps/web/scripts/im-intelligence-first-proof.mjs` under
   `tsx`. Observe the first live stage report.
3. Download the Qwen 2.5-0.5B ONNX weights at first `pipeline()` call
   (≈ 500 MB). Record cold load time as the first `[measured]` entry
   in RUNTIME-FEASIBILITY.
4. Run `evaluation/runner.mjs`. Observe case-by-case pass/fail with
   the real model. Seal the first baseline scoreboard.
5. Build the Supplier retriever (B2) and add its case file.
6. Decide Option A vs Option B deployment target (see
   RUNTIME-FEASIBILITY §3).

---

## 5. Audit opinion (A10)

Milestone 1 is **honestly reported as partially complete**: the
scaffold is in place, the extraction register is documented, the
engine is wired, and the proof runner correctly BLOCKED rather than
fabricating a result. No stage claims VERIFIED that is not supported
by an executed, reproducible run. No file was deleted. No prod DB
write, migration, deploy, commit or push was performed. The
deterministic-shipping boundary is enforced in code (retriever +
prompt) and in governance (Brain register).

The next VERIFIED claim is contingent on owner approval of the three
dependency installs listed in §4.1.
