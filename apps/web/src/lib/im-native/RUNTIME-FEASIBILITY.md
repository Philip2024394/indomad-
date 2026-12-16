# IM Native Intelligence · Runtime Feasibility

Owner: Philip · Programme: IndoniseaMade Native Intelligence
Date assessed: 2026-12-15
Status discipline: **honest numbers only** — figures tagged `[measured]`
are from actual observation; figures tagged `[reference]` are from the
upstream model card / hosting-provider public documentation; figures
tagged `[estimate]` are engineering estimates and are explicitly NOT
confirmed benchmarks. Nothing in this file is a marketing claim.

---

## 1. Workload shape (what IM actually needs to serve)

The native-intelligence gateway produces answers that are **short** and
**heavily evidence-grounded**:

- Typical system prompt: ~800–1,500 tokens (system rules + IM_EVIDENCE
  block of 4–8 retrieved items).
- Typical user turn: 30–200 tokens.
- Typical assistant reply: 40–120 tokens (one paragraph · owner rule).

Target first-token latency for the web surface is ≤2 s; target full-reply
latency ≤4 s on a buyer-facing page. Admin / HQ surfaces tolerate 10 s.

Concurrency at launch is **low**: a single-digit number of simultaneous
in-flight generations is a realistic worst case for the first six
months of the IM dev app.

---

## 2. Candidate runtimes

| Option | Host | Cost shape | First-token latency (est.) | Scaling ceiling | Operator burden |
|---|---|---|---|---|---|
| A · In-process on Next.js server | Vercel / self-host | Included in the Next.js host plan | 2–8 s cold `[estimate]`; 500–1500 ms warm `[estimate]` | Single-digit concurrency per node | Zero · same deploy pipeline |
| B · Dedicated small VPS worker | Fly.io / Railway / Hetzner CX22 (2 vCPU, 4 GB) | ≈ £5–8 / month `[reference]` | 500–1500 ms warm `[estimate]` | ~10 concurrent small-model gens `[estimate]` | Low · one service, Dockerfile |
| C · GPU-backed inference | Runpod / Modal / Replicate | pay-per-second · ~£0.0003–0.001 / request `[reference]` | 100–400 ms `[reference]` | Horizontal, API-shaped | Medium · remote queue, cold-start handling |
| D · Cloudflare Workers AI | Cloudflare | per-neuron billing | 100–400 ms `[reference]` | Horizontal | Low-to-medium · model catalogue is CF's, not ours |
| E · Hosted inference API (OpenAI/Anthropic) | Vendor | per-token · 10–100× cheaper per req than GPU hosting | 200–600 ms `[reference]` | Horizontal | Lowest · but **VIOLATES native rule** |

**Owner rule (sealed 2026-12-15):** Native target. Option E is off the
table as a production dependency. Option E may be used only as an
offline **evaluation oracle** (comparing IM native replies to a gold
target) and never on the hot reply path.

---

## 3. Recommendation (honest, provisional)

**Phase 1 (proof + dev):** Option A · in-process `@huggingface/
transformers` v4.3.0 with ONNX q4 Qwen 2.5-0.5B-Instruct. This is the
exact runtime NEX uses and the only one for which a native IM proof
chain can execute today without adding a second deploy target.

**Phase 2 (dev-app launch):** Option B · a dedicated worker. The Next.js
app calls it over HTTP. This separates CPU-heavy inference from the
request-serving process (SSR stays snappy, model cold-start isolated).
Target host: Fly.io machine or Railway worker, 2 vCPU + 4 GB. Keeps the
native-only rule intact.

**Phase 3 (scale):** Option C or D if request volume ever exceeds what
a 2 vCPU worker can serve at target latency. Both remain **native** as
long as the model weights are open-licence and IM operates the runtime.
Evaluate against measured concurrency, not forecast.

---

## 4. Hard dependencies (BLOCKERS right now, 2026-12-15)

| Dependency | Status | Needed to unblock |
|---|---|---|
| `@huggingface/transformers` ^4.3.0 | NOT installed | `pnpm add @huggingface/transformers@^4.3.0` in `apps/web` |
| `server-only` | NOT installed | `pnpm add server-only` (nice-to-have, hard in NEX; omitted in IM port by design) |
| `tsx` or equivalent TS runtime for CLI scripts | NOT installed | `pnpm add -D tsx` so `scripts/im-intelligence-first-proof.mjs` can actually load the TS gateway |
| First-model ONNX weights (~500 MB) | Downloaded at first `pipeline()` call | Network egress + disk at host |

Until the first three are installed, the proof pipeline runner reports
BLOCKED at import time (observed 2026-12-15 · see §5 of the status
report). That is the *honest* state — no mock stands in for the model.

---

## 5. Non-goals of this document

- Not a benchmark. No tokens/second are claimed. Those numbers must be
  **measured on an IM host** before they appear here.
- Not a cost projection. Pricing shown is from public vendor pages on
  2026-12-15; prices change.
- Not a procurement decision. The owner approves infrastructure
  separately; this file is engineering input only.
