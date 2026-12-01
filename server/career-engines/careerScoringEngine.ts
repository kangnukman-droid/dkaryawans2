import {
  CAREER_DIMENSIONS,
  CAREER_OPTION_VALUES,
  CAREER_V2_QUESTION_SLOTS,
  LEGACY_CAREER_V1_DIMENSIONS,
  LEGACY_CAREER_V1_QUESTIONS,
} from "../../shared/careerConstants.ts";
import { CAREER_PROVISIONAL_CONFIG } from "../../shared/careerProvisionalConfig.ts";
import type {
  CareerDimensionId,
  CareerDimensionScore,
  CareerQuestionSlotDef,
  CareerResponseItem,
  CareerScoringOutput,
  CareerSpecialState,
} from "../../shared/careerTypes.ts";

export const CAREER_SCORING_VERSION = "2.0.0";

const V2_DIM_ORDER: CareerDimensionId[] = ["C1", "C2", "C3", "C4", "C5", "C6"];
const LEGACY_V1_DIM_ORDER: Array<"C1" | "C2" | "C3" | "C4"> = ["C1", "C2", "C3", "C4"];

function createEmptySpecialCounts(): Record<CareerSpecialState, number> {
  return {
    SKIPPED: 0,
    DONT_KNOW: 0,
    NOT_RELEVANT: 0,
    NOT_THINKING_ABOUT_YET: 0,
  };
}

export interface CareerScoringResult {
  invalid: boolean;
  validationErrors: string[];
  scoring: CareerScoringOutput;
}

export function runCareerScoringEngine(params: {
  questionnaireVersion: string;
  responses: CareerResponseItem[];
  approvedQuestionsOverride?: CareerQuestionSlotDef[];
}): CareerScoringResult {
  const { questionnaireVersion, responses, approvedQuestionsOverride } = params;
  const warnings: string[] = [];
  const validationErrors: string[] = [];

  const isLegacyV1 =
    questionnaireVersion === CAREER_PROVISIONAL_CONFIG.legacyQuestionnaireVersion;
  const isV2 =
    questionnaireVersion === CAREER_PROVISIONAL_CONFIG.currentQuestionnaireVersion;

  if (!isLegacyV1 && !isV2) {
    validationErrors.push(
      `Versi kuesioner Career Check tidak dikenali (${questionnaireVersion}).`
    );
  }

  const activeSlots = isLegacyV1
    ? LEGACY_CAREER_V1_QUESTIONS.map((q) => ({
        id: q.id,
        dimension: q.dimension as CareerDimensionId,
      }))
    : (approvedQuestionsOverride ?? CAREER_V2_QUESTION_SLOTS).map((q) => ({
        id: q.id,
        dimension: q.dimension,
      }));

  const validQuestionIds = new Set(activeSlots.map((q) => q.id));
  const seen = new Set<string>();
  const responseMap = new Map<string, CareerResponseItem>();

  for (const item of responses) {
    if (!validQuestionIds.has(item.questionId)) {
      validationErrors.push(`ID pertanyaan Career Check tidak dikenal (${item.questionId}).`);
      continue;
    }
    if (seen.has(item.questionId)) {
      validationErrors.push(`Respons duplikat untuk pertanyaan ${item.questionId}.`);
      continue;
    }
    if (item.option !== null && item.specialState !== null) {
      validationErrors.push(
        `Respons konflik pada ${item.questionId}: tidak boleh memiliki opsi numerik dan specialState sekaligus.`
      );
      continue;
    }
    seen.add(item.questionId);
    responseMap.set(item.questionId, item);
  }

  const dimOrder: CareerDimensionId[] = isLegacyV1 ? LEGACY_V1_DIM_ORDER : V2_DIM_ORDER;
  const dimensions: CareerDimensionScore[] = [];
  let totalEligibleNumeric = 0;

  for (const dimId of dimOrder) {
    const dimMeta = isLegacyV1
      ? LEGACY_CAREER_V1_DIMENSIONS[dimId as "C1" | "C2" | "C3" | "C4"]
      : CAREER_DIMENSIONS[dimId];
    const dimQuestions = activeSlots.filter((q) => q.dimension === dimId);
    const numericValues: number[] = [];
    const specialStateCounts = createEmptySpecialCounts();

    for (const q of dimQuestions) {
      const rec = responseMap.get(q.id);
      if (!rec) continue;

      if (rec.specialState) {
        specialStateCounts[rec.specialState] =
          (specialStateCounts[rec.specialState] ?? 0) + 1;
        // Never map SKIPPED / DONT_KNOW / NOT_RELEVANT / NOT_THINKING_ABOUT_YET to 0
        continue;
      }

      if (rec.option && CAREER_OPTION_VALUES[rec.option] !== undefined) {
        numericValues.push(CAREER_OPTION_VALUES[rec.option]);
      }
    }

    const eligibleNumericCount = numericValues.length;
    totalEligibleNumeric += eligibleNumericCount;
    const activeCount = Math.max(1, dimQuestions.length);
    const completenessPct = Math.round((eligibleNumericCount / activeCount) * 1000) / 10;
    const meanScore =
      eligibleNumericCount >= CAREER_PROVISIONAL_CONFIG.minNumericPerDimensionForDescriptiveMean
        ? Math.round(
            (numericValues.reduce((sum, val) => sum + val, 0) / eligibleNumericCount) * 100
          ) / 100
        : null;

    dimensions.push({
      dimension: dimId,
      name: dimMeta.name,
      indonesianName: dimMeta.indonesianName,
      activeQuestions: dimQuestions.length,
      eligibleNumericCount,
      specialStateCounts,
      completenessPct,
      meanScore,
      status:
        meanScore === null
          ? "NOT_SCORABLE"
          : eligibleNumericCount === dimQuestions.length
            ? "COMPLETE"
            : "PARTIALLY_COMPLETE",
    });
  }

  const completeDims = dimensions.filter((d) => d.status === "COMPLETE").length;
  const scorableDims = dimensions.filter((d) => d.status !== "NOT_SCORABLE").length;
  const totalSlots = Math.max(1, activeSlots.length);
  const overallCompletenessPct =
    Math.round((totalEligibleNumeric / totalSlots) * 1000) / 10;

  if (scorableDims < dimensions.length) {
    warnings.push(
      `${dimensions.length - scorableDims} dimensi belum memiliki respons numerik yang cukup sehingga berstatus NOT_SCORABLE.`
    );
  }

  return {
    invalid: validationErrors.length > 0,
    validationErrors,
    scoring: {
      questionnaireVersion,
      instrumentModel: isLegacyV1 ? "LEGACY_V1_4D_12ITEM" : "V2_6D_24SLOT",
      overallStatus:
        completeDims === dimensions.length
          ? "COMPLETE"
          : scorableDims > 0
            ? "PARTIALLY_COMPLETED"
            : "INCOMPLETE",
      overallCompletenessPct,
      totalEligibleNumeric,
      dimensions,
      warnings,
    },
  };
}
