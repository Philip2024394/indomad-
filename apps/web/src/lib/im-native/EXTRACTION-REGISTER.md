# NEX → IM — Component Extraction Register

**As-of:** 2026-12-15
**Source of truth:** `C:/Users/Victus/nexapp/src/lib/nex-native/intelligence/`
**Method:** File-by-file inspection via Explore agent + spot-verification of
PORTABLE files by direct read.

Classification labels (owner-sealed §2):

- **PORTABLE** — copy as-is, zero NEX business coupling (rename brand strings)
- **ADAPTABLE** — core algorithm reusable; imports or schema need swapping
- **REBUILD** — concept reusable; IM implementation is substantially different
- **EXCLUDE** — legacy / benchmark / NEX-specific / tests — do not port

## Summary

| Metric | Value |
|---|---|
| Total files inspected | 29 |
| Total source LOC | ~5,933 |
| PORTABLE | 7 files · ~1,350 LOC |
| ADAPTABLE | 12 files · ~3,100 LOC |
| REBUILD | 7 files · ~1,250 LOC |
| EXCLUDE | 3 files · ~233 LOC |

## File-by-file

| File | LOC | Classification | Port notes |
|---|---|---|---|
| `validator.ts` | 248 | **PORTABLE** | Copy as-is. Replace `RULE_FRAGMENTS` NEX strings with IM-authored rule-leak detectors. Currency check already includes IDR / Rp for the Indonesian market. |
| `generation-engine.ts` | 199 | **PORTABLE** | Pure algorithm, model-agnostic. Copy as-is. |
| `evidence-context.ts` | 75 | **PORTABLE** | Pure formatter. Rename `NEX_KNOWLEDGE` → `IM_EVIDENCE` in the prompt block. |
| `knowledge-boundary.ts` | 246 | **PORTABLE** | Tri-state out-of-scope detector. Pattern-match only. |
| `telemetry.ts` | 115 | **PORTABLE** | In-process ring buffer. Rename env var `NEX_ENGINE_TELEMETRY_CAPACITY` → `IM_ENGINE_TELEMETRY_CAPACITY`. |
| `models/types.ts` | 80 | **PORTABLE** | Model contract interface. Rename `NexGenerationModel` → `ImGenerationModel` etc. |
| `worker-circuit.ts` | 125 | **PORTABLE** | Pure state machine. Zero coupling. |
| `model-registry.ts` | 73 | **PORTABLE** | Rename types, keep structure. One Qwen 0.5B entry today. |
| `models/qwen25-05b-instruct.ts` | 147 | **PORTABLE** | Dynamic-imports `@huggingface/transformers` — will not break TS compile if dep missing; fails at runtime load(). Rename types only. |
| `gateway-telemetry.ts` | 67 | **ADAPTABLE** | JSONL audit sink. Swap directory `data/nex-intelligence-audit/` → `data/im-intelligence-audit/`. Swap `GatewayAuditRow.business_id` → `seller_id` / `listing_id`. |
| `in-process-provider.ts` | 98 | **ADAPTABLE** | Thin adapter. Rebuild to IM brain-provider interface when brains are defined. |
| `nex-engine-provider.ts` | 243 | **ADAPTABLE** | Rebuild to IM provider interface. |
| `worker-manager.ts` | 115 | **ADAPTABLE** | Autoscaler. Swap job service dependency. |
| `nex-engine-worker.ts` | 247 | **ADAPTABLE** | Worker loop. Depends on IM job schema. |
| `claim-detector.ts` | 410 | **ADAPTABLE** | Truth Gate. Rebuild `CanonicalFactSet` against IM product/seller rows. Bilingual (EN+ID) detectors keep. |
| `deterministic-answerer.ts` | 492 | **ADAPTABLE** | Intent router. Rewrite intent set for marketplace ("find supplier", "what is this product's HS code", not "what are your opening hours"). Keep handler shape. |
| `canonical-facts.ts` | 424 | **REBUILD** | Row-transform layer. IM row schemas differ. Keep helper utilities (tokenize, formatMoney, matchDayKey, normalizeStock). |
| `nex-intelligence-gateway.ts` | 410 | **REBUILD** | Orchestrator is IM-specific. Write `im-intelligence-gateway.ts` from scratch, keeping the pipeline shape: AUTH → REFLEX → EVIDENCE → GENERATION → VALIDATION → PERSIST + AUDIT. |
| `business-evidence-retriever.ts` | 408 | **REBUILD** | Rewrite against IM tables (`listing`, `product_listing`, `factory_listing`). Drop menu logic (not applicable). |
| `account-context-retriever.ts` | 150 | **REBUILD** | IM has buyer/seller tiers, not NEX Gratis/Bisnis/Pro. |
| `product-knowledge.ts` | 444 | **REBUILD** | New IM_MARKETPLACE_KNOWLEDGE catalogue (listings, enquiries, factory classification, HS codes). |
| `product-knowledge-retriever.ts` | 113 | **REBUILD** | Same scoring logic, new catalogue. |
| `nex-assistant.ts` | 102 | **REBUILD** | IM has `ImAssistant` identity. |
| `enqueue-nex-reply.ts` | 103 | **ADAPTABLE** | Queue pattern reusable; schema swap. |
| `models/qwen25-15b-instruct.ts` | 125 | **EXCLUDE** | Priority 90 fallback. Register later when IM has a reason to swap. |
| `boot-nex-builder.ts` | 147 | **EXCLUDE** | NEX site-generation boot. Not applicable to IM. |
| `_benchmark-legacy-adapter.ts` | 164 | **EXCLUDE** | NEX A/B benchmark adapter. |
| `__tests__/gateway-integration.test.ts` | 174 | **EXCLUDE** | NEX fixtures. IM writes its own tests. |
| `__tests__/product-knowledge.test.ts` | 218 | **EXCLUDE** | NEX catalogue tests. |

## Top coupling points (what the rebuilds have to replace)

1. **Supabase admin client** (`nexSupabaseAdmin`) — nexapp Supabase project.
   IM must use its own.
2. **Service modules** (`accountService`, `businessService`, `productService`,
   `conversationService`) — NEX-specific. IM defines its own equivalents.
3. **Domain enums** (`NexAccountTier`, `NexSubscriptionPlan`) — rebuild for
   IM buyer/seller model.
4. **Product knowledge catalogue** — hard-coded NEX features/plans.
5. **Identity + rules** (`NEX_IDENTITY`, `NEX_RULES`) — rebuild as
   `IM_ASSISTANT_IDENTITY`, `IM_ASSISTANT_RULES`.

## Zod version check

No Zod coupling detected in the intelligence engine files. IM's zod 3.24.1
(vs nexapp's 4.4.3) is not a blocker.

## Dependency check (IM)

| Dependency | Status |
|---|---|
| `server-only` | **NOT INSTALLED** — needed for the 7 PORTABLE files. Scaffold uses comments in place of the import; install pending owner approval. |
| `@huggingface/transformers` v4.3.0 | **NOT INSTALLED** — needed for the Qwen model adapter. Dynamic-imported so TS compiles today; runtime load() will fail until installed. |
| `onnxruntime-web` v1.27.0 | **NOT INSTALLED** — transitive dep of `@huggingface/transformers`. |
| `vitest` 2.1.8 | **INSTALLED** — tests run today. |
| `next` 15.1.3 | **INSTALLED**. |
| `@supabase/supabase-js` 2.120.0 | **INSTALLED** (vs nexapp 2.45.4 — major-version compatible). |

## Decision ledger

- **Do not port Qwen 1.5B adapter** yet — Qwen 0.5B is the proven backend.
- **Do not port product-knowledge.ts verbatim** — the catalogue content is
  NEX-specific. Re-author as `im-marketplace-knowledge.ts`.
- **Do not port NEX tests** — fixtures are NEX-data-shaped.
- **Rename all `nex*` / `Nex*` / `NEX_*` identifiers to `im*` / `Im*` /
  `IM_*` as files are copied** — prevents cross-brand bleed in the hydration
  payload (see owner "golden listing rule" §10).
