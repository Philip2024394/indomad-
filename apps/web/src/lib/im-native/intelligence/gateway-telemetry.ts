// src/lib/im-native/intelligence/gateway-telemetry.ts
//
// IM Native Intelligence · Audit sink for the IM Intelligence Gateway.
// -------------------------------------------------------------------
// Ported from NEX (gateway-telemetry.ts, ADAPTABLE).
// Changes from source:
//   · AUDIT_DIR path     : data/nex-intelligence-audit → data/im-intelligence-audit
//   · GatewayAuditRow    : business_id → seller_id        (IM identity model)
//                          product_id  → listing_id       (IM term for a product listing)
//                          requester_side: "customer" | "business" → "buyer" | "seller"
//   · `server-only` import intentionally omitted (package not installed in IM yet).
//
// Every call through the gateway writes one JSONL line to
// data/im-intelligence-audit/YYYY-MM-DD.jsonl so operators can trace
// intent → retrieval → generation → validation → response for any
// buyer / seller / HQ reply.
//
// Design decisions (unchanged from NEX):
//   · Append-only JSONL · no schema migrations, no DB writes, no risk
//     of blocking the reply path on audit failure
//   · Sink is `try {...} catch { /* silent */ }` · audit is non-critical
//   · No plaintext personal chat is EVER logged here · gateway only
//     runs on the authorised server-visible marketplace surface
//   · No secrets, no private keys, no auth tokens

import * as fs from "node:fs";
import * as path from "node:path";

const AUDIT_DIR = path.join(process.cwd(), "data", "im-intelligence-audit");

export interface GatewayAuditRow {
  ts: string;
  correlation_id: string | null;
  conversation_id: string;
  seller_id: string | null;
  listing_id: string | null;
  requester_side: "buyer" | "seller" | "hq" | null;
  path: "reflex" | "grounded" | "gap" | "error";
  intent_length: number;
  reflex_hit: boolean;
  retrieval: {
    empty: boolean;
    total_candidates: number;
    kept_items: number;
    sources_consulted: string[];
    item_ids: string[];
  } | null;
  generation: {
    model_id: string | null;
    total_latency_ms: number;
    attempts: number;
    findings: string[];
    ok: boolean;
  } | null;
  reply_length: number;
  gap_reason: string | null;
  total_latency_ms: number;
}

export async function recordGatewayAudit(row: GatewayAuditRow): Promise<void> {
  try {
    if (!fs.existsSync(AUDIT_DIR)) {
      fs.mkdirSync(AUDIT_DIR, { recursive: true });
    }
    const dayFile = path.join(
      AUDIT_DIR,
      `${row.ts.slice(0, 10)}.jsonl`,
    );
    await fs.promises.appendFile(dayFile, JSON.stringify(row) + "\n", "utf-8");
  } catch {
    // Audit is best-effort · never break the reply path if disk / perms fail.
  }
}

export { AUDIT_DIR as IM_AUDIT_DIR };
