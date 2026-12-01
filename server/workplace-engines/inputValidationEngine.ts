import {
  WORKPLACE_OPTION_VALUES,
  WORKPLACE_QUESTIONNAIRE_VERSION,
  WORKPLACE_QUESTIONS,
} from "../../shared/workplaceConstants.ts";
import type {
  WorkplaceEngineEnvelope,
  WorkplaceInputValidationOutput,
  WorkplaceOptionKey,
  WorkplaceResponseItem,
  WorkplaceSpecialState,
  WorkplaceValidationFinding,
} from "../../shared/workplaceTypes.ts";
import { computeInputHash } from "../engines/utils.ts";

export const WORKPLACE_INPUT_ENGINE_VERSION = "1.0.0";

const VALID_QUESTION_IDS = new Set(WORKPLACE_QUESTIONS.map((q) => q.id));
const VALID_OPTIONS = new Set(Object.keys(WORKPLACE_OPTION_VALUES));
const VALID_SPECIAL_STATES = new Set<WorkplaceSpecialState>([
  "SKIPPED",
  "NOT_EXPERIENCED",
  "DONT_KNOW",
  "NOT_RELEVANT",
  "MISSING",
  "INVALID",
]);

export function runWorkplaceInputValidation(params: {
  assessmentId: string;
  questionnaireVersion: string;
  responses: WorkplaceResponseItem[];
}): WorkplaceEngineEnvelope<WorkplaceInputValidationOutput> {
  const { assessmentId, questionnaireVersion, responses } = params;
  const findings: WorkplaceValidationFinding[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];

  if (questionnaireVersion !== WORKPLACE_QUESTIONNAIRE_VERSION) {
    const msg = `Versi kuesioner "${questionnaireVersion}" tidak cocok dengan versi aktif "${WORKPLACE_QUESTIONNAIRE_VERSION}".`;
    findings.push({ questionId: "*", code: "VERSION_MISMATCH", message: msg });
    errors.push(msg);
  }

  const seenIds = new Set<string>();
  const normalizedResponses: Record<string, WorkplaceResponseItem> = {};

  for (const item of responses) {
    if (!VALID_QUESTION_IDS.has(item.questionId)) {
      const msg = `Question ID tidak dikenal: ${item.questionId}.`;
      findings.push({ questionId: item.questionId, code: "UNKNOWN_QUESTION_ID", message: msg });
      errors.push(msg);
      continue;
    }

    if (seenIds.has(item.questionId)) {
      const msg = `Terdapat duplikasi respons untuk pertanyaan ${item.questionId}.`;
      findings.push({ questionId: item.questionId, code: "DUPLICATE_RESPONSE", message: msg });
      errors.push(msg);
      continue;
    }
    seenIds.add(item.questionId);

    if (item.option !== null && !VALID_OPTIONS.has(item.option)) {
      const msg = `Opsi jawaban tidak valid pada ${item.questionId}: ${String(item.option)}.`;
      findings.push({ questionId: item.questionId, code: "INVALID_OPTION", message: msg });
      errors.push(msg);
      continue;
    }

    if (item.specialState !== null && !VALID_SPECIAL_STATES.has(item.specialState)) {
      const msg = `Status khusus tidak valid pada ${item.questionId}: ${String(item.specialState)}.`;
      findings.push({ questionId: item.questionId, code: "INVALID_OPTION", message: msg });
      errors.push(msg);
      continue;
    }

    if (item.option !== null && item.specialState !== null) {
      const msg = `Respons ${item.questionId} memiliki opsi numerik sekaligus status khusus.`;
      findings.push({ questionId: item.questionId, code: "CONFLICTING_STATE", message: msg });
      errors.push(msg);
      continue;
    }

    if (item.specialState === "INVALID") {
      const msg = `Respons ${item.questionId} ditandai INVALID.`;
      findings.push({ questionId: item.questionId, code: "INVALID_OPTION", message: msg });
      errors.push(msg);
      continue;
    }

    normalizedResponses[item.questionId] = {
      questionId: item.questionId,
      option: item.option as WorkplaceOptionKey | null,
      specialState: item.specialState,
      updatedAt: item.updatedAt ?? new Date().toISOString(),
    };
  }

  // Count numeric vs special states across all 24 questions
  const specialCounts: Record<WorkplaceSpecialState, number> = {
    SKIPPED: 0,
    NOT_EXPERIENCED: 0,
    DONT_KNOW: 0,
    NOT_RELEVANT: 0,
    MISSING: 0,
    INVALID: findings.filter((f) => f.code === "INVALID_OPTION").length,
  };

  let numericCount = 0;
  let answeredCount = 0;

  for (const q of WORKPLACE_QUESTIONS) {
    const rec = normalizedResponses[q.id];
    if (!rec || (rec.option === null && (rec.specialState === null || rec.specialState === "MISSING"))) {
      specialCounts.MISSING += 1;
    } else if (rec.option !== null) {
      numericCount += 1;
      answeredCount += 1;
    } else if (rec.specialState) {
      specialCounts[rec.specialState] += 1;
      answeredCount += 1;
    }
  }

  if (specialCounts.MISSING > 0) {
    warnings.push(`${specialCounts.MISSING} pertanyaan belum memiliki jawaban (MISSING).`);
  }

  const valid = errors.length === 0;

  return {
    assessmentId,
    assessmentVersion: questionnaireVersion,
    engine: "workplace_input_validation",
    engineVersion: WORKPLACE_INPUT_ENGINE_VERSION,
    status: valid ? (warnings.length > 0 ? "warning" : "success") : "failed",
    inputHash: computeInputHash({ questionnaireVersion, responses }),
    result: {
      valid,
      assessmentVersion: questionnaireVersion,
      findings,
      normalizedResponses,
      answeredCount,
      numericCount,
      specialCounts,
    },
    warnings,
    errors,
    processedAt: new Date().toISOString(),
  };
}
