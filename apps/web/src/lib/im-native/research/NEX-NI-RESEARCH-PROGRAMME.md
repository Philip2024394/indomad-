# NEX NI — Non-LLM Native Intelligence · Research Programme and Prior-Art Audit

Owner: Philip
Date: 2026-12-15
Author voice: honest engineering assessment
Scope: NEX Native Intelligence as a research programme — "can we build
the first non-LLM, dual-reasoner, adversarial, evidence-grounded native
intelligence?"

Discipline: this document makes **no claim** that NEX is the first, the
best, or technically unprecedented. Those are claims that can only be
earned by prior-art survey + independent reproduction. This document
is the FIRST step toward earning them, not a substitute for them.

**Boundary observed:** This file is under the IM working tree. Nothing
in the canonical NEX repo (`C:/Users/Victus/nexapp`) was modified
while producing this report. The audit read NEX code; it did not
change it.

---

## 1. The honest starting point

Before we propose anything, we must state what currently exists so we
do not replace the original invention with something I imagined.

### 1.1 Audit finding — NEX1 / NEX2 are not code yet

A full-text search of the canonical NEX repository on 2026-12-15 for
the exact names **NEX1, NEX2, N1, N2, nex-1, nex-2, dual-brain,
dual-reasoner, adversarial reasoner, System-1, System-2, S1, S2,
proposer, verifier, critic** returned:

- **One hit for `nex-1`** at `src/app/nex-native/nex-1/_client.tsx` —
  a support-chat UI component, **not** an intelligence architecture.
- **Zero hits for every other name.**
- `CLAUDE.md` (the Master Engineering Directive) **does not define
  NEX1 / NEX2** and contains no reference to a dual-reasoner,
  adversarial, or non-LLM design.
- **"Bridge 91"** exists and is used — but it names the *single*
  controlled gateway (`nex-intelligence-gateway.ts`), **not** a dual
  architecture.

### 1.2 What NEX Native Intelligence is TODAY (verified by reading code)

The directory `C:/Users/Victus/nexapp/src/lib/nex-native/intelligence/`
contains 24 files that together implement one architecture:

```
request
  → authorisation
  → reflex fast-path (deterministic, sub-100 ms, no model)
  → evidence retrieval (authoritative business data)
  → evidence-context formatting (structured prompt block)
  → runGenerationEngine                 ← ONE LLM call (Qwen 2.5-0.5B)
      → validator (empty / loops / fabricated figures / rule leaks)
      → correction hint + retry (bounded, default 3 attempts)
  → claim-vs-evidence truth gate (deterministic pattern-match)
  → knowledge-boundary tri-state (deterministic / grounded / honest-gap)
  → audit JSONL
```

**Model:** one model only — `qwen2.5-0.5b-instruct` (Apache-2.0, ONNX
q4, ~500 MB) via `@huggingface/transformers` v4.3.0. A second entry
(`qwen2.5-1.5b-instruct`) is registered as a replacement candidate;
it is **not** a second reasoner. The registry's priority field selects
one model per role.

**Non-model components (all deterministic, all pattern-matching):**
- `validator.ts` — output filter (pass/fail checks).
- `claim-detector.ts` — Truth Gate; compares extracted claims to
  canonical facts.
- `deterministic-answerer.ts` — fact lookup for 12 structured intents.
- `knowledge-boundary.ts` — routing classifier (deterministic answer
  vs grounded generation vs honest-gap).
- `canonical-facts.ts` — canonical fact extraction.

**Conclusion — current state:** NEX Native Intelligence as it stands
is a **single-LLM architecture with deterministic safety layers**.
Removing the LLM removes the reasoning capability; the deterministic
layers do not reason on their own, they *constrain* and *filter* the
reasoning the LLM performs.

NEX1 and NEX2, as a dual-reasoner adversarial pair, **do not exist
in code today**. They are an aspiration the owner is now proposing.
This is the invention we need to clarify and protect, not something
I can recover by reading the repo — because it isn't in the repo.

**Open question for the owner (critical to resolve before any
building):** Do you have an existing written design — notes, diagrams,
prior conversations — for NEX1 and NEX2 as separate reasoners? If yes,
we should preserve that first. If no, we should author it now, before
any code.

---

## 2. The precise research question

Owner's formulation (verbatim):

> Can an independently operating, non-LLM intelligence use live
> external information, employ two cooperating but adversarial
> reasoning systems, acquire verified knowledge, learn from
> experience, and produce evidence-grounded decisions without
> relying on a language model?

This is a **well-formed research question**. It has six testable
sub-properties:

| # | Property | Test shape |
|---|---|---|
| R1 | Independently operating | Runs without external AI APIs on the critical path |
| R2 | Non-LLM | No neural language model in the reasoning path; LMs (if any) used only as oracles for evaluation, not production |
| R3 | Live external information | Retrieves and verifies new facts at request time |
| R4 | Two cooperating adversarial reasoners | NEX1 and NEX2 — distinct contracts, each can challenge the other, resolution protocol is explicit |
| R5 | Verified knowledge acquisition + learning from experience | Persistent, auditable knowledge base that grows with each verified case |
| R6 | Evidence-grounded decisions | Every output cites sources with provenance; honest-gap when evidence is insufficient |

**All six are jointly necessary.** A system that has five of them is
not the thing the question asks about.

---

## 3. Prior-art landscape (honest, cited)

To claim "first" we must survey what already exists. Below are
real systems that match **some** of R1–R6. None I can find today
match **all six as a single integrated system**, but that is a
claim I hold open — it needs a formal literature search (A10
Independent Auditor's job), not just my knowledge.

### 3.1 Classical symbolic AI (strong on R1, R2, R6)
- **Cyc** (Doug Lenat, 1984 → present; Cycorp). Hand-curated
  commonsense knowledge base + inference engine. Non-LLM. Decades
  of continuous operation. Weak on R3 (not live-web-connected by
  default) and R4 (single reasoner, not adversarial by design).
- **SOAR** (Allen Newell, John Laird; 1983 → present) and **ACT-R**
  (John Anderson, Carnegie Mellon) — cognitive architectures with
  procedural + declarative memory, learning from experience (R5),
  non-LLM. Not adversarial dual-reasoner.
- **Expert systems**: MYCIN (1970s medical), DENDRAL, XCON. Non-LLM,
  rule-based, evidence-grounded.

### 3.2 Hybrid / dual-process cognitive architectures (candidates for R4)
- **CLARION** (Ron Sun) — explicitly dual-process: implicit
  subsymbolic + explicit symbolic. Learning from experience (R5).
  Not inherently adversarial, but structurally dual.
- **Kahneman's System 1 / System 2** — a cognitive-science theory
  that has been implemented in cognitive architectures. Not a
  system by itself; a template.

### 3.3 Argumentation / adversarial symbolic reasoning (candidates for R4)
- **Dung's abstract argumentation framework** (1995) — formal
  model of attack and defence between arguments. Non-LLM.
- **ASPIC+** (Prakken, 2010s) — structured argumentation with
  rebuttals + undercutters. Non-LLM.
- **IBM Project Debater** (public demo 2018, published 2021) —
  multi-component system with argument mining, evidence retrieval,
  and counter-argument generation. Uses NLP components; **not
  purely non-LLM**. Noted because it is the closest existing
  commercial-scale adversarial debate system.

### 3.4 Neuro-symbolic systems (mixed on R2)
- **AlphaGeometry / AlphaGeometry 2** (DeepMind, 2024) — symbolic
  solver + neural LM for move suggestion. **Not** non-LLM.
- **OpenCog / Hyperon** — long-running non-LLM-primary system,
  neural components optional.
- **Logical Neural Networks (LNN, IBM)** — differentiable logic.
- **FunSearch** (DeepMind, 2023) — code-space search guided by LLM.
  Not non-LLM.

### 3.5 Knowledge-graph + rule-engine production systems (strong on R1, R2, R6)
- **Drools, CLIPS, Jess, SWI-Prolog** — mature rule engines.
- **Enterprise knowledge graphs** (Google Knowledge Graph,
  Wikidata) — large-scale fact stores.
- **Probabilistic programming** (Pyro, Stan, ProbLog) — Bayesian
  reasoning under uncertainty (R6 adjacent).

### 3.6 Honest summary of the prior-art landscape

Non-LLM intelligence **exists and has existed for decades**. What has
**not** been widely demonstrated at production scale is the *specific
combination* of R1–R6 — a dual-reasoner, adversarial, live-information,
learning, evidence-grounded, deployable system with no LLM in the
reasoning loop. The research question is therefore **open**. We
cannot yet claim it is unprecedented, but we can plausibly claim
there is a gap in the published / shipping record for that exact
combination.

**What is required to turn "plausibly" into "evidentially":** a
formal literature review (ACM, IEEE, arXiv, patent registers) by
someone qualified — the Independent Auditor role (A10). Not a
hand-wave; a document with cited rejections of every system that
*might* already satisfy R1–R6.

---

## 4. Can we build it? Honest answer.

### 4.1 Can we build a system that *functionally* satisfies R1–R6?

**Yes, in principle.** The engineering is non-trivial but each
component has prior-art foundations:

| Sub-system | Technique with precedent |
|---|---|
| Knowledge base | RDF / property graph (Neo4j, GraphDB) or hand-rolled JSONL store |
| Live external information | Retrieval + verification pipeline, source-provenance per fact |
| NEX1 (proposer) | Rule-based / case-based reasoner proposing candidate conclusions |
| NEX2 (critic) | Argumentation framework (ASPIC+ style) rebutting NEX1's conclusions |
| Resolution protocol | Scored debate with evidence weight; honest-gap if unresolved |
| Learning from experience | Case-based memory + audit of outcomes + manual curation gate |
| Honest-gap | Formal uncertainty threshold — below it, system refuses to answer |

### 4.2 Can we claim "the first" if we build it?

**Not without the literature review.** "First" is a legal, academic,
and reputational claim — losing it to a 2007 paper that did it in
a narrow domain would permanently undermine the credibility of
everything else NEX says. The honest sequence is:

1. Build the minimum version that satisfies R1–R6 *formally*.
2. Conduct the independent literature review.
3. If no prior art matches the full combination, submit the work
   for external replication (academic workshop, pre-print).
4. Only after independent replication, use the word "first."

### 4.3 What is realistic to claim *today*?

Today we can honestly say:

- *"We are building a non-LLM intelligence system that satisfies
  six jointly necessary properties (R1–R6). We are conducting a
  formal prior-art survey. If the survey confirms the combination
  is unprecedented, we will seek independent replication before
  claiming primacy."*

We **cannot** honestly say:
- *"NEX is the first non-LLM intelligence."*
- *"NEX can outsmart any LLM."*
- *"NEX has achieved [capability X]"* — until a sealed test has
  been run and independently reproduced.

### 4.4 What the owner's own principles already require

The four non-negotiables the owner set:

1. **Truth before confidence.** Don't claim primacy without evidence.
2. **Evidence before answers.** Every conclusion traceable.
3. **Guidance without manipulation.** Explain, don't push.
4. **Efficiency without sacrificing reliability.** Measure, don't estimate.

These are not just product principles — they also constrain this
research programme. We must observe them when **talking about** NEX,
not only when NEX is **running**.

---

## 5. Proposed research programme — Phase outline

Each phase has an acceptance gate. No phase advances until the gate
passes. Phase 1 is the longest and most important — do not skip it.

### Phase 0 · Recover and seal the original NEX1/NEX2 design
- Owner authors a 1–3 page spec of what NEX1 and NEX2 **are**:
  roles, inputs, outputs, how they disagree, how disagreement
  resolves.
- This spec is the invention. It is sealed with git-commit hash in
  the nexapp repo (owner-sealed, as governance requires).
- Nothing in code changes in this phase. We write the spec first.

### Phase 1 · Prior-art survey
- Independent Auditor (A10) produces a literature review (≥ 30
  cited systems across §3.1–§3.5) with explicit yes/no on whether
  each prior system satisfies R1–R6.
- Deliverable: `PRIOR-ART-SURVEY.md` with citations and rejection
  reasoning.
- **Gate:** no building begins until this document exists and the
  owner accepts its conclusions.

### Phase 2 · Minimal NEX1 and NEX2 prototype
- NEX1: rule / case-based proposer. Non-LLM.
- NEX2: argumentation-framework critic. Non-LLM.
- Shared knowledge base with fact-provenance.
- Deliberate scope: one tightly defined domain (e.g. "Indonesian
  wood-furniture supplier verification"). Not the whole marketplace.
- **Gate:** NEX1 and NEX2 produce different conclusions on a sealed
  set of test cases — and the resolution protocol picks the correct
  one ≥ some measured rate, with honest-gap on the rest.

### Phase 3 · Verified knowledge acquisition + learning
- Pipeline: live fact → source + date → verification step → persisted
  with audit.
- Learning: each verified case updates the case base; regressions are
  detected by replaying the sealed test set.
- **Gate:** adding 100 new verified cases does not regress any
  sealed test case.

### Phase 4 · Public benchmark
- Owner-sealed five-measurement benchmark (intelligence, truthfulness,
  decision quality, cost efficiency, independence).
- Run against a comparable LLM baseline **as an oracle**, not as a
  component. Record cost per case for both.
- **Gate:** at least one measurement shows a reproducible advantage
  with p-value or confidence-interval, not anecdote.

### Phase 5 · Independent replication
- Invite one external researcher to reproduce one sealed test
  independently.
- **Gate:** reproduction report signed off by the external party.
- Only after this gate passes may any public claim of primacy appear
  in IM or NEX surfaces.

---

## 6. What NEX NI must never do (owner-aligned guardrails)

- Never quietly introduce an LLM as its reasoning engine — breaks R2.
  (A deterministic tokeniser or spell-checker is not an LLM. A
  neural LM is.)
- Never present an unsupported claim as fact (R6, principle #1).
- Never mark a capability "achieved" without a sealed, reproduced
  test (principle #2 + Independent Auditor rule).
- Never manipulate a user toward a decision they have not chosen
  for themselves (principle #3).
- Never publish benchmark numbers without the methodology
  reproducible alongside them.

---

## 7. Relationship to IndoniseaMade

IndoniseaMade is the **first beneficiary**, not the research
programme itself.

- IM Native Intelligence (the existing `apps/web/src/lib/im-native/`
  work) deliberately uses the same Qwen 2.5-0.5B wrapper NEX uses
  today. That is pragmatic — IM needs *something* shipping.
- If NEX NI Phase 2 (non-LLM NEX1+NEX2) succeeds for a tight domain,
  the IM "Product Brain" could be **re-implemented** against it,
  replacing the Qwen wrapper. Until then, IM's product brain remains
  the LLM-wrapper variant with evidence-grounding and honest-gap.
- The two programmes share the **validator**, **evidence-context**,
  **honest-gap protocol**, and **audit telemetry**. They diverge on
  the reasoning engine.

---

## 8. Open questions I cannot answer without the owner

1. **Where does the original NEX1/NEX2 design live?** In your head,
   in notes, in a prior repo, or does it need to be authored now?
2. **Is there a sealed preferred domain** for Phase 2 (e.g. furniture
   supplier verification, HS-code reasoning, rental-property
   compliance)? A tight domain is essential to get past Phase 2.
3. **Who will own the Independent Auditor role (A10)?** For
   credibility this cannot be the same person who writes the code.
   An external academic collaborator would be ideal.
4. **What is the budget / time envelope?** Phase 1 (prior art) alone
   is weeks of serious work. The owner needs to decide whether that
   investment is approved before any Phase 2 engineering starts.

---

## 9. Bottom line (one paragraph the owner can quote)

NEX1 and NEX2 do not exist as code in the canonical NEX repository
today — the repository contains a single-LLM architecture
(Qwen 2.5-0.5B) wrapped in deterministic safety layers. The research
ambition — a non-LLM, dual-reasoner, adversarial, live-information,
learning, evidence-grounded native intelligence — is *technically
plausible*; every sub-component has prior-art foundations, but the
specific integrated combination has not (so far as I know, without a
formal survey) been published or shipped. We can honestly pursue
being the first system that formally satisfies all six properties,
but we must earn that claim through a documented prior-art survey,
sealed reproducible tests, and independent replication — in that
order — before using the word "first" in public. Until then, the
most defensible position is: **we are building a candidate; the
world can test it.**
