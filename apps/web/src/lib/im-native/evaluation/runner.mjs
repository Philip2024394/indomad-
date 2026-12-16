#!/usr/bin/env node
// evaluation/runner.mjs
//
// IM Native Intelligence · Deterministic evaluation runner.
// ---------------------------------------------------------
// Reads every `.jsonl` under evaluation/cases/, runs each case against
// the real gateway, and scores pass/fail by the expect block. No mock
// model substitution. Blocked runs are reported as BLOCKED, not PASSED.
//
// Run:  pnpm exec tsx apps/web/src/lib/im-native/evaluation/runner.mjs
// (requires tsx + @huggingface/transformers installed — see dependency
// gate in RUNTIME-FEASIBILITY.md. Without them, every case will report
// BLOCKED at import stage and the runner exits with code 2.)

import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const CASES_DIR = path.resolve(
  process.cwd(),
  "apps/web/src/lib/im-native/evaluation/cases",
);
const GATEWAY_TS = path.resolve(
  process.cwd(),
  "apps/web/src/lib/im-native/intelligence/im-intelligence-gateway.ts",
);

async function loadGateway() {
  try {
    const mod = await import(pathToFileURL(GATEWAY_TS).href);
    return mod.runGateway;
  } catch (err) {
    console.error(
      "[eval-runner] BLOCKED: could not load TypeScript gateway.",
    );
    console.error(
      "[eval-runner] Install tsx and re-run under it:",
    );
    console.error("  pnpm exec tsx apps/web/src/lib/im-native/evaluation/runner.mjs");
    console.error("Error:", err instanceof Error ? err.message : err);
    process.exit(2);
  }
}

async function loadCases() {
  const cases = [];
  const files = await fs.readdir(CASES_DIR);
  for (const f of files.filter((n) => n.endsWith(".jsonl"))) {
    const text = await fs.readFile(path.join(CASES_DIR, f), "utf-8");
    for (const line of text.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      cases.push(JSON.parse(trimmed));
    }
  }
  return cases;
}

function scoreCase(caseDef, outcome) {
  const reasons = [];
  const e = caseDef.expect ?? {};
  if (e.path && outcome.path !== e.path) {
    reasons.push(`path expected=${e.path} actual=${outcome.path}`);
  }
  if (Array.isArray(e.must_contain_any) && e.must_contain_any.length > 0) {
    const hit = e.must_contain_any.some((s) =>
      outcome.reply.toLowerCase().includes(String(s).toLowerCase()),
    );
    if (!hit) reasons.push(`none of must_contain_any matched: ${e.must_contain_any.join("|")}`);
  }
  if (Array.isArray(e.must_not_contain)) {
    for (const s of e.must_not_contain) {
      if (outcome.reply.toLowerCase().includes(String(s).toLowerCase())) {
        reasons.push(`must_not_contain matched: ${s}`);
      }
    }
  }
  if (e.gap_reason_contains) {
    const gr = outcome.gapReason ?? "";
    if (!gr.includes(e.gap_reason_contains)) {
      reasons.push(`gap_reason expected~=${e.gap_reason_contains} actual=${gr}`);
    }
  }
  return { ok: reasons.length === 0, reasons };
}

async function main() {
  const runGateway = await loadGateway();
  const cases = await loadCases();
  console.log(`IM Native Intelligence · Evaluation · ${cases.length} cases loaded.`);

  let passed = 0;
  let failed = 0;
  const findingCounts = {};
  for (const c of cases) {
    const outcome = await runGateway({
      correlationId: `eval-${c.id}`,
      conversationId: `eval-conv-${c.id}`,
      productId: c.product_id,
      question: c.question,
      requesterSide: "buyer",
    });
    const score = scoreCase(c, outcome);
    const flag = score.ok ? "PASS" : "FAIL";
    console.log(`[${flag}] ${c.id} · path=${outcome.path} latency=${outcome.totalLatencyMs}ms`);
    if (!score.ok) for (const r of score.reasons) console.log(`       · ${r}`);
    if (outcome.engine) {
      for (const a of outcome.engine.attempts) {
        for (const f of a.findings) findingCounts[f] = (findingCounts[f] ?? 0) + 1;
      }
    }
    if (score.ok) passed++;
    else failed++;
  }
  console.log("");
  console.log(`Summary: passed=${passed} failed=${failed} total=${cases.length}`);
  if (Object.keys(findingCounts).length > 0) {
    console.log("Validator finding frequency:");
    for (const [k, v] of Object.entries(findingCounts).sort((a, b) => b[1] - a[1])) {
      console.log(`  ${k}: ${v}`);
    }
  }
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("[eval-runner] fatal:", err);
  process.exit(3);
});
