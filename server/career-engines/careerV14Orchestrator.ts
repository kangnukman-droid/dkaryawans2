// Orkestrasi laporan Career Check V1.4: kelayakan -> adapter jawaban -> Decision Engine -> Narrative Engine.
// Tanpa AI, tanpa skor. Employment Profile tidak diteruskan ke engine. Dipanggil hanya untuk sesi V1.4.
import crypto from "node:crypto";
import {
  CAREER_V14_VERSION,
  LEGACY_KEY_TO_V14_OPTION,
  V14_ITEM_IDS,
} from "../../shared/careerV14Instrument.ts";
import { runCareerV14Engine, type V14AnswerInput } from "../../shared/careerV14Engine.ts";
import { buildResultPage, lintResultPage } from "../../shared/careerV14Narrative.ts";
import { V14_INELIGIBLE_MESSAGE } from "../../shared/careerV14Eligibility.ts";
import type {
  CareerEligibility,
  CareerReport,
  CareerResponseItem,
} from "../../shared/careerTypes.ts";

export const CAREER_V14_ORCHESTRATOR_VERSION = "V14-1.0.0";

export type CareerV14BlockCode =
  | "NOT_ELIGIBLE"
  | "ELIGIBILITY_REQUIRED"
  | "REFERENCE_ACTIVITY_REQUIRED"
  | "INVALID_RESPONSES"
  | "NARRATIVE_LINT_FAILED";

export type CareerV14Outcome =
  | { blocked: true; blockCode: CareerV14BlockCode; blockReason: string }
  | { blocked: false; report: CareerReport };

/**
 * Adapter di luar engine (spec §4.1): status UI yang ada dipetakan menjadi `option: null` + alasan.
 * Kunci opsi lama A–D dipetakan ke kode V1.4; nilai lain diteruskan apa adanya agar engine
 * memberi peringatan INVALID_VALUE (tidak ditebak/dikonversi).
 */
export function adaptResponsesToAnswers(
  responses: CareerResponseItem[]
): { ok: true; answers: Record<string, V14AnswerInput> } | { ok: false; reason: string } {
  const known = new Set(V14_ITEM_IDS);
  const answers: Record<string, V14AnswerInput> = {};
  for (const id of V14_ITEM_IDS) answers[id] = { option: null, non_answer_reason: "UNSEEN" };
  const seen = new Set<string>();
  for (const r of responses) {
    if (!known.has(r.questionId)) {
      return { ok: false, reason: `ID pertanyaan Career Check tidak dikenal (${r.questionId}).` };
    }
    if (seen.has(r.questionId)) {
      return { ok: false, reason: `Respons duplikat untuk pertanyaan ${r.questionId}.` };
    }
    seen.add(r.questionId);
    if (r.option !== null && r.specialState !== null) {
      return { ok: false, reason: `Respons konflik pada ${r.questionId}.` };
    }
    if (r.option !== null) {
      const mapped = LEGACY_KEY_TO_V14_OPTION[r.option as string];
      answers[r.questionId] = { option: mapped ?? (r.option as unknown), non_answer_reason: null };
    } else if (r.specialState !== null) {
      answers[r.questionId] = {
        option: null,
        non_answer_reason: r.specialState === "SKIPPED" ? "SKIPPED" : `UI_STATE:${r.specialState}`,
      };
    }
  }
  return { ok: true, answers };
}

const INERT_NOTE = "Tidak dipakai untuk Career Check V1.4.";

export function runCareerV14Report(params: {
  assessmentId: string;
  userId: string;
  responses: CareerResponseItem[];
  eligibility: CareerEligibility | null | undefined;
  referenceActivity: { id: string; label: string } | null | undefined;
  reportVersion: number;
  idempotencyKey: string;
}): CareerV14Outcome {
  const { assessmentId, userId, responses, eligibility, referenceActivity, reportVersion, idempotencyKey } = params;

  if (eligibility === "INELIGIBLE") {
    return { blocked: true, blockCode: "NOT_ELIGIBLE", blockReason: V14_INELIGIBLE_MESSAGE };
  }
  if (eligibility !== "ELIGIBLE") {
    return {
      blocked: true,
      blockCode: "ELIGIBILITY_REQUIRED",
      blockReason: "Konfirmasi status kerjamu dulu sebelum mengirim Career Check.",
    };
  }
  if (!referenceActivity) {
    return {
      blocked: true,
      blockCode: "REFERENCE_ACTIVITY_REQUIRED",
      blockReason: "Pilih aktivitas utama sebagai acuan jawabanmu sebelum mengirim Career Check.",
    };
  }

  const adapted = adaptResponsesToAnswers(responses);
  if (!adapted.ok) return { blocked: true, blockCode: "INVALID_RESPONSES", blockReason: adapted.reason };

  const outcome = runCareerV14Engine({
    assessment_id: assessmentId,
    instrument_version: CAREER_V14_VERSION,
    answers: adapted.answers,
    reference_activity: referenceActivity,
    eligibility_confirmed: true,
    // employment_profile sengaja tidak diteruskan.
  });
  if (!outcome.ok) {
    return { blocked: true, blockCode: "INVALID_RESPONSES", blockReason: outcome.error.detail };
  }

  const page = buildResultPage(outcome.result, referenceActivity);
  const lint = lintResultPage(page);
  if (lint.length > 0) {
    return {
      blocked: true,
      blockCode: "NARRATIVE_LINT_FAILED",
      blockReason: "Narasi gagal pemeriksaan bahasa terlarang; laporan tidak diterbitkan.",
    };
  }

  const substantive = outcome.result.dimensions.reduce((s, d) => s + d.n_valid, 0);
  const itemCount = V14_ITEM_IDS.length;
  const report: CareerReport = {
    id: crypto.randomUUID(),
    assessmentId,
    userId,
    reportVersion,
    idempotencyKey,
    createdAt: new Date().toISOString(),
    legacyReadOnly: false,
    v14: { instrumentVersion: CAREER_V14_VERSION, referenceActivity, engine: outcome.result, page },
    versions: {
      questionnaireVersion: CAREER_V14_VERSION,
      scoringEngineVersion: CAREER_V14_ORCHESTRATOR_VERSION,
      reliabilityEngineVersion: CAREER_V14_ORCHESTRATOR_VERSION,
      futureOutlookEngineVersion: "n/a",
      resilienceEngineVersion: "n/a",
      postCareerEngineVersion: "n/a",
      actionSelectorVersion: "n/a",
      interpretationEngineVersion: outcome.result.interpretation_version,
      orchestratorVersion: CAREER_V14_ORCHESTRATOR_VERSION,
    },
    // Field di bawah inert (kompatibilitas tipe). Tidak ada skor, persentase, atau rata-rata.
    scoring: {
      questionnaireVersion: CAREER_V14_VERSION,
      instrumentModel: "V14_6D_24ITEM",
      // Kelengkapan dihitung dari jumlah butir terjawab, BUKAN dari status dimensi (spec §5.2).
      overallStatus: substantive === itemCount ? "COMPLETE" : substantive > 0 ? "PARTIALLY_COMPLETED" : "INCOMPLETE",
      overallCompletenessPct: 0,
      totalEligibleNumeric: 0,
      dimensions: [],
      warnings: [],
    },
    reliability: {
      status: substantive > 0 ? "DESCRIPTIVE_RESULT" : "INSUFFICIENT_EVIDENCE",
      limitations: [page.boundary],
      instrumentValidationStatus: "APPROVED_UNVALIDATED",
    },
    futureOutlook: {
      status: "INSUFFICIENT_EVIDENCE",
      staleDetected: false,
      historicalDataSummary: INERT_NOTE,
      currentMarketConditionSummary: INERT_NOTE,
      scenarioOutlook: { horizonSupported: false, horizonLabel: null, summary: INERT_NOTE },
      evidenceSources: [],
      limitations: [INERT_NOTE],
    },
    resilience: { status: "INSUFFICIENT_EVIDENCE", summary: INERT_NOTE, preparednessSignals: [], assumptionsAvoided: [], limitations: [] },
    postCareer: {
      status: "INSUFFICIENT_EVIDENCE",
      ageBasedRuleUsed: false,
      nonBusinessOptionsIncluded: true,
      incomeGuaranteeClaimed: false,
      summary: INERT_NOTE,
      considerations: [],
      limitations: [],
    },
    actions: [],
    interpretation: {
      snapshot: page.summary,
      dimensionSummaries: [],
      strengths: [],
      growthAreas: [],
      nextMoves: [],
      limitations: [page.boundary],
      source: "DETERMINISTIC_FALLBACK",
      fallbackReason: null,
    },
    aiMetadata: null,
  };
  return { blocked: false, report };
}
