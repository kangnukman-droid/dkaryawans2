import {
  WORKPLACE_DIMENSIONS,
  WORKPLACE_OPTION_VALUES,
  WORKPLACE_QUESTIONS,
} from "../../shared/workplaceConstants.ts";
import { WORKPLACE_PROVISIONAL_CONFIG } from "../../shared/workplaceProvisionalConfig.ts";
import type {
  WorkplaceDimensionId,
  WorkplaceDimensionScore,
  WorkplaceDimensionStatus,
  WorkplaceEngineEnvelope,
  WorkplaceInputValidationOutput,
  WorkplaceQuestionDef,
  WorkplaceScoringOutput,
  WorkplaceSpecialState,
} from "../../shared/workplaceTypes.ts";
import { computeInputHash } from "../engines/utils.ts";

export const WORKPLACE_SCORING_ENGINE_VERSION = "1.0.0";

const DIMENSION_ORDER: WorkplaceDimensionId[] = ["W1", "W2", "W3", "W4", "W5", "W6"];

export function applyConfiguredPolarity(
  rawValue: number,
  polarity: WorkplaceQuestionDef["polarity"]
): number {
  if (polarity === "REVERSE") {
    return 5 - rawValue;
  }
  return rawValue;
}

export function runWorkplaceScoringEngine(params: {
  assessmentId: string;
  validation: WorkplaceInputValidationOutput;
  questionsOverride?: WorkplaceQuestionDef[];
}): WorkplaceEngineEnvelope<WorkplaceScoringOutput> {
  const { assessmentId, validation, questionsOverride } = params;
  const activeQuestions = questionsOverride ?? WORKPLACE_QUESTIONS;
  const warnings: string[] = [];
  const errors: string[] = [];

  if (!validation.valid) {
    const blockedMsg = "Scoring dihentikan karena validasi input gagal.";
    errors.push(blockedMsg);
    return {
      assessmentId,
      assessmentVersion: validation.assessmentVersion,
      engine: "workplace_scoring",
      engineVersion: WORKPLACE_SCORING_ENGINE_VERSION,
      status: "blocked",
      inputHash: computeInputHash(validation),
      result: {
        questionnaireVersion: validation.assessmentVersion,
        overallStatus: "NEEDS_REVIEW",
        overallCompletenessPct: 0,
        totalEligibleNumeric: 0,
        dimensions: [],
        provisionalConfigUsed: {
          minNumericPerDimension:
            WORKPLACE_PROVISIONAL_CONFIG.minNumericPerDimensionForDescriptiveMean,
          status: WORKPLACE_PROVISIONAL_CONFIG.configStatus,
        },
        warnings: [blockedMsg],
      },
      warnings,
      errors,
      processedAt: new Date().toISOString(),
    };
  }

  const dimensions: WorkplaceDimensionScore[] = [];
  let totalEligibleNumeric = 0;
  let totalActiveQuestions = 0;

  for (const dimId of DIMENSION_ORDER) {
    const dimMeta = WORKPLACE_DIMENSIONS[dimId];
    const dimQuestions = activeQuestions.filter((q) => q.dimension === dimId);
    totalActiveQuestions += dimQuestions.length;

    const specialCounts: Record<WorkplaceSpecialState, number> = {
      SKIPPED: 0,
      NOT_EXPERIENCED: 0,
      DONT_KNOW: 0,
      NOT_RELEVANT: 0,
      MISSING: 0,
      INVALID: 0,
    };

    const effectiveScores: number[] = [];
    const notes: string[] = [];

    for (const q of dimQuestions) {
      const resp = validation.normalizedResponses[q.id];
      if (!resp || (resp.option === null && resp.specialState === null)) {
        specialCounts.MISSING += 1;
        continue;
      }

      if (resp.option !== null) {
        const raw = WORKPLACE_OPTION_VALUES[resp.option];
        const effective = applyConfiguredPolarity(raw, q.polarity);
        effectiveScores.push(effective);
      } else if (resp.specialState) {
        specialCounts[resp.specialState] += 1;
      }
    }

    const eligibleNumericCount = effectiveScores.length;
    totalEligibleNumeric += eligibleNumericCount;

    const completenessPct =
      dimQuestions.length > 0
        ? Math.round((eligibleNumericCount / dimQuestions.length) * 1000) / 10
        : 0;

    // Missing & special states are NEVER converted to 0; excluded from denominator
    const minNumeric = WORKPLACE_PROVISIONAL_CONFIG.minNumericPerDimensionForDescriptiveMean;
    let meanScore: number | null = null;
    let status: WorkplaceDimensionStatus = "NOT_SCORABLE";

    if (eligibleNumericCount >= minNumeric) {
      const sum = effectiveScores.reduce((acc, s) => acc + s, 0);
      meanScore = Math.round((sum / eligibleNumericCount) * 100) / 100;
      status =
        eligibleNumericCount === dimQuestions.length
          ? "COMPLETE"
          : "PARTIALLY_COMPLETE";
      if (status === "PARTIALLY_COMPLETE") {
        notes.push(
          `Rata-rata dihitung dari ${eligibleNumericCount} dari ${dimQuestions.length} item numerik; respons non-numerik dikeluarkan dari pembagi.`
        );
      }
    } else {
      status = "NOT_SCORABLE";
      notes.push(
        "Tidak ada respons numerik yang memenuhi syarat pada dimensi ini; dimensi ditandai NOT_SCORABLE."
      );
    }

    dimensions.push({
      dimension: dimId,
      name: dimMeta.name,
      indonesianName: dimMeta.indonesianName,
      activeQuestions: dimQuestions.length,
      eligibleNumericCount,
      specialCounts,
      completenessPct,
      meanScore,
      status,
      notes,
    });
  }

  const overallCompletenessPct =
    totalActiveQuestions > 0
      ? Math.round((totalEligibleNumeric / totalActiveQuestions) * 1000) / 10
      : 0;

  const completeDims = dimensions.filter((d) => d.status === "COMPLETE").length;
  const scorableDims = dimensions.filter((d) => d.status !== "NOT_SCORABLE").length;

  let overallStatus: WorkplaceScoringOutput["overallStatus"] = "INCOMPLETE";
  if (completeDims === DIMENSION_ORDER.length) {
    overallStatus = "COMPLETE";
  } else if (scorableDims > 0) {
    overallStatus = "PARTIALLY_COMPLETED";
    warnings.push(
      `Sebagian dimensi berstatus parsial atau tidak dapat diskor (${completeDims}/6 dimensi penuh).`
    );
  } else {
    overallStatus = "INCOMPLETE";
    warnings.push("Belum ada dimensi yang memiliki respons numerik yang cukup.");
  }

  return {
    assessmentId,
    assessmentVersion: validation.assessmentVersion,
    engine: "workplace_scoring",
    engineVersion: WORKPLACE_SCORING_ENGINE_VERSION,
    status: warnings.length > 0 ? "warning" : "success",
    inputHash: computeInputHash({ validation, activeQuestions: activeQuestions.map((q) => [q.id, q.polarity]) }),
    result: {
      questionnaireVersion: validation.assessmentVersion,
      overallStatus,
      overallCompletenessPct,
      totalEligibleNumeric,
      dimensions,
      provisionalConfigUsed: {
        minNumericPerDimension:
          WORKPLACE_PROVISIONAL_CONFIG.minNumericPerDimensionForDescriptiveMean,
        status: WORKPLACE_PROVISIONAL_CONFIG.configStatus,
      },
      warnings,
    },
    warnings,
    errors,
    processedAt: new Date().toISOString(),
  };
}
