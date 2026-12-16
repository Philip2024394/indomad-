#!/usr/bin/env node
// scripts/im-intelligence-first-proof.mjs
//
// IM Native Intelligence · First proof pipeline runner.
// -----------------------------------------------------
// Exercises the five-stage chain end-to-end against the REAL IM mock
// catalogue, with the REAL public visibility gate, against the REAL
// Qwen 2.5-0.5B-Instruct adapter. Prints a stage-by-stage report with
// honest BUILT / WIRED / VERIFIED / FAILED / BLOCKED status.
//
// This script DOES NOT substitute a mock model. If `@huggingface/
// transformers` is not installed it will faithfully report BLOCKED at
// the generate stage.
//
// Run:  node apps/web/scripts/im-intelligence-first-proof.mjs
// (from the repo root OR from apps/web — process.cwd() is used by the
// public-visibility accessors to find the overrides JSON.)

import path from "node:path";
import { pathToFileURL } from "node:url";

// The gateway lives in TypeScript; we need a TS runtime. Try to find
// the project's tsx or ts-node; if neither is available, bail honestly.
async function loadGatewayModule() {
  const gatewayAbs = path.resolve(
    process.cwd(),
    "apps/web/src/lib/im-native/intelligence/im-intelligence-gateway.ts",
  );
  const gatewayFromApps = path.resolve(
    process.cwd(),
    "src/lib/im-native/intelligence/im-intelligence-gateway.ts",
  );

  // Try tsx first (synchronous require-hook not applicable — we use the CLI
  // path when launching this script via `pnpm tsx scripts/...`). When run
  // via plain `node`, dynamic import of a .ts file will fail; we tell the
  // user how to run it correctly.
  try {
    // If we were invoked under tsx, the .ts import just works.
    const url = pathToFileURL(
      (await fileExists(gatewayAbs)) ? gatewayAbs : gatewayFromApps,
    ).href;
    return await import(url);
  } catch (err) {
    console.error(
      "[im-first-proof] Could not import the TypeScript gateway directly.",
    );
    console.error(
      "[im-first-proof] Re-run under tsx:",
    );
    console.error(
      "  pnpm exec tsx apps/web/scripts/im-intelligence-first-proof.mjs",
    );
    console.error("Original error:", err instanceof Error ? err.message : err);
    process.exit(2);
  }
}

async function fileExists(p) {
  const fs = await import("node:fs/promises");
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

function printStageTable(outcome) {
  console.log("Stage               Status      Detail");
  console.log("------------------- ----------- ------------------------------");
  for (const s of outcome.stages) {
    const name = s.name.padEnd(19, " ");
    const status = s.status.toUpperCase().padEnd(11, " ");
    console.log(`${name} ${status} ${s.detail}`);
  }
}

function printFinalStatus(outcome) {
  const map = {
    accept: "verified",
    retrieve: null,
    select_model: null,
    generate: null,
    validate: null,
    audit: null,
  };
  for (const s of outcome.stages) map[s.name] = s.status;
  const line = (name) =>
    `  ${name.padEnd(13)} · ${(map[name] ?? "n/a").toUpperCase()}`;
  console.log("");
  console.log("First-proof chain status:");
  console.log(line("accept"));
  console.log(line("retrieve"));
  console.log(line("select_model"));
  console.log(line("generate"));
  console.log(line("validate"));
  console.log(line("audit"));
  console.log("");
  console.log(`path          · ${outcome.path}`);
  console.log(`model_id      · ${outcome.modelId ?? "(none)"}`);
  console.log(`latency_ms    · ${outcome.totalLatencyMs}`);
  console.log(`evidence_items · ${outcome.evidence.kept_items}`);
  console.log(`gap_reason    · ${outcome.gapReason ?? "(none)"}`);
  console.log("");
  console.log("Reply (verbatim from gateway):");
  console.log("───");
  console.log(outcome.reply);
  console.log("───");
}

async function main() {
  const mod = await loadGatewayModule();
  const runGateway = mod.runGateway;
  if (typeof runGateway !== "function") {
    console.error("[im-first-proof] runGateway export not found.");
    process.exit(2);
  }

  const question =
    "What is this table made of, and is the price confirmed by the supplier?";
  const productId = "mock-01";

  console.log("IM Native Intelligence · First Proof");
  console.log("=====================================");
  console.log(`question   : ${question}`);
  console.log(`product_id : ${productId}`);
  console.log("");

  const started = Date.now();
  const outcome = await runGateway({
    correlationId: `first-proof-${Date.now()}`,
    conversationId: "first-proof-conv",
    productId,
    question,
    requesterSide: "buyer",
  });
  const totalMs = Date.now() - started;

  printStageTable(outcome);
  printFinalStatus(outcome);
  console.log(`wall-clock    · ${totalMs} ms`);

  // Honest exit codes:
  //   0  — grounded reply verified end-to-end
  //   10 — honest gap (chain ran, model unavailable or validator rejected)
  //   20 — error (no evidence or unexpected failure)
  if (outcome.path === "grounded") process.exit(0);
  if (outcome.path === "gap") process.exit(10);
  process.exit(20);
}

main().catch((err) => {
  console.error("[im-first-proof] fatal:", err);
  process.exit(3);
});
