// src/lib/im-native/intelligence/telemetry.ts
//
// IM Generation Engine · in-process telemetry ring buffer (SERVER-ONLY).
// ---------------------------------------------------------------------
// Ported from NEX (telemetry.ts, PORTABLE). Env var renamed. Pattern is
// a small, bounded, in-memory record of the last N engine invocations
// for engineering diagnostics. Never exposed to end users.

import type { ValidatorFinding } from "./validator";

export interface EngineTelemetryEvent {
  ts: string;
  modelId: string | null;
  outcome: "accepted" | "rejected" | "errored";
  attempts: number;
  findings: ValidatorFinding[];
  totalLatencyMs: number;
  error?: string;
}

const CAPACITY = Number(process.env.IM_ENGINE_TELEMETRY_CAPACITY ?? "100");

const ring: EngineTelemetryEvent[] = [];
let cursor = 0;
let recorded = 0;

export function recordEngineEvent(event: EngineTelemetryEvent): void {
  ring[cursor] = event;
  cursor = (cursor + 1) % CAPACITY;
  recorded++;
}

export function getEngineTelemetry(limit = CAPACITY): {
  totalRecorded: number;
  capacity: number;
  events: EngineTelemetryEvent[];
} {
  const events: EngineTelemetryEvent[] = [];
  const size = Math.min(recorded, CAPACITY);
  for (let i = 0; i < size; i++) {
    const idx = recorded < CAPACITY ? i : (cursor + i) % CAPACITY;
    const e = ring[idx];
    if (e) events.push(e);
  }
  return {
    totalRecorded: recorded,
    capacity: CAPACITY,
    events: events.slice(-limit),
  };
}

export function summarizeEngineTelemetry(): {
  totalRecorded: number;
  buffered: number;
  accepted: number;
  rejected: number;
  errored: number;
  meanLatencyMs: number;
  meanAttempts: number;
  findingCounts: Record<string, number>;
} {
  const { events } = getEngineTelemetry();
  if (events.length === 0) {
    return {
      totalRecorded: recorded,
      buffered: 0,
      accepted: 0,
      rejected: 0,
      errored: 0,
      meanLatencyMs: 0,
      meanAttempts: 0,
      findingCounts: {},
    };
  }
  const accepted = events.filter((e) => e.outcome === "accepted").length;
  const rejected = events.filter((e) => e.outcome === "rejected").length;
  const errored = events.filter((e) => e.outcome === "errored").length;
  const meanLatencyMs = Math.round(events.reduce((a, e) => a + e.totalLatencyMs, 0) / events.length);
  const meanAttempts = events.reduce((a, e) => a + e.attempts, 0) / events.length;
  const findingCounts: Record<string, number> = {};
  for (const e of events) for (const f of e.findings) findingCounts[f] = (findingCounts[f] ?? 0) + 1;
  return {
    totalRecorded: recorded,
    buffered: events.length,
    accepted,
    rejected,
    errored,
    meanLatencyMs,
    meanAttempts,
    findingCounts,
  };
}

export function resetEngineTelemetry(): void {
  ring.length = 0;
  cursor = 0;
  recorded = 0;
}
