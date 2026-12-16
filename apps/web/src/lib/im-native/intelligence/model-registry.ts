// src/lib/im-native/intelligence/model-registry.ts
//
// IM Generation Engine · Model registry + selection (SERVER-ONLY).
// ----------------------------------------------------------------
// Ported from NEX (model-registry.ts, PORTABLE). Shape kept identical so
// future specialist models (product, supplier, shipping, trade) plug in
// without engine changes.
//
// Every entry MUST pass the licence gate (commercialUsePermitted=true).
// Research-only models are refused at selection time.

import type { ImGenerationModel } from "./models/types";
import { qwen25_05b_instruct } from "./models/qwen25-05b-instruct";

export type ImModelRole =
  | "default" // baseline conversational IM assistant
  | "product" // reserved · specialist for product Q&A
  | "supplier" // reserved · specialist for factory / supplier intelligence
  | "shipping" // reserved · interpreter for deterministic shipping calcs
  | "trade"; // reserved · HS codes, incoterms, compliance

interface Registration {
  model: ImGenerationModel;
  priority: number;
  roles: readonly ImModelRole[];
}

const REGISTRY: readonly Registration[] = [
  {
    model: qwen25_05b_instruct,
    priority: 100,
    roles: ["default", "product", "supplier", "shipping", "trade"],
  },
  // Future specialist entries plug in here. Engine never changes.
];

export function selectModel(role: ImModelRole = "default"): ImGenerationModel | null {
  const candidates = REGISTRY.filter((r) => r.roles.includes(role))
    .filter((r) => r.model.licence.commercialUsePermitted === true)
    .sort((a, b) => b.priority - a.priority);
  return candidates[0]?.model ?? null;
}

export function listRegisteredModels(): readonly ImGenerationModel[] {
  return REGISTRY.map((r) => r.model);
}

export function findModelById(id: string): ImGenerationModel | null {
  return REGISTRY.find((r) => r.model.id === id)?.model ?? null;
}
