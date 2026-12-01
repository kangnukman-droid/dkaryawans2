import type { AiCallTelemetry } from "../../shared/types.ts";
import type { GeminiClientLike } from "../engines/interpretationEngine.ts";

export const GEMINI_INTERPRETATION_MODEL_ID = "gemini-4-hydrogen";
export const DEFAULT_AI_TIMEOUT_MS = 12_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function classifyAiError(err: unknown): string {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  if (msg.includes("timeout")) return "AI_TIMEOUT";
  if (msg.includes("json") || msg.includes("unexpected token")) return "AI_MALFORMED_JSON";
  if (msg.includes("guardrail")) return "AI_GUARDRAIL_VIOLATION";
  if (msg.includes("kosong") || msg.includes("empty")) return "AI_EMPTY_RESPONSE";
  if (msg.includes("quota") || msg.includes("429")) return "AI_RATE_LIMIT";
  return "AI_VALIDATION_OR_PROVIDER_ERROR";
}

export async function executeGuardedGeminiCall<T>(params: {
  client: GeminiClientLike | null;
  promptPayload: string;
  promptVersion: string;
  aiConsentGranted?: boolean;
  timeoutMs?: number;
  maxRetries?: number;
  validate: (parsedJson: unknown) => T;
}): Promise<
  | { ok: true; data: T; telemetry: AiCallTelemetry }
  | { ok: false; errorReason: string; telemetry: AiCallTelemetry }
> {
  const {
    client,
    promptPayload,
    promptVersion,
    aiConsentGranted = true,
    timeoutMs = DEFAULT_AI_TIMEOUT_MS,
    maxRetries = 1,
    validate,
  } = params;

  const startedAt = Date.now();
  const attemptedAt = new Date().toISOString();

  if (!aiConsentGranted) {
    return {
      ok: false,
      errorReason:
        "Interpretasi AI memerlukan persetujuan eksplisit AI_INTERPRETATION (saat ini tidak aktif); menampilkan ringkasan deterministik.",
      telemetry: {
        provider: "NONE",
        modelId: null,
        promptVersion,
        status: "SKIPPED_NO_CONSENT",
        errorCode: "NO_AI_CONSENT",
        durationMs: Date.now() - startedAt,
        attemptedAt,
      },
    };
  }

  if (!client) {
    return {
      ok: false,
      errorReason: "GEMINI_API_KEY tidak tersedia di server; menampilkan ringkasan deterministik.",
      telemetry: {
        provider: "NONE",
        modelId: null,
        promptVersion,
        status: "SKIPPED_NO_KEY",
        errorCode: "NO_API_KEY",
        durationMs: Date.now() - startedAt,
        attemptedAt,
      },
    };
  }

  let lastError: unknown = new Error("Gagal memproses AI.");
  const maxAttempts = Math.max(1, maxRetries + 1);

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    let timer: ReturnType<typeof setTimeout> | null = null;
    try {
      const rawText = await Promise.race<string | undefined>([
        client.generateInterpretation(promptPayload),
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => reject(new Error("AI request timeout")), timeoutMs);
        }),
      ]);
      if (timer) clearTimeout(timer);

      if (!rawText || rawText.trim().length === 0) {
        throw new Error("Respons AI kosong.");
      }

      const parsedJson = JSON.parse(rawText);
      const validated = validate(parsedJson);

      return {
        ok: true,
        data: validated,
        telemetry: {
          provider: "GEMINI",
          modelId: GEMINI_INTERPRETATION_MODEL_ID,
          promptVersion,
          status: "SUCCESS",
          errorCode: null,
          durationMs: Date.now() - startedAt,
          attemptedAt,
        },
      };
    } catch (err) {
      if (timer) clearTimeout(timer);
      lastError = err;
      const code = classifyAiError(err);
      // Do not retry guardrail violations
      if (code === "AI_GUARDRAIL_VIOLATION") {
        break;
      }
      if (attempt < maxAttempts - 1) {
        await sleep(150);
      }
    }
  }

  const errorReason =
    lastError instanceof Error ? lastError.message : "Gagal memvalidasi output AI.";
  return {
    ok: false,
    errorReason,
    telemetry: {
      provider: "GEMINI",
      modelId: GEMINI_INTERPRETATION_MODEL_ID,
      promptVersion,
      status: "FALLBACK",
      errorCode: classifyAiError(lastError),
      durationMs: Date.now() - startedAt,
      attemptedAt,
    },
  };
}
