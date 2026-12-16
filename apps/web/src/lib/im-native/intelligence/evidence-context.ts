// src/lib/im-native/intelligence/evidence-context.ts
//
// IM Native Intelligence · Format an EvidenceBundle into the structured
// prompt block the model sees. Deterministic · same bundle → same string.
// ------------------------------------------------------------------------
// Ported from NEX (evidence-context.ts, PORTABLE).
// Renames:
//   NEX_KNOWLEDGE → IM_EVIDENCE
//   "business owner" → "listing's seller / IndoniseaMade HQ"
// The `server-only` import is intentionally omitted (package not installed
// in IM yet); the module is still practically server-only — nothing imports
// it from client components.
//
// The formatting deliberately separates:
//   · IM_EVIDENCE       — retrieved from authoritative IM data (with provenance)
//   · KNOWN_LIMITATIONS — categories the bundle deliberately did NOT retrieve
//   · RESPONSE_RULES    — explicit constraints for the model
//
// The model MUST answer only from IM_EVIDENCE. Anything factual that
// isn't in IM_EVIDENCE must either be omitted or explicitly framed as
// "I don't have that information" — enforced downstream by the validator
// (fabricated_figure / fabricated_url checks whitelist evidence tokens).

import type { EvidenceBundle, EvidenceItem } from "./product-evidence-retriever";

export function formatEvidenceForPrompt(bundle: EvidenceBundle): string {
  if (bundle.items.length === 0) {
    return [
      "IM_EVIDENCE:",
      "  (no matching authoritative IndoniseaMade data found)",
      "",
      "RESPONSE_RULES:",
      "- You have no verified information to answer this question from.",
      "- Do not guess. Do not invent facts, prices, lead times, MOQs, or availability.",
      "- Reply with a short honest acknowledgement · say the listing's seller or IndoniseaMade HQ will need to confirm this directly.",
      "- Do not fabricate URLs, prices, or order / shipping state.",
    ].join("\n");
  }

  const lines: string[] = [
    "IM_EVIDENCE (retrieved from IndoniseaMade's authoritative listing data):",
  ];
  for (const item of bundle.items) {
    lines.push("");
    lines.push(`[${item.id}] source=${item.provenance} · updated_at=${shortDate(item.updated_at)}`);
    lines.push(`Title: ${item.title}`);
    lines.push(`Content: ${item.content}`);
  }
  lines.push("");
  lines.push("RESPONSE_RULES:");
  lines.push("- Answer the buyer's question using ONLY the IM_EVIDENCE above.");
  lines.push("- If IM_EVIDENCE contains a price, an MOQ, a lead time, or a specification, use it verbatim.");
  lines.push("- If the buyer asks about something IM_EVIDENCE does not cover, say honestly that the listing's seller or IndoniseaMade HQ will need to confirm.");
  lines.push("- Never invent prices, URLs, dates, shipping figures, or marketplace policies.");
  lines.push("- Never claim to have taken an action (quote, order, payment, shipment, refund) — you can only answer questions.");
  lines.push("- Deterministic calculations (CBM, cartons, freight, duty) are NOT your job · if the buyer asks for a number that requires calculation, say it must be produced by the deterministic shipping service, not estimated by you.");
  lines.push("- Keep the reply short · one paragraph · plain UK English.");
  return lines.join("\n");
}

function shortDate(iso: string): string {
  try {
    return new Date(iso).toISOString().slice(0, 10);
  } catch {
    return "?";
  }
}

/** Convenience: itemize evidence for the audit log · gives ops a
 *  human-readable record of what the model was allowed to see. */
export function evidenceSummary(bundle: EvidenceBundle): {
  item_ids: string[];
  provenances: string[];
  figures: string[];
  urls: string[];
} {
  const item_ids = bundle.items.map((i) => i.id);
  const provenances = Array.from(new Set(bundle.items.map((i) => i.provenance)));
  const figures = Array.from(new Set(bundle.items.flatMap((i) => i.figures)));
  const urls = Array.from(new Set(bundle.items.flatMap((i) => i.urls)));
  return { item_ids, provenances, figures, urls };
}

export type { EvidenceItem };
