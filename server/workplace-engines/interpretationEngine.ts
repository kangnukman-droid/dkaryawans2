import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { WORKPLACE_DIMENSIONS } from "../../shared/workplaceConstants.ts";
import { workplaceInterpretationJsonSchema } from "../../shared/workplaceSchemas.ts";
import type {
  AiCallTelemetry,
} from "../../shared/types.ts";
import type {
  WorkplaceEngineEnvelope,
  WorkplaceInterpretationOutput,
  WorkplacePatternOutput,
  WorkplaceReliabilityOutput,
  WorkplaceScoringOutput,
} from "../../shared/workplaceTypes.ts";
import { executeGuardedGeminiCall } from "../ai/geminiGuard.ts";
import type { GeminiClientLike } from "../engines/interpretationEngine.ts";
import { computeInputHash } from "../engines/utils.ts";

export const WORKPLACE_INTERPRETATION_ENGINE_VERSION = "1.0.0";

const WORKPLACE_AI_SYSTEM_INSTRUCTION =
  "You are the interpretation assistant for D'karyawans Workplace Check. Explain validated descriptive workplace dimension results in clear, friendly, non-judgmental Indonesian (Bestie Energy × Career Intelligence). Never calculate or modify dimension means. Never invent patterns, causality, or unverified claims. Never interpret dimensions marked NOT_SCORABLE. Never diagnose mental or physical health (no clinical burnout/depression/anxiety diagnoses). Never conclude a company is 'toxic' or make legal determinations. Never recommend resignation by default. Always preserve mixed experiences and clearly state limitations.";

const PROHIBITED_WORKPLACE_PATTERNS = [
  /perusahaan\s+(ini\s+)?toxic|kantor\s+toxic|lingkungan\s+beracun/i,
  /kamu\s+mengalami\s+(depresi|gangguan\s+kecemasan|burnout\s+klinis|trauma)/i,
  /segera\s+resign|wajib\s+resign|keluar\s+dari\s+pekerjaan\s+ini/i,
  /melanggar\s+uu\s+ketenagakerjaan|pelanggaran\s+hukum\s+pasti/i,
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
          systemInstruction: WORKPLACE_AI_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              snapshot: { type: Type.STRING },
              dimensionInterpretations: {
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
              attentionAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
              patternNarratives: { type: Type.ARRAY, items: { type: Type.STRING } },
              reflection: { type: Type.STRING },
              nextMoves: { type: Type.ARRAY, items: { type: Type.STRING } },
              limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              "snapshot",
              "dimensionInterpretations",
              "strengths",
              "attentionAreas",
              "patternNarratives",
              "reflection",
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

export function buildDeterministicWorkplaceFallback(params: {
  scoring: WorkplaceScoringOutput;
  reliability: WorkplaceReliabilityOutput;
  patterns: WorkplacePatternOutput;
  fallbackReason?: string | null;
}): WorkplaceInterpretationOutput {
  const { scoring, reliability, patterns, fallbackReason } = params;

  if (!reliability.gateDecision.allowInterpretation) {
    return {
      reportStatus:
        reliability.status === "INVALID_RESULT" ? "BLOCKED" : "DESCRIPTIVE_LIMITED",
      snapshot:
        reliability.status === "INVALID_RESULT"
          ? "Laporan interpretatif tidak dapat diterbitkan karena validasi atau integritas data belum terpenuhi."
          : "Respons numerik yang masuk belum memadai untuk menyusun interpretasi menyeluruh. Berikut ringkasan deskriptif atas kelengkapan pengisianmu.",
      dimensionInterpretations: scoring.dimensions.map((d) => ({
        dimension: d.dimension,
        title: `${d.indonesianName} (${d.name})`,
        summary:
          d.status === "NOT_SCORABLE"
            ? "Dimensi ini berstatus NOT_SCORABLE karena belum memiliki respons numerik yang memenuhi syarat."
            : `Tercatat ${d.eligibleNumericCount} dari ${d.activeQuestions} item numerik (rata-rata deskriptif ${d.meanScore?.toFixed(2)}).`,
        scorable: d.status !== "NOT_SCORABLE",
      })),
      strengths: [],
      attentionAreas: [],
      patternNarratives: [patterns.suppressedReason],
      reflection:
        "Kamu bisa melengkapi beberapa pertanyaan yang masih dilewati kapan saja bila ingin memperoleh gambaran yang lebih utuh.",
      nextMoves: [
        "Lengkapi pertanyaan yang masih kosong pada dimensi yang relevan dengan pengalaman 3 bulan terakhirmu.",
      ],
      limitations: reliability.limitations,
      source: "DETERMINISTIC_FALLBACK",
      fallbackReason: fallbackReason ?? null,
    };
  }

  const scorable = scoring.dimensions.filter((d) => d.meanScore !== null);
  const higherDims = scorable.filter((d) => (d.meanScore ?? 0) >= 3.0);
  const lowerDims = scorable.filter((d) => (d.meanScore ?? 0) <= 2.25);

  const dimensionInterpretations = scoring.dimensions.map((d) => {
    if (d.status === "NOT_SCORABLE" || d.meanScore === null) {
      return {
        dimension: d.dimension,
        title: `${d.indonesianName} (${d.name})`,
        summary:
          "Dimensi ini berstatus NOT_SCORABLE karena tidak memiliki respons numerik yang cukup, sehingga tidak diinterpretasikan.",
        scorable: false,
      };
    }
    const partialNote =
      d.status === "PARTIALLY_COMPLETE"
        ? ` (data parsial: ${d.eligibleNumericCount}/${d.activeQuestions} item numerik)`
        : "";
    return {
      dimension: d.dimension,
      title: `${d.indonesianName} (${d.name})`,
      summary: `Rata-rata deskriptif dari responsmu adalah ${d.meanScore.toFixed(2)} pada skala draf 1–4${partialNote}. Angka ini menggambarkan pengalamanmu dalam 3 bulan terakhir atas ${WORKPLACE_DIMENSIONS[d.dimension].description.toLowerCase()}`,
      scorable: true,
    };
  });

  const strengths =
    higherDims.length > 0
      ? higherDims.map(
          (d) =>
            `${d.indonesianName} (${d.meanScore!.toFixed(2)}/4.00) tercatat relatif lebih positif dalam refleksi 3 bulan terakhirmu.`
        )
      : ["Belum ada dimensi dengan rata-rata deskriptif >= 3.00; pengalamanmu cenderung beragam atau berada di area tengah."];

  const attentionAreas =
    lowerDims.length > 0
      ? lowerDims.map(
          (d) =>
            `${d.indonesianName} (${d.meanScore!.toFixed(2)}/4.00) menunjukkan area yang paling banyak mengalami gesekan menurut jawabanmu.`
        )
      : ["Tidak ada dimensi dengan rata-rata deskriptif <= 2.25 pada respons yang terisi."];

  return {
    reportStatus:
      reliability.status === "QUALIFIED_INTERPRETATION"
        ? "INTERPRETED"
        : "DESCRIPTIVE_LIMITED",
    snapshot: `Berdasarkan ${scoring.totalEligibleNumeric} dari 24 respons numerik selama refleksi 3 bulan terakhir, ${scorable.length} dari 6 dimensi dapat dihitung secara deskriptif (kelengkapan ${scoring.overallCompletenessPct}%). Hasil ini merefleksikan pengalaman yang kamu laporkan sendiri, bukan audit atau vonis terhadap perusahaan.`,
    dimensionInterpretations,
    strengths,
    attentionAreas,
    patternNarratives: [patterns.suppressedReason],
    reflection:
      "Pengalaman kerja jarang serba hitam atau putih. Memetakan dimensi mana yang terasa menopang dan mana yang menguras energi membantumu berdiskusi lebih konkret tanpa harus terburu-buru mengambil kesimpulan ekstrem.",
    nextMoves: [
      "Catat 1–2 contoh situasi nyata dalam 3 bulan terakhir pada dimensi yang paling ingin kamu perbaiki.",
      "Jika memungkinkan, siapkan bahan obrolan 1-on-1 yang berfokus pada kejelasan prioritas, dukungan kerja, atau ekspektasi peran.",
      "Gunakan hasil ini bersama Salary Check dan Career Check sebelum melihat gambaran My Work Life Report secara utuh.",
    ],
    limitations: reliability.limitations,
    source: "DETERMINISTIC_FALLBACK",
    fallbackReason: fallbackReason ?? null,
  };
}

export async function runWorkplaceInterpretationEngine(params: {
  assessmentId: string;
  scoring: WorkplaceScoringOutput;
  reliability: WorkplaceReliabilityOutput;
  patterns: WorkplacePatternOutput;
  geminiClient?: GeminiClientLike | null;
  aiConsentGranted?: boolean;
}): Promise<WorkplaceEngineEnvelope<WorkplaceInterpretationOutput & { aiMetadata?: AiCallTelemetry | null }>> {
  const {
    assessmentId,
    scoring,
    reliability,
    patterns,
    geminiClient,
    aiConsentGranted = true,
  } = params;
  const warnings: string[] = [];

  // Reliability gate: do not call AI when blocked or insufficient evidence
  if (!reliability.gateDecision.allowInterpretation) {
    const blockedFallback = buildDeterministicWorkplaceFallback({
      scoring,
      reliability,
      patterns,
      fallbackReason: reliability.gateDecision.reason,
    });
    return {
      assessmentId,
      assessmentVersion: scoring.questionnaireVersion,
      engine: "workplace_interpretation",
      engineVersion: WORKPLACE_INTERPRETATION_ENGINE_VERSION,
      status: reliability.status === "INVALID_RESULT" ? "blocked" : "warning",
      inputHash: computeInputHash({ scoring, reliability, patterns }),
      result: { ...blockedFallback, aiMetadata: null },
      warnings: [reliability.gateDecision.reason],
      errors: reliability.status === "INVALID_RESULT" ? [reliability.gateDecision.reason] : [],
      processedAt: new Date().toISOString(),
    };
  }

  const client = geminiClient !== undefined ? geminiClient : createDefaultGeminiClient();

  // Minimized de-identified payload — no PII, no company name, no raw responses
  const aiInput = {
    reflectionWindow: "3 bulan terakhir",
    reliabilityStatus: reliability.status,
    limitations: reliability.limitations,
    dimensions: scoring.dimensions.map((d) => ({
      dimension: d.dimension,
      name: d.indonesianName,
      status: d.status,
      meanScore: d.meanScore,
      completenessPct: d.completenessPct,
    })),
    patterns: {
      enabled: patterns.candidatePatternsEnabled,
      triggered: patterns.triggeredPatterns,
      note: patterns.suppressedReason,
    },
  };

  const notScorableSet = new Set(
    scoring.dimensions.filter((d) => d.status === "NOT_SCORABLE").map((d) => d.dimension)
  );

  const aiResult = await executeGuardedGeminiCall({
    client,
    aiConsentGranted,
    promptVersion: `workplace-interp-${WORKPLACE_INTERPRETATION_ENGINE_VERSION}`,
    promptPayload: `Susun interpretasi Workplace Check berbasis bukti terstruktur berikut dalam Bahasa Indonesia. Jangan ubah angka meanScore, jangan menginterpretasikan dimensi berstatus NOT_SCORABLE, dan jangan mengaktifkan pattern jika enabled=false:\n${JSON.stringify(
      aiInput
    )}`,
    validate: (parsedJson) => {
      const parsed = workplaceInterpretationJsonSchema.parse(parsedJson);
      for (const dimInterp of parsed.dimensionInterpretations) {
        if (notScorableSet.has(dimInterp.dimension) && dimInterp.scorable) {
          throw new Error(
            `AI guardrail violation: mencoba menginterpretasikan dimensi NOT_SCORABLE (${dimInterp.dimension}).`
          );
        }
      }

      const fullText = [
        parsed.snapshot,
        parsed.reflection,
        ...parsed.strengths,
        ...parsed.attentionAreas,
        ...parsed.patternNarratives,
        ...parsed.nextMoves,
      ].join(" ");
      for (const p of PROHIBITED_WORKPLACE_PATTERNS) {
        if (p.test(fullText)) {
          throw new Error("Respons AI melanggar guardrail non-diagnosis / non-toksik.");
        }
      }
      return parsed;
    },
  });

  if (aiResult.ok) {
    return {
      assessmentId,
      assessmentVersion: scoring.questionnaireVersion,
      engine: "workplace_interpretation",
      engineVersion: WORKPLACE_INTERPRETATION_ENGINE_VERSION,
      status: "success",
      inputHash: computeInputHash(aiInput),
      result: {
        reportStatus:
          reliability.status === "QUALIFIED_INTERPRETATION"
            ? "INTERPRETED"
            : "DESCRIPTIVE_LIMITED",
        ...aiResult.data,
        source: "GEMINI",
        fallbackReason: null,
        aiMetadata: aiResult.telemetry,
      },
      warnings,
      errors: [],
      processedAt: new Date().toISOString(),
    };
  }

  warnings.push(`Interpretasi AI fallback (${aiResult.errorReason}).`);
  const fallback = buildDeterministicWorkplaceFallback({
    scoring,
    reliability,
    patterns,
    fallbackReason: aiResult.errorReason,
  });

  return {
    assessmentId,
    assessmentVersion: scoring.questionnaireVersion,
    engine: "workplace_interpretation",
    engineVersion: WORKPLACE_INTERPRETATION_ENGINE_VERSION,
    status: "warning",
    inputHash: computeInputHash(aiInput),
    result: { ...fallback, aiMetadata: aiResult.telemetry },
    warnings,
    errors: [],
    processedAt: new Date().toISOString(),
  };
}
