import { WORKPLACE_QUESTIONNAIRE_VERSION } from "../../shared/workplaceConstants.ts";
import { WORKPLACE_PROVISIONAL_CONFIG } from "../../shared/workplaceProvisionalConfig.ts";
import type {
  WorkplaceEngineEnvelope,
  WorkplaceInputValidationOutput,
  WorkplaceReliabilityOutput,
  WorkplaceReliabilityStatus,
  WorkplaceScoringOutput,
} from "../../shared/workplaceTypes.ts";
import { computeInputHash } from "../engines/utils.ts";

export const WORKPLACE_RELIABILITY_ENGINE_VERSION = "1.0.0";

export function runWorkplaceReliabilityEngine(params: {
  assessmentId: string;
  validation: WorkplaceInputValidationOutput;
  scoring: WorkplaceScoringOutput;
  ownershipVerified: boolean;
}): WorkplaceEngineEnvelope<WorkplaceReliabilityOutput> {
  const { assessmentId, validation, scoring, ownershipVerified } = params;
  const limitations: string[] = [];
  const warnings: string[] = [];

  // R1: Response Completeness
  const scorableDims = scoring.dimensions.filter((d) => d.status !== "NOT_SCORABLE").length;
  const completeDims = scoring.dimensions.filter((d) => d.status === "COMPLETE").length;
  const r1Status =
    scoring.totalEligibleNumeric === 0
      ? "INSUFFICIENT"
      : completeDims === 6
        ? "FULL_COVERAGE"
        : "PARTIAL_COVERAGE";

  // R2: Data Integrity
  const integrityOk =
    ownershipVerified &&
    validation.valid &&
    validation.assessmentVersion === WORKPLACE_QUESTIONNAIRE_VERSION;
  const r2Status = integrityOk ? "VERIFIED" : "FAILED";

  // R3: Assessment Consistency (structural consistency only, not psychometric alpha)
  const r3Status = validation.valid ? "STRUCTURALLY_CONSISTENT" : "INCONSISTENT";

  // R4: Measurement Validity — explicitly NOT_ESTABLISHED until empirical pilot
  const r4Detail =
    "Instrumen 24 item dan 6 dimensi masih berstatus draft desain; validasi psikometrik (konten, konstruk, kriteria) belum dilakukan.";
  limitations.push(r4Detail);

  // R5: Result Stability
  const r5Status =
    completeDims === 6
      ? "REPRODUCIBLE_DETERMINISTIC"
      : "SENSITIVE_TO_PARTIAL_RESPONSES";
  if (completeDims < 6 && scorableDims > 0) {
    limitations.push(
      `Hanya ${completeDims} dari 6 dimensi yang memiliki seluruh 4 jawaban numerik; dimensi parsial lebih sensitif terhadap item yang dilewati.`
    );
  }

  // R6: Interpretation Confidence & Reliability Gate
  let status: WorkplaceReliabilityStatus = "INSUFFICIENT_EVIDENCE";
  let gateScope: WorkplaceReliabilityOutput["gateDecision"]["scope"] = "BLOCKED";
  let allowScoringDisplay = false;
  let allowPatternDetection = false;
  let allowInterpretation = false;
  let gateReason = "";

  if (!integrityOk) {
    status = "INVALID_RESULT";
    gateScope = "BLOCKED";
    allowScoringDisplay = false;
    allowPatternDetection = false;
    allowInterpretation = false;
    gateReason = "Integritas data, versi kuesioner, atau kepemilikan sesi tidak valid.";
    limitations.push(gateReason);
  } else if (scorableDims === 0 || scoring.totalEligibleNumeric < 3) {
    status = "INSUFFICIENT_EVIDENCE";
    gateScope = "DESCRIPTIVE_ONLY";
    allowScoringDisplay = true;
    allowPatternDetection = false;
    allowInterpretation = false;
    gateReason =
      "Jumlah jawaban numerik belum memadai untuk menyusun interpretasi; hanya ringkasan kelengkapan deskriptif yang ditampilkan.";
    limitations.push(gateReason);
  } else if (completeDims >= WORKPLACE_PROVISIONAL_CONFIG.minDimensionsWithFullNumericForQualified && scorableDims === 6) {
    status = "QUALIFIED_INTERPRETATION";
    gateScope = "QUALIFIED_INTERPRETATION";
    allowScoringDisplay = true;
    allowPatternDetection = WORKPLACE_PROVISIONAL_CONFIG.candidatePatternsEnabled;
    allowInterpretation = true;
    gateReason =
      "Kelengkapan respons memadai untuk interpretasi terkualifikasi dalam batas instrumen draft (belum tervalidasi psikometrik).";
  } else {
    status = "DESCRIPTIVE_RESULT";
    gateScope = "DESCRIPTIVE_ONLY";
    allowScoringDisplay = true;
    allowPatternDetection = false;
    allowInterpretation = true;
    gateReason =
      "Sebagian dimensi masih parsial atau belum dapat diskor; hasil dibatasi pada deskripsi pengalaman yang dilaporkan tanpa kesimpulan luas.";
    limitations.push(gateReason);
  }

  if (status !== "QUALIFIED_INTERPRETATION") {
    warnings.push(gateReason);
  }

  return {
    assessmentId,
    assessmentVersion: validation.assessmentVersion,
    engine: "workplace_reliability",
    engineVersion: WORKPLACE_RELIABILITY_ENGINE_VERSION,
    status: status === "INVALID_RESULT" ? "blocked" : warnings.length > 0 ? "warning" : "success",
    inputHash: computeInputHash({ validationValid: validation.valid, scoring, ownershipVerified }),
    result: {
      status,
      gateDecision: {
        allowScoringDisplay,
        allowPatternDetection,
        allowInterpretation,
        scope: gateScope,
        reason: gateReason,
      },
      components: {
        r1ResponseCompleteness: {
          status: r1Status,
          detail: `${scoring.totalEligibleNumeric} dari 24 item memiliki respons numerik (${scoring.overallCompletenessPct}%).`,
        },
        r2DataIntegrity: {
          status: r2Status,
          detail: integrityOk
            ? "Kepemilikan sesi, versi instrumen, ID pertanyaan, dan polaritas terverifikasi."
            : "Terdapat pelanggaran integritas data atau kepemilikan.",
        },
        r3AssessmentConsistency: {
          status: r3Status,
          detail: "Konsistensi struktur dan metadata respons (bukan koefisien reliabilitas psikometrik).",
        },
        r4MeasurementValidity: {
          status: "NOT_ESTABLISHED",
          detail: r4Detail,
        },
        r5ResultStability: {
          status: r5Status,
          detail: "Perhitungan deterministik dapat direproduksi identik dari respons yang sama.",
        },
        r6InterpretationConfidence: {
          status,
          detail: gateReason,
        },
      },
      limitations: Array.from(new Set(limitations)),
    },
    warnings,
    errors: status === "INVALID_RESULT" ? [gateReason] : [],
    processedAt: new Date().toISOString(),
  };
}
