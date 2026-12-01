import crypto from "node:crypto";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  CAREER_QUESTIONNAIRE_VERSION,
  LEGACY_CAREER_V1_VERSION,
} from "../../shared/careerConstants.ts";
import { CAREER_PROVISIONAL_CONFIG } from "../../shared/careerProvisionalConfig.ts";
import { careerInterpretationJsonSchema } from "../../shared/careerSchemas.ts";
import type {
  CareerInterpretationOutput,
  CareerQuestionSlotDef,
  CareerReliabilityOutput,
  CareerReport,
  CareerResponseItem,
  ExternalCareerEvidenceRecord,
} from "../../shared/careerTypes.ts";
import type { AiCallTelemetry } from "../../shared/types.ts";
import { executeGuardedGeminiCall } from "../ai/geminiGuard.ts";
import type { GeminiClientLike } from "../engines/interpretationEngine.ts";
import {
  CAREER_SCORING_VERSION,
  runCareerScoringEngine,
} from "./careerScoringEngine.ts";
import {
  CAREER_FUTURE_OUTLOOK_VERSION,
  runFutureOutlookEngine,
} from "./futureOutlookEngine.ts";
import {
  CAREER_RESILIENCE_VERSION,
  runCareerResilienceEngine,
} from "./careerResilienceEngine.ts";
import {
  CAREER_POST_CAREER_VERSION,
  runPostCareerEngine,
} from "./postCareerEngine.ts";
import {
  CAREER_ACTION_SELECTOR_VERSION,
  runCareerActionSelector,
} from "./careerActionSelector.ts";

export const CAREER_ORCHESTRATOR_VERSION = "2.0.0";
export const CAREER_RELIABILITY_VERSION = "2.0.0";
export const CAREER_INTERPRETATION_VERSION = "2.0.0";

const CAREER_SYSTEM_INSTRUCTION =
  "You are the interpretation assistant for D'karyawans Career Check (6-dimension model C1-C6). Explain descriptive career development results in friendly, empowering, non-judgmental Indonesian (Bestie Energy × Career Intelligence). Never modify scores, never claim psychometric validation, never fabricate external market forecasts, never guarantee promotions/salary hikes/income, never recommend resignation or starting a business by default, and never interpret dimensions marked NOT_SCORABLE.";

const PROHIBITED_CAREER_PATTERNS = [
  /pasti\s+(naik\s+gaji|promosi|dapat\s+kerja)/i,
  /segera\s+resign|wajib\s+resign|harus\s+keluar/i,
  /wajib\s+(buka\s+usaha|buka\s+sekolah)|harus\s+berwirausaha/i,
  /tervalidasi\s+psikometrik\s+penuh/i,
];

function createDefaultGeminiClient(): GeminiClientLike | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  return {
    async generateInterpretation(promptPayload: string) {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: promptPayload,
        config: {
          systemInstruction: CAREER_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              snapshot: { type: Type.STRING },
              dimensionSummaries: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dimension: { type: Type.STRING },
                    title: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    scorable: { type: Type.BOOLEAN },
                  },
                  required: ["dimension", "title", "summary", "scorable"],
                },
              },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              growthAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
              nextMoves: { type: Type.ARRAY, items: { type: Type.STRING } },
              limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              "snapshot",
              "dimensionSummaries",
              "strengths",
              "growthAreas",
              "nextMoves",
              "limitations",
            ],
          },
        },
      });
      return response.text;
    },
  };
}

export async function runCareerOrchestrator(params: {
  assessmentId: string;
  userId: string;
  questionnaireVersion: string;
  responses: CareerResponseItem[];
  ownershipVerified: boolean;
  reportVersion: number;
  idempotencyKey: string;
  geminiClient?: GeminiClientLike | null;
  aiConsentGranted?: boolean;
  approvedQuestionsOverride?: CareerQuestionSlotDef[];
  externalEvidenceOverride?: ExternalCareerEvidenceRecord[];
  referenceDate?: Date;
  allowLegacyRecomputeForTest?: boolean;
}): Promise<{
  blocked: boolean;
  blockReason: string | null;
  report: CareerReport;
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
    approvedQuestionsOverride,
    externalEvidenceOverride,
    referenceDate,
    allowLegacyRecomputeForTest = false,
  } = params;

  const isLegacyV1 = questionnaireVersion === LEGACY_CAREER_V1_VERSION;
  const isCurrentV2 = questionnaireVersion === CAREER_QUESTIONNAIRE_VERSION;
  const hasApprovedV2Bank =
    CAREER_PROVISIONAL_CONFIG.approvedQuestionBankAvailable ||
    Boolean(approvedQuestionsOverride && approvedQuestionsOverride.length === 24);

  let blocked = false;
  let blockReason: string | null = null;

  if (!ownershipVerified) {
    blocked = true;
    blockReason = "Kepemilikan sesi Career Check tidak terverifikasi.";
  } else if (!isLegacyV1 && !isCurrentV2) {
    blocked = true;
    blockReason = `Versi kuesioner Career Check tidak valid (${questionnaireVersion}).`;
  } else if (isLegacyV1 && !allowLegacyRecomputeForTest) {
    blocked = true;
    blockReason =
      "Instrumen draf lama (career-draft-1.0) berstatus arsip baca-saja dan tidak dapat dikirim sebagai asesmen aktif v2.";
  } else if (isCurrentV2 && !hasApprovedV2Bank) {
    blocked = true;
    blockReason =
      "Bank 24 soal final Career Check (C1–C6) belum tersedia atau disetujui (OD-CC-01). Pengiriman v2 diblokir agar draf tidak disajikan sebagai hasil final.";
  }

  // 1. Response & Scoring Engine (separated C1-C6 or legacy C1-C4)
  const scoringResult = runCareerScoringEngine({
    questionnaireVersion,
    responses,
    approvedQuestionsOverride,
  });

  if (scoringResult.invalid && !blocked) {
    blocked = true;
    blockReason = scoringResult.validationErrors[0] ?? "Respons Career Check tidak valid.";
  }

  const { scoring } = scoringResult;
  const dimCount = scoring.dimensions.length;
  const completeDims = scoring.dimensions.filter((d) => d.status === "COMPLETE").length;
  const scorableDims = scoring.dimensions.filter((d) => d.status !== "NOT_SCORABLE").length;

  // 2. Reliability Assessment
  const limitations: string[] = [];
  if (isLegacyV1) {
    limitations.push(
      "Arsip instrumen draf lama (career-draft-1.0, 4 dimensi / 12 item). Disimpan read-only dan tidak dihitung dalam kelengkapan v2."
    );
  } else if (hasApprovedV2Bank) {
    limitations.push(
      "Instrumen Career Check 6 dimensi (24 item) bersifat deskriptif dan belum melalui uji validasi psikometrik empiris penuh."
    );
  } else {
    limitations.push(
      "Bank soal final Career Check 6 dimensi (24 item) masih berstatus PENDING_QUESTION_BANK_APPROVAL (OD-CC-01)."
    );
  }

  if (completeDims < dimCount) {
    limitations.push(
      `Hanya ${completeDims} dari ${dimCount} dimensi yang terisi penuh secara numerik; dimensi parsial lebih sensitif terhadap item yang dilewati.`
    );
  }

  const reliabilityStatus: CareerReliabilityOutput["status"] = blocked
    ? "INVALID_RESULT"
    : scorableDims === 0 || scoring.totalEligibleNumeric < 2
      ? "INSUFFICIENT_EVIDENCE"
      : completeDims >= CAREER_PROVISIONAL_CONFIG.minDimensionsFullForQualified &&
          scorableDims === dimCount
        ? "QUALIFIED_INTERPRETATION"
        : "DESCRIPTIVE_RESULT";

  const reliability: CareerReliabilityOutput = {
    status: reliabilityStatus,
    limitations,
    instrumentValidationStatus: isLegacyV1
      ? "DRAFT_UNVALIDATED"
      : hasApprovedV2Bank
        ? "APPROVED_UNVALIDATED"
        : "PENDING_QUESTION_BANK_APPROVAL",
  };

  // 3. Future Career Outlook Engine
  const futureOutlook = runFutureOutlookEngine({
    externalEvidenceCatalog: externalEvidenceOverride,
    referenceDate,
  });

  // 4. Career Resilience Engine (C4 & C5)
  const resilience = runCareerResilienceEngine({
    scoring,
    blocked,
  });

  // 5. Post-Career Readiness Engine (C6, non-age-based)
  const postCareer = runPostCareerEngine({
    scoring,
    blocked,
  });

  // 6. Career Action Selector (2-4 low-cost grounded actions)
  const actions = runCareerActionSelector({
    scoring,
    postCareer,
    blocked,
  });

  const buildFallback = (reason?: string | null): CareerInterpretationOutput => {
    const higher = scoring.dimensions.filter((d) => (d.meanScore ?? 0) >= 3.0);
    const lower = scoring.dimensions.filter(
      (d) => d.meanScore !== null && d.meanScore <= 2.25
    );
    const totalQ = scoring.dimensions.reduce((sum, d) => sum + d.activeQuestions, 0);

    return {
      snapshot: blocked
        ? blockReason ?? "Laporan Career Check diblokir karena prasyarat instrumen belum terpenuhi."
        : reliabilityStatus === "INSUFFICIENT_EVIDENCE"
          ? "Jawaban numerik Career Check belum memadai untuk menyusun interpretasi lengkap."
          : `Dari ${scoring.totalEligibleNumeric} dari ${totalQ} item Career Check yang dijawab secara numerik, ${scorableDims} dari ${dimCount} dimensi dapat diringkas secara deskriptif.`,
      dimensionSummaries: scoring.dimensions.map((d) => ({
        dimension: d.dimension,
        title: `${d.indonesianName} (${d.name})`,
        summary:
          d.meanScore === null
            ? d.specialStateCounts.NOT_THINKING_ABOUT_YET > 0
              ? "Belum menjadi fokus pemikiran saat ini (dicatat terpisah tanpa dihitung nol)."
              : "Dimensi ini berstatus NOT_SCORABLE karena belum memiliki respons numerik."
            : `Rata-rata deskriptif: ${d.meanScore.toFixed(2)}/4.00 (${d.eligibleNumericCount}/${d.activeQuestions} item terisi).`,
        scorable: d.meanScore !== null,
      })),
      strengths:
        blocked || reliabilityStatus === "INSUFFICIENT_EVIDENCE"
          ? []
          : higher.length > 0
            ? higher.map(
                (d) =>
                  `${d.indonesianName} (${d.meanScore!.toFixed(2)}/4.00) tercatat sebagai area kesiapan relatif kuat saat ini.`
              )
            : [
                "Kesiapanmu tersebar merata di rentang menengah tanpa satu dimensi dominan ekstrem.",
              ],
      growthAreas:
        blocked || reliabilityStatus === "INSUFFICIENT_EVIDENCE"
          ? []
          : lower.length > 0
            ? lower.map(
                (d) =>
                  `${d.indonesianName} (${d.meanScore!.toFixed(2)}/4.00) dapat diprioritaskan untuk penguatan bertahap.`
              )
            : ["Tidak ada dimensi dengan skor rendah ekstrem pada respons yang diisi."],
      nextMoves: actions.map((a) => `${a.title}: ${a.description}`),
      limitations: [...limitations, ...futureOutlook.limitations.slice(0, 1)],
      source: "DETERMINISTIC_FALLBACK",
      fallbackReason: reason ?? null,
    };
  };

  let interpretation: CareerInterpretationOutput;
  let aiMetadata: AiCallTelemetry | null = null;

  if (blocked || reliabilityStatus === "INSUFFICIENT_EVIDENCE") {
    interpretation = buildFallback(
      blocked ? blockReason : "Respons numerik belum cukup untuk interpretasi AI."
    );
  } else {
    const client = geminiClient !== undefined ? geminiClient : createDefaultGeminiClient();
    const notScorableSet = new Set(
      scoring.dimensions.filter((d) => d.status === "NOT_SCORABLE").map((d) => d.dimension)
    );

    const aiPayload = {
      questionnaireVersion,
      reliabilityStatus,
      dimensions: scoring.dimensions,
      futureOutlookStatus: futureOutlook.status,
      resilienceStatus: resilience.status,
      postCareerStatus: postCareer.status,
      limitations,
    };

    const aiResult = await executeGuardedGeminiCall({
      client,
      aiConsentGranted,
      promptVersion: `career-interp-${CAREER_INTERPRETATION_VERSION}`,
      promptPayload: `Jelaskan hasil Career Check deskriptif berikut dalam Bahasa Indonesia. Jangan ubah meanScore, jangan menginterpretasikan dimensi NOT_SCORABLE, dan jangan mengarang tren pasar kerja jika futureOutlookStatus=INSUFFICIENT_EVIDENCE:\n${JSON.stringify(
        aiPayload
      )}`,
      validate: (parsedJson) => {
        const parsed = careerInterpretationJsonSchema.parse(parsedJson);
        for (const dimSum of parsed.dimensionSummaries) {
          if (notScorableSet.has(dimSum.dimension) && dimSum.scorable) {
            throw new Error(
              `AI guardrail violation: mencoba menginterpretasikan dimensi NOT_SCORABLE (${dimSum.dimension}).`
            );
          }
        }
        const combinedText = [
          parsed.snapshot,
          ...parsed.strengths,
          ...parsed.growthAreas,
          ...parsed.nextMoves,
        ].join(" ");
        for (const p of PROHIBITED_CAREER_PATTERNS) {
          if (p.test(combinedText)) {
            throw new Error("Respons AI melanggar guardrail non-garansi / non-arahan ekstrem.");
          }
        }
        return parsed;
      },
    });

    aiMetadata = aiResult.telemetry;
    if (aiResult.ok) {
      interpretation = {
        ...aiResult.data,
        source: "GEMINI",
        fallbackReason: null,
      };
    } else {
      interpretation = buildFallback(aiResult.errorReason);
    }
  }

  const report: CareerReport = {
    id: crypto.randomUUID(),
    assessmentId,
    userId,
    reportVersion,
    idempotencyKey,
    createdAt: new Date().toISOString(),
    legacyReadOnly: isLegacyV1,
    versions: {
      questionnaireVersion,
      scoringEngineVersion: CAREER_SCORING_VERSION,
      reliabilityEngineVersion: CAREER_RELIABILITY_VERSION,
      futureOutlookEngineVersion: CAREER_FUTURE_OUTLOOK_VERSION,
      resilienceEngineVersion: CAREER_RESILIENCE_VERSION,
      postCareerEngineVersion: CAREER_POST_CAREER_VERSION,
      actionSelectorVersion: CAREER_ACTION_SELECTOR_VERSION,
      interpretationEngineVersion: CAREER_INTERPRETATION_VERSION,
      orchestratorVersion: CAREER_ORCHESTRATOR_VERSION,
    },
    scoring,
    reliability,
    futureOutlook,
    resilience,
    postCareer,
    actions,
    interpretation,
    aiMetadata,
  };

  return {
    blocked,
    blockReason,
    report,
  };
}
