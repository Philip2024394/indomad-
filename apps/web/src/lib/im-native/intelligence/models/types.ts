// src/lib/im-native/intelligence/models/types.ts
//
// IM Generation Engine · Model contract (SERVER-ONLY module).
// -----------------------------------------------------------
// Ported from NEX (models/types.ts, PORTABLE). Types renamed to IM prefix.
// The engine (generation-engine.ts) treats models as replaceable behind
// this shape, so swapping Qwen2.5-0.5B for Phi-3.5, Granite, or a future
// IM-trained specialist model is a registry change, not an engine rewrite.

export type ImModelRuntime = "xenova-v2" | "hf-transformers-v3";

export type ImModelLicence = {
  spdx: string;                    // e.g. "Apache-2.0", "MIT"
  commercialUsePermitted: boolean; // hard boolean · false = production blocker
  verifiedAt: string;              // ISO date the licence was inspected
  source: string;                  // e.g. "hf.co/Qwen/Qwen2.5-0.5B-Instruct (2026-12-15)"
  notes?: string;
};

export type ImModelProvenance = {
  baseWeightsAuthor: string;       // e.g. "Alibaba's Qwen team"
  onnxConverter: string;           // e.g. "onnx-community"
  parameterCount: string;          // "0.5B", "1.5B"
  quantisation: string;            // "q4", "int4", "fp16"
  approximateSizeMB: number;
};

export type ImChatRole = "system" | "user" | "assistant";
export type ImChatMessage = { role: ImChatRole; content: string };

export type ImModelGenerateOptions = {
  maxNewTokens?: number;
  temperature?: number;
  topP?: number;
};

export type ImModelGenerateResult = {
  text: string;
  latencyMs: number;
};

export interface ImGenerationModel {
  readonly id: string;
  readonly repositoryId: string;
  readonly runtime: ImModelRuntime;
  readonly licence: ImModelLicence;
  readonly provenance: ImModelProvenance;
  readonly template: "chatml" | "phi3" | "smollm" | "granite" | "llama3";

  load(): Promise<{ ok: true; loadMs: number } | { ok: false; error: string }>;

  generate(
    messages: ImChatMessage[],
    opts?: ImModelGenerateOptions,
  ): Promise<{ ok: true; result: ImModelGenerateResult } | { ok: false; error: string }>;
}
