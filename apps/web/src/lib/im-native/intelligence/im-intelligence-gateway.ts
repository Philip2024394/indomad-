// src/lib/im-native/intelligence/im-intelligence-gateway.ts
//
// IM Native Intelligence · Gateway orchestrator (SERVER-ONLY).
// ------------------------------------------------------------
// Composes the five-stage proof chain:
//   1. REAL QUESTION          — accepted on the request
//   2. REAL IM EVIDENCE       — retrieveProductEvidence() via public gate
//   3. NATIVE MODEL INFERENCE — runGenerationEngine(selectModel('default'))
//   4. CLAIM VALIDATION       — validator.ts, inside runGenerationEngine
//   5. VERIFIED / HONEST-GAP  — verified text OR structured gap reply
//                               + recordGatewayAudit(row)
//
// Stage return contract:
//   · Every call produces a `GatewayOutcome` with stage-by-stage status
//     (built/wired/verified/failed/blocked).
//   · The gateway NEVER substitutes a mock answer. If generation fails or
//     the validator rejects every attempt, the gateway returns an honest
//     gap reply describing what it could not do.
//
// Deterministic shipping / CBM boundary (owner rule):
//   · This gateway does NOT compute CBM, cartons, duty, or freight.
//   · If a user intent requires a number of that kind, the gateway MUST
//     return a gap that tells the caller to route the query to the
//     deterministic shipping service, not estimate with the LLM.

import { runGenerationEngine, type EngineOutcome } from "./generation-engine";
import { selectModel } from "./model-registry";
import {
  retrieveProductEvidence,
  type EvidenceBundle,
} from "./product-evidence-retriever";
import {
  formatEvidenceForPrompt,
  evidenceSummary,
} from "./evidence-context";
import {
  recordGatewayAudit,
  type GatewayAuditRow,
} from "./gateway-telemetry";

export type StageStatus =
  | "verified"  // stage executed and produced the expected output
  | "wired"     // stage ran but produced an empty / edge result
  | "failed"    // stage ran and returned an error
  | "blocked"   // stage could not run (missing dependency, no model)
  | "skipped";  // stage was intentionally skipped by an earlier gap

export interface GatewayStage {
  name:
    | "accept"
    | "retrieve"
    | "select_model"
    | "generate"
    | "validate"
    | "audit";
  status: StageStatus;
  detail: string;
}

export interface GatewayRequest {
  correlationId?: string | null;
  conversationId: string;
  productId: string;
  question: string;
  requesterSide?: "buyer" | "seller" | "hq" | null;
}

export interface GatewayOutcome {
  ok: boolean;
  reply: string;
  path: "grounded" | "gap" | "error";
  stages: GatewayStage[];
  engine: EngineOutcome | null;
  evidence: {
    item_ids: string[];
    sources_consulted: string[];
    kept_items: number;
  };
  modelId: string | null;
  totalLatencyMs: number;
  gapReason: string | null;
}

/** IM assistant system prompt. Honest, specific, scoped. Mirrors NEX's
 *  shape but written in IM's voice. Kept short — the evidence block is
 *  where the model actually does its work. */
const IM_SYSTEM_PROMPT = [
  "You are IndoniseaMade's product assistant.",
  "Answer the buyer's question using ONLY the IM_EVIDENCE block below.",
  "Never invent prices, URLs, stock, MOQs, lead times, dimensions, or seller status.",
  "If the evidence is missing a figure the buyer wants, say the listing's seller or IndoniseaMade HQ will need to confirm it.",
  "Do not claim to have performed an action (quote, order, payment, shipment).",
  "Keep replies to one short paragraph · plain UK English · no lists unless the user asked for one.",
  "Deterministic calculations (CBM, cartons, freight, duty) are NOT yours — point the buyer to the IM shipping service.",
].join(" ");

export async function runGateway(req: GatewayRequest): Promise<GatewayOutcome> {
  const overallStart = Date.now();
  const stages: GatewayStage[] = [];
  const correlationId = req.correlationId ?? null;

  // Stage 1 — accept
  stages.push({
    name: "accept",
    status: "verified",
    detail: `question_len=${req.question.length} product_id=${req.productId}`,
  });

  // Stage 2 — retrieve
  const bundle: EvidenceBundle = retrieveProductEvidence(req.productId, {
    correlationId,
  });
  if (bundle.items.length === 0) {
    stages.push({
      name: "retrieve",
      status: "wired",
      detail: "no_public_evidence_for_product",
    });
    const reply = buildGapReply(
      "I don't have verified product information to answer that right now. The listing's seller or IndoniseaMade HQ will need to confirm.",
    );
    stages.push({ name: "select_model", status: "skipped", detail: "no_evidence" });
    stages.push({ name: "generate", status: "skipped", detail: "no_evidence" });
    stages.push({ name: "validate", status: "skipped", detail: "no_evidence" });
    await writeAudit({
      stages,
      req,
      bundle,
      engine: null,
      reply,
      path: "gap",
      gapReason: "no_public_evidence_for_product",
      totalLatencyMs: Date.now() - overallStart,
    });
    stages.push({ name: "audit", status: "verified", detail: "gap_recorded" });
    return {
      ok: true,
      reply,
      path: "gap",
      stages,
      engine: null,
      evidence: summaryFromBundle(bundle),
      modelId: null,
      totalLatencyMs: Date.now() - overallStart,
      gapReason: "no_public_evidence_for_product",
    };
  }
  stages.push({
    name: "retrieve",
    status: "verified",
    detail: `kept_items=${bundle.items.length} sources=${bundle.sources_consulted.join("+")}`,
  });

  // Stage 3 — select_model
  const model = selectModel("product");
  if (!model) {
    stages.push({
      name: "select_model",
      status: "blocked",
      detail: "no_registered_model_for_product_role",
    });
    const reply = buildGapReply(
      "I cannot answer right now — the IM assistant model is not currently available.",
    );
    stages.push({ name: "generate", status: "skipped", detail: "no_model" });
    stages.push({ name: "validate", status: "skipped", detail: "no_model" });
    await writeAudit({
      stages,
      req,
      bundle,
      engine: null,
      reply,
      path: "error",
      gapReason: "no_registered_model",
      totalLatencyMs: Date.now() - overallStart,
    });
    stages.push({ name: "audit", status: "verified", detail: "error_recorded" });
    return {
      ok: false,
      reply,
      path: "error",
      stages,
      engine: null,
      evidence: summaryFromBundle(bundle),
      modelId: null,
      totalLatencyMs: Date.now() - overallStart,
      gapReason: "no_registered_model",
    };
  }
  stages.push({
    name: "select_model",
    status: "verified",
    detail: `model_id=${model.id} runtime=${model.runtime}`,
  });

  // Stage 4 + 5 — generate + validate (engine does both)
  const whitelist = evidenceSummary(bundle);
  const evidencePromptBlock = formatEvidenceForPrompt(bundle);
  const engineOutcome = await runGenerationEngine(
    model,
    {
      systemPrompt: `${IM_SYSTEM_PROMPT}\n\n${evidencePromptBlock}`,
      messages: [{ role: "user", content: req.question }],
      evidenceWhitelist: {
        figures: whitelist.figures,
        urls: whitelist.urls,
      },
    },
    { maxAttempts: 3 },
  );

  if (!engineOutcome.ok) {
    // Distinguish "model failed to load" (blocked) from "model ran but
    // validator rejected all attempts" (failed).
    const loadBlocked = engineOutcome.error.startsWith("model_load_failed");
    stages.push({
      name: "generate",
      status: loadBlocked ? "blocked" : "failed",
      detail: engineOutcome.error.slice(0, 200),
    });
    stages.push({
      name: "validate",
      status: loadBlocked ? "skipped" : "failed",
      detail: loadBlocked
        ? "no_output_to_validate"
        : `all_attempts_rejected · ${engineOutcome.attempts.length}`,
    });
    const reply = buildGapReply(
      "I can't safely answer that right now. The listing's seller or IndoniseaMade HQ will need to confirm the details directly.",
    );
    await writeAudit({
      stages,
      req,
      bundle,
      engine: engineOutcome,
      reply,
      path: loadBlocked ? "error" : "gap",
      gapReason: engineOutcome.error.slice(0, 200),
      totalLatencyMs: Date.now() - overallStart,
    });
    stages.push({
      name: "audit",
      status: "verified",
      detail: loadBlocked ? "blocked_recorded" : "gap_recorded",
    });
    return {
      ok: false,
      reply,
      path: loadBlocked ? "error" : "gap",
      stages,
      engine: engineOutcome,
      evidence: summaryFromBundle(bundle),
      modelId: engineOutcome.modelId,
      totalLatencyMs: Date.now() - overallStart,
      gapReason: engineOutcome.error.slice(0, 200),
    };
  }

  stages.push({
    name: "generate",
    status: "verified",
    detail: `attempts=${engineOutcome.attempts.length} latency_ms=${engineOutcome.totalLatencyMs}`,
  });
  stages.push({
    name: "validate",
    status: "verified",
    detail: `output_len=${engineOutcome.text.length}`,
  });

  await writeAudit({
    stages,
    req,
    bundle,
    engine: engineOutcome,
    reply: engineOutcome.text,
    path: "grounded",
    gapReason: null,
    totalLatencyMs: Date.now() - overallStart,
  });
  stages.push({ name: "audit", status: "verified", detail: "grounded_recorded" });

  return {
    ok: true,
    reply: engineOutcome.text,
    path: "grounded",
    stages,
    engine: engineOutcome,
    evidence: summaryFromBundle(bundle),
    modelId: engineOutcome.modelId,
    totalLatencyMs: Date.now() - overallStart,
    gapReason: null,
  };
}

// ────────────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────────────

function buildGapReply(message: string): string {
  return message;
}

function summaryFromBundle(bundle: EvidenceBundle): GatewayOutcome["evidence"] {
  return {
    item_ids: bundle.items.map((i) => i.id),
    sources_consulted: bundle.sources_consulted,
    kept_items: bundle.items.length,
  };
}

async function writeAudit(args: {
  stages: GatewayStage[];
  req: GatewayRequest;
  bundle: EvidenceBundle;
  engine: EngineOutcome | null;
  reply: string;
  path: "grounded" | "gap" | "error";
  gapReason: string | null;
  totalLatencyMs: number;
}): Promise<void> {
  const row: GatewayAuditRow = {
    ts: new Date().toISOString(),
    correlation_id: args.req.correlationId ?? null,
    conversation_id: args.req.conversationId,
    seller_id: null,
    listing_id: args.req.productId,
    requester_side: args.req.requesterSide ?? "buyer",
    path: args.path,
    intent_length: args.req.question.length,
    reflex_hit: false,
    retrieval: {
      empty: args.bundle.items.length === 0,
      total_candidates: args.bundle.total_candidates,
      kept_items: args.bundle.kept_items,
      sources_consulted: args.bundle.sources_consulted,
      item_ids: args.bundle.items.map((i) => i.id),
    },
    generation: args.engine
      ? {
          model_id: args.engine.modelId,
          total_latency_ms: args.engine.totalLatencyMs,
          attempts: args.engine.attempts.length,
          findings: Array.from(
            new Set(args.engine.attempts.flatMap((a) => a.findings)),
          ),
          ok: args.engine.ok,
        }
      : null,
    reply_length: args.reply.length,
    gap_reason: args.gapReason,
    total_latency_ms: args.totalLatencyMs,
  };
  await recordGatewayAudit(row);
}
