import crypto from "node:crypto";
import type {
  WorkplaceReport,
  WorkplaceResponseItem,
} from "../../shared/workplaceTypes.ts";
import type { GeminiClientLike } from "../engines/interpretationEngine.ts";
import {
  WORKPLACE_INPUT_ENGINE_VERSION,
  runWorkplaceInputValidation,
} from "./inputValidationEngine.ts";
import {
  WORKPLACE_SCORING_ENGINE_VERSION,
  runWorkplaceScoringEngine,
} from "./scoringEngine.ts";
import {
  WORKPLACE_RELIABILITY_ENGINE_VERSION,
  runWorkplaceReliabilityEngine,
} from "./reliabilityEngine.ts";
import {
  WORKPLACE_PATTERN_ENGINE_VERSION,
  runWorkplacePatternDetectionEngine,
} from "./patternDetectionEngine.ts";
import {
  WORKPLACE_INTERPRETATION_ENGINE_VERSION,
  runWorkplaceInterpretationEngine,
} from "./interpretationEngine.ts";

export const WORKPLACE_ORCHESTRATOR_VERSION = "1.0.0";

export async function runWorkplaceOrchestrator(params: {
  assessmentId: string;
  userId: string;
  questionnaireVersion: string;
  responses: WorkplaceResponseItem[];
  ownershipVerified: boolean;
  reportVersion: number;
  idempotencyKey: string;
  geminiClient?: GeminiClientLike | null;
  aiConsentGranted?: boolean;
}): Promise<{
  blocked: boolean;
  blockReason: string | null;
  report: WorkplaceReport;
}> {
  const {
    assessmentId,
    userId,
    questionnaireVersion,
    responses,
    ownershipVerified,
    reportVersion,
    idempotencyKey,
    geminiClient,
    aiConsentGranted = true,
  } = params;

  const processingId = crypto.randomUUID();

  // 1. Input Validation
  const validation = runWorkplaceInputValidation({
    assessmentId,
    questionnaireVersion,
    responses,
  });

  // 2. Response & Scoring Engine
  const scoring = runWorkplaceScoringEngine({
    assessmentId,
    validation: validation.result,
  });

  // 3. Reliability Engine & Gate
  const reliability = runWorkplaceReliabilityEngine({
    assessmentId,
    validation: validation.result,
    scoring: scoring.result,
    ownershipVerified,
  });

  // 4. Pattern Detection Engine (strictly gated)
  const patterns = runWorkplacePatternDetectionEngine({
    assessmentId,
    scoring: scoring.result,
    reliability: reliability.result,
  });

  // 5. Interpretation Engine (strictly gated)
  const interpretation = await runWorkplaceInterpretationEngine({
    assessmentId,
    scoring: scoring.result,
    reliability: reliability.result,
    patterns: patterns.result,
    geminiClient,
    aiConsentGranted,
  });

  const blocked =
    !validation.result.valid || reliability.result.status === "INVALID_RESULT";
  const blockReason = blocked
    ? validation.errors[0] || reliability.errors[0] || "Validasi atau integritas gagal."
    : null;

  const report: WorkplaceReport = {
    id: crypto.randomUUID(),
    assessmentId,
    userId,
    reportVersion,
    idempotencyKey,
    processingId,
    createdAt: new Date().toISOString(),
    versions: {
      questionnaireVersion,
      scoringEngineVersion: WORKPLACE_SCORING_ENGINE_VERSION,
      reliabilityEngineVersion: WORKPLACE_RELIABILITY_ENGINE_VERSION,
      patternEngineVersion: WORKPLACE_PATTERN_ENGINE_VERSION,
      interpretationEngineVersion: WORKPLACE_INTERPRETATION_ENGINE_VERSION,
      orchestratorVersion: `${WORKPLACE_ORCHESTRATOR_VERSION} (input:${WORKPLACE_INPUT_ENGINE_VERSION})`,
    },
    validation,
    scoring,
    reliability,
    patterns,
    interpretation,
  };

  return { blocked, blockReason, report };
}
