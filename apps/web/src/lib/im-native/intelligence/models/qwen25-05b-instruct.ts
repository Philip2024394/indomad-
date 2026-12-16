// src/lib/im-native/intelligence/models/qwen25-05b-instruct.ts
//
// IM Generation Engine · Qwen2.5-0.5B-Instruct adapter (SERVER-ONLY).
// -------------------------------------------------------------------
// STATUS · REPLACEABLE COMPONENT.
//   · The IM engine is model-independent. Nothing outside this file assumes
//     Qwen, its tokenizer, or its size. Swapping in Phi-3.5, Granite-3.3,
//     SmolLM2, or a future IM-trained specialist is a new entry in
//     `model-registry.ts` — no engine change.
//   · This file is a VERBATIM PORT of the NEX adapter (same licence, same
//     repo id, same quantisation) because (a) Qwen 0.5B is the only
//     open-weight model NEX had evidence passed quality gate under the
//     production system prompt, and (b) IM has no reason to deviate before
//     running its own evaluation.
//
// Dependency gate:
//   · `@huggingface/transformers` v4.3.0 is NOT INSTALLED in IM yet.
//   · This file dynamic-imports it so TypeScript compiles today without
//     the package. At runtime, `load()` will return
//     { ok: false, error: "model_load_failed · Cannot find module '@huggingface/transformers'" }
//     until `pnpm add @huggingface/transformers@^4.3.0` is approved and run.
//
// Base weights:  Qwen2.5-0.5B-Instruct · Alibaba's Qwen team
// ONNX mirror:   onnx-community/Qwen2.5-0.5B-Instruct
// Licence:       Apache-2.0 · commercial use permitted
// Runtime:       @huggingface/transformers v4.3.0 · onnxruntime WASM backend
// Approx size:   500 MB quantised q4

import type {
  ImGenerationModel,
  ImChatMessage,
  ImModelGenerateOptions,
} from "./types";

const REPO_ID = "onnx-community/Qwen2.5-0.5B-Instruct";
const LOAD_TIMEOUT_MS = Number(process.env.IM_INPROCESS_LOAD_TIMEOUT_MS ?? "300000");

type Pipeline = (
  input: unknown,
  opts?: Record<string, unknown>,
) => Promise<Array<{ generated_text: unknown }>>;

interface HfTransformersModule {
  pipeline: (
    task: string,
    model: string,
    opts?: Record<string, unknown>,
  ) => Promise<Pipeline>;
  env: { allowRemoteModels: boolean; allowLocalModels: boolean };
}

let cachedPipeline: Pipeline | null = null;
let cachedLoad:
  | Promise<{ ok: true; loadMs: number } | { ok: false; error: string }>
  | null = null;

async function loadOnce(): Promise<
  { ok: true; loadMs: number } | { ok: false; error: string }
> {
  if (cachedLoad) return cachedLoad;
  cachedLoad = (async () => {
    const start = Date.now();
    try {
      const mod = (await import(
        /* webpackIgnore: true */ "@huggingface/transformers"
      )) as unknown as HfTransformersModule;
      mod.env.allowRemoteModels = true;
      mod.env.allowLocalModels = true;
      const timeout = new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error(`load_timeout_${LOAD_TIMEOUT_MS}ms`)),
          LOAD_TIMEOUT_MS,
        ),
      );
      cachedPipeline = await Promise.race([
        mod.pipeline("text-generation", REPO_ID, { dtype: "q4" }),
        timeout,
      ]);
      return { ok: true as const, loadMs: Date.now() - start };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      cachedLoad = null; // allow retry
      return { ok: false as const, error: msg.slice(0, 240) };
    }
  })();
  return cachedLoad;
}

export const qwen25_05b_instruct: ImGenerationModel = {
  id: "qwen2.5-0.5b-instruct",
  repositoryId: REPO_ID,
  runtime: "hf-transformers-v3",
  licence: {
    spdx: "Apache-2.0",
    commercialUsePermitted: true,
    verifiedAt: "2026-12-15",
    source: "hf.co/Qwen/Qwen2.5-0.5B-Instruct",
    notes:
      "Base weights are Apache-2.0 · ONNX mirror at onnx-community/Qwen2.5-0.5B-Instruct · NEX evidence of quality gate pass under production prompt (2026-09-24)",
  },
  provenance: {
    baseWeightsAuthor: "Alibaba's Qwen team",
    onnxConverter: "onnx-community",
    parameterCount: "0.5B",
    quantisation: "q4",
    approximateSizeMB: 500,
  },
  template: "chatml",

  async load() {
    return loadOnce();
  },

  async generate(messages: ImChatMessage[], opts: ImModelGenerateOptions = {}) {
    const loaded = await loadOnce();
    if (!loaded.ok) {
      return {
        ok: false as const,
        error: `model_load_failed · ${loaded.error}`,
      };
    }
    if (!cachedPipeline) {
      return { ok: false as const, error: "pipeline_missing_after_load" };
    }

    const start = Date.now();
    try {
      const raw = await cachedPipeline(messages, {
        max_new_tokens: opts.maxNewTokens ?? 400,
        temperature: opts.temperature ?? 0.35,
        top_p: opts.topP ?? 0.9,
        do_sample: true,
        return_full_text: false,
      });
      const first = Array.isArray(raw)
        ? raw[0]
        : (raw as { generated_text?: unknown });
      const gt = first?.generated_text;
      let text = "";
      if (typeof gt === "string") text = gt;
      else if (Array.isArray(gt)) {
        const last = gt[gt.length - 1] as { role?: string; content?: string };
        text = last?.content ?? "";
      }
      text = text.trim();
      const imEnd = text.indexOf("<|im_end|>");
      if (imEnd >= 0) text = text.slice(0, imEnd).trim();
      return {
        ok: true as const,
        result: { text, latencyMs: Date.now() - start },
      };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return {
        ok: false as const,
        error: `generation_failed · ${msg.slice(0, 200)}`,
      };
    }
  },
};
