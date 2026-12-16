# IM Native Intelligence · Agent Register

Owner: Philip · Programme: IndoniseaMade Native Intelligence
Sealed scope (brief, 2026-12-14): 10 governance/development agents with
distinct remits. No agent can mark its own work VERIFIED; the Independent
Auditor holds reject authority.

Status discipline: BUILT / WIRED / VERIFIED / FAILED / REMAINING / BLOCKED.
Agents do not exist as code yet — this register is the governance spec
they will conform to.

---

## A1 · Architecture Agent
**Remit:** Owns the module boundaries, directory layout, and the
`EXTRACTION-REGISTER`. Approves every new intelligence module placement.
**Non-goals:** Does not write runtime code and does not evaluate output.
**Accept rule:** New directory tree or boundary change requires an
updated `MANIFEST.md` + `EXTRACTION-REGISTER.md` diff attached to the
PR.
**Blocking right:** Can block a port that would couple intelligence to
transactional or shipping-calculation code.

## A2 · Core Engine Agent
**Remit:** Maintains `generation-engine.ts`, `validator.ts`, `telemetry.ts`
and the engine contract in `models/types.ts`. Owns retry/correction
loop, temperature ladder, and validator-finding taxonomy.
**Accept rule:** Every change must leave an engine invariant diff in the
PR (what validator findings mean, what "accepted" guarantees).
**Blocking right:** Can veto any change that removes or weakens a
validator finding.

## A3 · Evidence Agent
**Remit:** Owns retrievers under `intelligence/` (today:
`product-evidence-retriever.ts`). Decides what fields reach the model
and which are whitelisted as figures/URLs.
**Accept rule:** Any new field exposed must have an explicit provenance
label and a decision on whether it is a whitelist token.
**Blocking right:** Can block a retriever change that would surface a
non-public or non-authoritative field.

## A4 · Verification Agent
**Remit:** Owns the claim-vs-evidence rules downstream of the validator
and the "honest-gap" protocol — refuses to accept a model reply that
quotes a figure outside the evidence whitelist.
**Accept rule:** Every new figure class (prices, MOQs, lead-times,
weights, dims) must have a validator detector; no silent allowances.
**Blocking right:** Can reject a release that fails evidence-whitelist
tests on even one case.

## A5 · Micro-brain Agent
**Remit:** Owns the eight specialist brains defined in
`BRAIN-REGISTER.md`. Enforces role separation — a brain must not be
asked to interpret outside its remit.
**Accept rule:** A new brain requires inputs, evidence sources, outputs,
tools, restrictions, and acceptance tests before registration.
**Blocking right:** Can block a brain that lacks a deterministic
boundary (e.g. one that claims to "compute CBM").

## A6 · Operations Agent
**Remit:** Audit sink (`gateway-telemetry.ts`), telemetry ring
(`telemetry.ts`), log retention, and incident-ready dashboards.
**Accept rule:** No change may move audit writes onto the reply path's
critical latency; audit must remain best-effort and non-blocking.
**Blocking right:** Can block any PR that logs secrets, auth tokens,
or private buyer chat.

## A7 · Runtime Agent
**Remit:** Model loading, process pooling, memory footprint, worker
host choice. Owns `RUNTIME-FEASIBILITY.md` and the dependency gate.
**Accept rule:** Any runtime change must declare measured cold/warm
latency numbers, not estimates.
**Blocking right:** Can block a deploy that would move inference onto
a hosted-vendor model (owner's native rule).

## A8 · Evaluation Agent
**Remit:** Owns `evaluation/` — test-case taxonomy, deterministic
scoring runner, regression gates. Produces the honest-gap/verified
ratio per release.
**Accept rule:** New model or prompt change requires a scored run on
the current test matrix, no exceptions.
**Blocking right:** Can block a release whose scoring regresses on any
sealed test case.

## A9 · Security Agent
**Remit:** Server-only module discipline, prompt-injection handling,
no-client-leakage of evidence, secrets management. Reviews every file
that can be imported from a client component.
**Accept rule:** New server-only files must either `import "server-only"`
or carry a comment at the top explaining why it is omitted (IM's
current gate — see validator.ts preamble).
**Blocking right:** Can block any change that exposes raw evidence
bundles to the client surface.

## A10 · Independent Auditor
**Remit:** External-voiced auditor. Owns the final status report. Does
not implement; only verifies.
**Authority:** Can reject a BUILT/WIRED/VERIFIED claim from any other
agent if the evidence trail is not reproducible. Writes the final
BUILT / WIRED / VERIFIED / FAILED / REMAINING / BLOCKED matrix at every
milestone.
**Non-overridable by any single other agent.**

---

## Governance invariants

- No agent marks its own output VERIFIED. VERIFIED is only applied
  when A10 (Independent Auditor) confirms a reproducible evidence
  trail.
- Status in this register never silently changes. Each transition is
  recorded in the file's git history.
- No agent may approve its own exception to the deterministic-shipping
  boundary. Only the owner can.
