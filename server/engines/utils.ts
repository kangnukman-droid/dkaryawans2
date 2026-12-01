import crypto from "node:crypto";
import type { EngineEnvelope } from "../../shared/types.ts";

export function computeInputHash(payload: unknown): string {
  const canonical = JSON.stringify(sortKeysDeep(payload));
  return crypto.createHash("sha256").update(canonical).digest("hex").slice(0, 16);
}

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value !== null && typeof value === "object") {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortKeysDeep((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

export function createEnvelope<T>(params: {
  assessmentId: string;
  engine: string;
  engineVersion: string;
  status: EngineEnvelope<T>["status"];
  inputForHash: unknown;
  output: T;
  warnings?: string[];
  errors?: string[];
}): EngineEnvelope<T> {
  return {
    assessmentId: params.assessmentId,
    engine: params.engine,
    engineVersion: params.engineVersion,
    status: params.status,
    inputHash: computeInputHash(params.inputForHash),
    output: params.output,
    warnings: params.warnings ?? [],
    errors: params.errors ?? [],
    executedAt: new Date().toISOString(),
  };
}
