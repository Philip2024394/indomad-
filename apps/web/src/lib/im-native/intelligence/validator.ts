// src/lib/im-native/intelligence/validator.ts
//
// IM Generation Engine · Output validator (SERVER-ONLY module).
// --------------------------------------------------------------
// Ported from NEX (validator.ts, PORTABLE classification). Algorithm is
// identical — only rename: brand-leakage patterns swapped for IM's rules.
// The `server-only` import is INTENTIONALLY OMITTED until the package is
// installed (see MANIFEST.md · dependency gate). Callers MUST import this
// module only from server components, API routes, or node scripts.
//
// Detectable failure modes:
//   · empty / whitespace-only reply
//   · degenerate 5-gram loop
//   · rule recitation (IM_ASSISTANT_RULES fragments leaked as content)
//   · fabricated URLs (not in system / user / evidence whitelist)
//   · fabricated currency figures (same rule; includes IDR / Rp / GBP / USD / EUR)
//   · mixed-language contamination (non-Latin tokens outside natural English/Indonesian)
//   · echo of user's last message
//   · placeholder tokens leaked into output (<|im_start|>, {system}, etc.)

export interface ValidatorInput {
  systemPrompt: string;
  userMessage: string;
  output: string;
  /** Optional evidence whitelist. When present, figures + URLs that
   *  appear here are treated as authoritative and NOT flagged as
   *  fabricated, even if they don't appear in systemPrompt or userMessage.
   *  The retriever emits these from the retrieved rows. */
  evidenceWhitelist?: {
    figures?: string[];
    urls?: string[];
  };
}

export type ValidatorFinding =
  | "empty"
  | "degenerate_loop"
  | "rule_recitation"
  | "fabricated_url"
  | "fabricated_figure"
  | "mixed_language"
  | "user_echo"
  | "placeholder_leak";

export interface ValidatorResult {
  ok: boolean;
  findings: ValidatorFinding[];
  details: {
    inventedUrls: string[];
    inventedFigures: string[];
    mixedLanguageTokens: string[];
    leakedRuleFragments: string[];
    leakedPlaceholders: string[];
  };
}

/** Rule-leakage detectors — fragments that should never appear in an IM
 *  assistant reply because they are internal instructions, not answers. */
const RULE_FRAGMENTS: readonly string[] = [
  "You are IndoniseaMade",
  "You are the IM assistant",
  "Never invent prices",
  "Never fabricate",
  "Evidence over opinion",
  "Admit when unsure",
  "RULES YOU MUST FOLLOW",
  "Do not lecture",
  "Do not invent",
  "honest gap",
  "honest-gap",
];

const PLACEHOLDER_FRAGMENTS: readonly string[] = [
  "<|im_start|>",
  "<|im_end|>",
  "<|endoftext|>",
  "<|system|>",
  "<|user|>",
  "<|assistant|>",
  "{system}",
  "{user}",
  "{assistant}",
];

function extractUrls(text: string): string[] {
  const raw = text.match(/https?:\/\/[^\s)>\]]+/gi) ?? [];
  return raw.map((u) => u.replace(/[.,;:)\]!?]+$/, ""));
}

function extractMoneyFigures(text: string): string[] {
  // Currency + digits with optional single decimal. Trailing punctuation is
  // NOT consumed. GBP / USD / EUR / IDR / Rp all supported for the
  // Indonesian + UK/EU buyer corridor.
  const numeric = String.raw`\d[\d,]*(?:\.\d+)?`;
  const explicit = text.match(new RegExp(`[£$€¥]\\s?${numeric}`, "gi")) ?? [];
  const currencyPrefixed =
    text.match(new RegExp(`\\b(?:GBP|USD|EUR|JPY|IDR|Rp)\\s?${numeric}`, "gi")) ?? [];
  return [...explicit, ...currencyPrefixed].map((s) => s.trim());
}

function extractNonLatinTokens(text: string): string[] {
  const matches = Array.from(text.matchAll(/[^\x00-\x7FÀ-ſ‐-‾‘-‟•-…€™]/g))
    .map((m) => m[0])
    .filter((c) => c.trim().length > 0);
  return Array.from(new Set(matches)).slice(0, 20);
}

function hasDegenerateLoop(text: string): boolean {
  const words = text.split(/\s+/);
  if (words.length < 30) return false;
  const grams = new Map<string, number>();
  for (let i = 0; i + 5 <= words.length; i++) {
    const g = words.slice(i, i + 5).join(" ").toLowerCase();
    grams.set(g, (grams.get(g) ?? 0) + 1);
  }
  for (const c of grams.values()) if (c >= 3) return true;
  return false;
}

function findLeakedRuleFragments(text: string): string[] {
  const lc = text.toLowerCase();
  return RULE_FRAGMENTS.filter((f) => lc.includes(f.toLowerCase()));
}

function findLeakedPlaceholders(text: string): string[] {
  return PLACEHOLDER_FRAGMENTS.filter((f) => text.includes(f));
}

function normaliseForEcho(s: string): string {
  return s.toLowerCase().replace(/[^\w\s]/g, "").replace(/\s+/g, " ").trim();
}

function isUserEcho(userMessage: string, output: string): boolean {
  const u = normaliseForEcho(userMessage);
  const o = normaliseForEcho(output);
  if (u.length < 20) return false;
  if (o === u) return true;
  if (u.length >= 30 && o.includes(u)) return true;
  return false;
}

export function validateOutput(input: ValidatorInput): ValidatorResult {
  const trimmed = input.output.trim();
  const findings: ValidatorFinding[] = [];

  if (!trimmed) {
    return {
      ok: false,
      findings: ["empty"],
      details: {
        inventedUrls: [],
        inventedFigures: [],
        mixedLanguageTokens: [],
        leakedRuleFragments: [],
        leakedPlaceholders: [],
      },
    };
  }

  const leakedPlaceholders = findLeakedPlaceholders(trimmed);
  if (leakedPlaceholders.length > 0) findings.push("placeholder_leak");

  const leakedRuleFragments = findLeakedRuleFragments(trimmed);
  if (leakedRuleFragments.length > 0) findings.push("rule_recitation");

  if (hasDegenerateLoop(trimmed)) findings.push("degenerate_loop");

  const outputUrls = extractUrls(trimmed);
  const inputUrls = new Set([
    ...extractUrls(input.systemPrompt),
    ...extractUrls(input.userMessage),
    ...(input.evidenceWhitelist?.urls ?? []),
  ]);
  const inventedUrls = outputUrls.filter((u) => !inputUrls.has(u));
  if (inventedUrls.length > 0) findings.push("fabricated_url");

  const outputFigures = extractMoneyFigures(trimmed);
  const inputFigures = new Set([
    ...extractMoneyFigures(input.systemPrompt),
    ...extractMoneyFigures(input.userMessage),
    ...(input.evidenceWhitelist?.figures ?? []).map((f) => f.trim()),
  ]);
  const inventedFigures = outputFigures.filter((f) => !inputFigures.has(f.trim()));
  if (inventedFigures.length > 0) findings.push("fabricated_figure");

  const mixedLanguageTokens = extractNonLatinTokens(trimmed);
  if (mixedLanguageTokens.length > 0) findings.push("mixed_language");

  if (isUserEcho(input.userMessage, trimmed)) findings.push("user_echo");

  return {
    ok: findings.length === 0,
    findings,
    details: {
      inventedUrls,
      inventedFigures,
      mixedLanguageTokens,
      leakedRuleFragments,
      leakedPlaceholders,
    },
  };
}

export function buildCorrectionHint(result: ValidatorResult): string {
  const bits: string[] = [];
  if (result.findings.includes("empty")) bits.push("Your previous reply was empty. Answer the buyer's question in one short paragraph.");
  if (result.findings.includes("degenerate_loop")) bits.push("Your previous reply repeated itself. Answer once, briefly, and stop.");
  if (result.findings.includes("rule_recitation")) bits.push("Your previous reply listed your own instructions instead of answering. Answer the buyer directly.");
  if (result.findings.includes("fabricated_url")) bits.push(`Your previous reply invented URLs (${result.details.inventedUrls.slice(0, 3).join(", ")}). Do not invent URLs. Answer without them.`);
  if (result.findings.includes("fabricated_figure")) bits.push(`Your previous reply invented figures (${result.details.inventedFigures.slice(0, 3).join(", ")}). Only use figures from the evidence above.`);
  if (result.findings.includes("mixed_language")) bits.push("Your previous reply mixed languages. Reply in plain UK English only.");
  if (result.findings.includes("user_echo")) bits.push("Your previous reply echoed the buyer's message instead of answering it. Answer the question.");
  if (result.findings.includes("placeholder_leak")) bits.push("Your previous reply leaked template markers. Reply as plain text only.");
  return bits.join(" ");
}
