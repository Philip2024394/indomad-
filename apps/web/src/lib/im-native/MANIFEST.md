# IndoniseaMade Native Intelligence — Programme Manifest

**Authority:** Owner-sealed 2026-12-15. Implementation in the IndoniseaMade
repository is authorised, within existing project governance. Production DB
changes, migrations, deployments, commits and pushes remain subject to
separate approval.

**Mission:** Build a 100% Native Intelligence Platform for IndoniseaMade using
the proven architectural components and principles from NEX Native
Intelligence — **without blindly copying NEX application code**. NEX is the
reference implementation. IndoniseaMade must have its own application-specific
intelligence system, knowledge retrieval, data boundaries and permissions.

**Non-negotiable:** avoid mandatory third-party AI inference APIs. Operate
native open-weight models on infrastructure under our control.

---

## 1. Scope boundaries (hard limits)

- **Do not modify NEX.** The nexapp repo at `C:/Users/Victus/nexapp` is
  read-only reference.
- **Do not use NEX business data as IndoniseaMade knowledge.** No cross-schema
  leakage. Separate Supabase projects.
- **No production DB writes or migrations without separate approval.**
- **No deployment, commit, push without the required approval.**
- **No external purchasing, payments, supplier commitments** from any agent.
- **No fabricated test results or completion claims.** The Independent
  Auditor (§AGENT-REGISTER) has authority to reject unsupported claims.

## 2. Directory layout

```
apps/web/src/lib/im-native/
├── MANIFEST.md                 — this file
├── EXTRACTION-REGISTER.md      — NEX file classification (PORTABLE / ADAPTABLE / REBUILD / EXCLUDE)
├── AGENT-REGISTER.md           — 10 specialist development + operational agents
├── BRAIN-REGISTER.md           — 8 specialist reasoning brains
├── intelligence/               — the Native Intelligence Core (engine, validator, evidence)
├── retrievers/                 — IM-specific evidence retrievers (Supabase + mock catalogue)
├── brains/                     — specialist brain implementations
├── agents/                     — agent registry, lifecycle, permissions
├── runtime/                    — model hosting + inference worker options
└── evaluation/                 — independent evaluation harness
```

## 3. Component ownership map

| Area | Source | Status today |
|---|---|---|
| Native Intelligence Core (engine, validator) | Ported from NEX PORTABLE set | Scaffolded |
| Evidence retrievers | IM-specific rebuild | Product retriever scaffolded against mock catalogue |
| Gateway orchestration | IM rewrite (not NEX copy) | Scaffolded, unit of integration |
| Specialist brains (Product, Supplier, Shipping, Trade, Marketplace, Research, Support, Operations) | New IM implementation | Registered, not yet implemented |
| Autonomous agents (10 roles) | New IM governance layer | Registered, not yet implemented |
| Model runtime (Qwen 2.5-0.5B via @huggingface/transformers) | NEX model adapter ported | **BLOCKED** — dependency install pending owner approval |
| Audit sink | JSONL today, Supabase later | Scaffolded, JSONL |

## 4. Status taxonomy (used by every agent report)

- **BUILT** — code exists, compiles
- **WIRED** — code is called by its real caller, no mocks/stubs between
- **VERIFIED** — executed end-to-end with persisted evidence
- **FAILED** — execution attempted, recorded failure, root cause noted
- **REMAINING** — identified but not yet started
- **BLOCKED** — gated on an external decision or dependency

A component is **NOT COMPLETE** until it has reached VERIFIED. Agents may not
claim VERIFIED on the basis of mocked, fixture-only, or deterministic-unit
test results. End-to-end execution evidence is required.

## 5. First-deliverable gate

Per owner direction §11, the first proof must demonstrate the full chain:

> REAL QUESTION → REAL INDONISEAMADE EVIDENCE → NATIVE MODEL INFERENCE →
> CLAIM VALIDATION → VERIFIED OR HONEST-GAP RESPONSE → PERSISTED AUDIT.

Completion is claimed **only** when the chain has actually executed.

## 6. Shipping / CBM / payload boundary (owner direction)

Intelligence **interprets and explains** the output of deterministic services
for CBM, packing arrangements, shipping prices, and container capacity.
Intelligence **does not calculate** these itself. Separation preserves the
honesty doctrine.
