// src/lib/im-native/intelligence/generation-engine.ts
//
// IM Generation Engine · orchestrator (SERVER-ONLY module).
// ---------------------------------------------------------
// Ported from NEX (generation-engine.ts, PORTABLE). No modifications beyond
// identifier renames.
//
// One generation cycle:
//   1. Ask the selected model to generate a reply.
//   2. Validate the output (validator.ts).
//   3. If invalid AND retries remain, ask again with a correction hint
//      appended to the system prompt.
//   4. Repeat up to `maxAttempts`.
//   5. Return the accepted output OR an honest-gap describing why
//      generation failed after all attempts.
//
// The engine deliberately does NOT rewrite failed output itself. If the
// model cannot produce a valid reply, IM honestly returns a gap rather
// than shipping a bad answer.

import type {
  ImGenerationModel,
  ImChatMessage,
  ImModelGenerateOptions,
} from "./models/types";
import {
  validateOutput,
  buildCorrectionHint,
  type ValidatorFinding,
} from "./validator";
import { recordEngineEvent } from "./telemetry";

export interface EngineInput {
  systemPrompt: string;
  messages: ImChatMessage[];
  maxTokens?: number;
  temperature?: number;
  /** Evidence whitelist for validator — figures/URLs retrieved from
   *  authoritative IM data are allowed to appear in output even if not
   *  in the prompt verbatim. */
  evidenceWhitelist?: { figures?: string[]; urls?: string[] };
}

export interface EngineAttempt {
  attempt: number;
  latencyMs: number;
  outputPreview: string;
  outputLength: number;
  findings: ValidatorFinding[];
  correctionHintApplied: string | null;
}

export type EngineOutcome =
  | {
      ok: true;
      text: string;
      modelId: string;
      totalLatencyMs: number;
      attempts: EngineAttempt[];
    }
  | {
      ok: false;
      error: string;
      modelId: string | null;
      totalLatencyMs: number;
      attempts: EngineAttempt[];
    };

export interface EngineOptions {
  maxAttempts?: number; // total attempts including initial · default 3
}

export async function runGenerationEngine(
  model: ImGenerationModel,
  input: EngineInput,
  opts: EngineOptions = {},
): Promise<EngineOutcome> {
  const maxAttempts = Math.max(1, Math.min(5, opts.maxAttempts ?? 3));
  const overallStart = Date.now();
  const attemptRecords: EngineAttempt[] = [];

  const genOpts: ImModelGenerateOptions = {
    maxNewTokens: input.maxTokens ?? 400,
    temperature: input.temperature ?? 0.35,
  };

  const lastUserMessage =
    [...input.messages].reverse().find((m) => m.role === "user")?.content ?? "";

  let correctionHint: string | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const systemForAttempt = correctionHint
      ? `${input.systemPrompt}\n\nCORRECTION: ${correctionHint}`
      : input.systemPrompt;

    const messages: ImChatMessage[] = [
      { role: "system", content: systemForAttempt },
      ...input.messages,
    ];

    const attemptTemperature =
      attempt === 1
        ? (genOpts.temperature ?? 0.35)
        : Math.min(0.9, (genOpts.temperature ?? 0.35) + 0.15 * (attempt - 1));

    const gen = await model.generate(messages, {
      ...genOpts,
      temperature: attemptTemperature,
    });

    if (!gen.ok) {
      attemptRecords.push({
        attempt,
        latencyMs: 0,
        outputPreview: "",
        outputLength: 0,
        findings: [],
        correctionHintApplied: correctionHint,
      });
      const totalMs = Date.now() - overallStart;
      recordEngineEvent({
        ts: new Date().toISOString(),
        modelId: model.id,
        outcome: "errored",
        attempts: attemptRecords.length,
        findings: [],
        totalLatencyMs: totalMs,
        error: gen.error,
      });
      return {
        ok: false,
        error: gen.error,
        modelId: model.id,
        totalLatencyMs: totalMs,
        attempts: attemptRecords,
      };
    }

    const validated = validateOutput({
      systemPrompt: systemForAttempt,
      userMessage: lastUserMessage,
      output: gen.result.text,
      evidenceWhitelist: input.evidenceWhitelist,
    });

    attemptRecords.push({
      attempt,
      latencyMs: gen.result.latencyMs,
      outputPreview: gen.result.text.slice(0, 180),
      outputLength: gen.result.text.length,
      findings: validated.findings,
      correctionHintApplied: correctionHint,
    });

    if (validated.ok) {
      const totalMs = Date.now() - overallStart;
      recordEngineEvent({
        ts: new Date().toISOString(),
        modelId: model.id,
        outcome: "accepted",
        attempts: attemptRecords.length,
        findings: Array.from(new Set(attemptRecords.flatMap((a) => a.findings))),
        totalLatencyMs: totalMs,
      });
      return {
        ok: true,
        text: gen.result.text,
        modelId: model.id,
        totalLatencyMs: totalMs,
        attempts: attemptRecords,
      };
    }

    correctionHint = buildCorrectionHint(validated);
  }

  const lastFindings = attemptRecords[attemptRecords.length - 1]?.findings ?? [];
  const totalMs = Date.now() - overallStart;
  recordEngineEvent({
    ts: new Date().toISOString(),
    modelId: model.id,
    outcome: "rejected",
    attempts: attemptRecords.length,
    findings: Array.from(new Set(attemptRecords.flatMap((a) => a.findings))),
    totalLatencyMs: totalMs,
    error: `validator_rejected_all_attempts · findings=${lastFindings.join("|")}`,
  });
  return {
    ok: false,
    error: `validator_rejected_all_attempts · findings=${lastFindings.join("|")}`,
    modelId: model.id,
    totalLatencyMs: totalMs,
    attempts: attemptRecords,
  };
}
