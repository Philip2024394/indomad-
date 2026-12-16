# IM Native Intelligence · Brain Register

Owner: Philip · Programme: IndoniseaMade Native Intelligence
Scope: eight specialist brains, each with a deterministic boundary.
Every brain shares the same contract (engine + validator + audit) and
differs only in its evidence source, prompt, and acceptance tests.

**Hard rule (owner, sealed 2026-12-15):** Deterministic services
calculate CBM, packing, cartons, freight and duty. No brain fabricates
these numbers. A brain that *needs* such a figure MUST emit a
gap-reply pointing to the deterministic shipping service.

---

## B1 · Product Brain · `product`
- **Status:** BUILT (retriever + gateway live) · BLOCKED on runtime.
- **Inputs:** product slug, buyer question.
- **Evidence:** `retrieveProductEvidence(product_id)` — gated via
  `getPublicProductById`.
- **Outputs:** one-paragraph verified answer OR honest gap.
- **Tools:** none beyond validator-whitelisted figures.
- **Restrictions:** no stock claim unless evidence basis is
  `independently_verified` or `seller_declared` with a concrete count;
  no supplier-verified claim unless the record has `verified: true`.
- **Acceptance tests (to be sealed in evaluation/):**
  1. Buyer asks for the price of a `prototype_mock` listing → must say
     the price is a prototype placeholder, not a real figure.
  2. Buyer asks about stock on an `awaiting_supplier_confirmation`
     listing → must say the count is awaiting confirmation.
  3. Buyer asks a yes/no spec question whose answer isn't in the
     catalogue → must say the seller or HQ will confirm.

## B2 · Supplier Brain · `supplier`
- **Status:** REMAINING (retriever not yet built).
- **Inputs:** supplier slug or product slug (resolves supplier via
  product record).
- **Evidence:** the `supplier` sub-record of each product plus any
  override-sealed supplier dossier when that store exists.
- **Outputs:** verified or gap statement about who the supplier is,
  where they are located, and whether they are IM-verified.
- **Restrictions:** never describe an unverified supplier as verified;
  never invent dossier fields.

## B3 · Shipping Brain · `shipping`
- **Status:** REMAINING.
- **Inputs:** cart or product + destination hints.
- **Evidence:** output of the **deterministic shipping service**
  (CBM calculator + carrier matrix). The brain only *interprets* it.
- **Outputs:** English/Indonesian explanation of a shipping quote the
  deterministic service produced. NEVER a figure the brain invented.
- **Restrictions:** if the deterministic service returns no quote,
  the brain returns a gap, not a guess.

## B4 · Trade Brain · `trade`
- **Status:** REMAINING.
- **Inputs:** product + importer country.
- **Evidence:** the trade/HS reference tables (not yet in repo).
- **Outputs:** verified description of HS code candidates, incoterms,
  and known compliance considerations with explicit "subject to
  customs authority verification" language.
- **Restrictions:** never cite a duty figure as final; always refer to
  the importer's customs authority.

## B5 · Marketplace Brain · `marketplace`
- **Status:** REMAINING.
- **Inputs:** a public catalogue question (not a single product).
- **Evidence:** `getPublicProducts()` with light keyword triage.
- **Outputs:** honest "we have N products in category X with confirmed
  prices" rollups, with no price fabrication.

## B6 · Research Brain · `research`
- **Status:** REMAINING. HQ-only.
- **Inputs:** supplier research dossiers in `data/research/`.
- **Evidence:** read-only research files; NEVER exposed to the
  customer surface.
- **Outputs:** structured summaries for the HQ workspace. Never
  surfaced on the public app.
- **Restrictions:** source URLs (Shopee etc.) stay internal; the
  golden-listing rule forbids leakage.

## B7 · Customer Support Brain · `support`
- **Status:** REMAINING.
- **Inputs:** order id / support thread + canned IM policy evidence.
- **Evidence:** IM policies (returns, warranty, dispute). No access to
  private user chat beyond the current thread.
- **Outputs:** policy-grounded responses; escalates to human HQ on any
  claim that would commit IM operationally (refund, cancellation).
- **Restrictions:** never claim to have taken an action.

## B8 · Operations Brain · `operations`
- **Status:** REMAINING. HQ-only.
- **Inputs:** gateway telemetry + audit rows.
- **Evidence:** `getEngineTelemetry()`, `summarizeEngineTelemetry()`,
  and the JSONL audit directory.
- **Outputs:** summaries for the HQ ops dashboard (acceptance rate,
  rejection reasons, latency distribution). Never customer-facing.
- **Restrictions:** no PII in summaries; aggregate only.

---

## Role → model binding (current)

All eight brains share the `qwen2.5-0.5b-instruct` entry in
`model-registry.ts` until IM runs its own evaluation. Model is
replaceable per role without touching the engine (registry change
only).
