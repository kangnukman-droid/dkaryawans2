import { WORKPLACE_CANDIDATE_PATTERNS } from "../../shared/workplaceConstants.ts";
import { WORKPLACE_PROVISIONAL_CONFIG } from "../../shared/workplaceProvisionalConfig.ts";
import type {
  WorkplaceEngineEnvelope,
  WorkplacePatternOutput,
  WorkplaceReliabilityOutput,
  WorkplaceScoringOutput,
} from "../../shared/workplaceTypes.ts";
import { computeInputHash } from "../engines/utils.ts";

export const WORKPLACE_PATTERN_ENGINE_VERSION = "1.0.0";

export function runWorkplacePatternDetectionEngine(params: {
  assessmentId: string;
  scoring: WorkplaceScoringOutput;
  reliability: WorkplaceReliabilityOutput;
}): WorkplaceEngineEnvelope<WorkplacePatternOutput> {
  const { assessmentId, scoring, reliability } = params;
  const warnings: string[] = [];

  // Guardrail: Candidate patterns P01-P10 MUST remain disabled until trigger & overlap rules are approved (OD-WC-07, OD-WC-08)
  const suppressedReason = !WORKPLACE_PROVISIONAL_CONFIG.candidatePatternsEnabled
    ? "Deteksi pola (Candidate Patterns P01–P10) sengaja dinonaktifkan sampai aturan ambang pemicu dan prioritas tumpang-tindih disetujui (Open Decision OD-WC-07 & OD-WC-08)."
    : !reliability.gateDecision.allowPatternDetection
      ? "Reliability Gate membatasi deteksi pola karena bukti belum memadai atau masih parsial."
      : "";

  warnings.push(suppressedReason || "Tidak ada pola aktif.");

  return {
    assessmentId,
    assessmentVersion: scoring.questionnaireVersion,
    engine: "workplace_pattern_detection",
    engineVersion: WORKPLACE_PATTERN_ENGINE_VERSION,
    status: reliability.gateDecision.scope === "BLOCKED" ? "blocked" : "warning",
    inputHash: computeInputHash({
      dimensions: scoring.dimensions.map((d) => [d.dimension, d.meanScore, d.status]),
      candidatePatternsEnabled: WORKPLACE_PROVISIONAL_CONFIG.candidatePatternsEnabled,
      allowPatternDetection: reliability.gateDecision.allowPatternDetection,
    }),
    result: {
      candidatePatternsEnabled: false,
      triggeredPatterns: [],
      suppressedReason:
        suppressedReason ||
        "Tidak ada pola kandidat yang diaktifkan tanpa aturan pemicu resmi.",
      registeredCandidateCount: WORKPLACE_CANDIDATE_PATTERNS.length,
    },
    warnings,
    errors: [],
    processedAt: new Date().toISOString(),
  };
}
