import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { interpretationJsonSchema } from "../../shared/schemas.ts";
import {
  CAREER_LEVEL_LABELS,
  METRIC_LABELS,
  POSITION_LABELS,
  RELIABILITY_LABELS,
  SOURCE_GROUP_LABELS,
} from "../../shared/constants.ts";
import type {
  AiCallTelemetry,
  CompensationNormalizationOutput,
  EngineEnvelope,
  InterpretationOutput,
  JobClassificationOutput,
  ReliabilityResult,
  SalaryCalculationOutput,
} from "../../shared/types.ts";
import { executeGuardedGeminiCall } from "../ai/geminiGuard.ts";
import { createEnvelope } from "./utils.ts";

export const INTERPRETATION_ENGINE_VERSION = "1.0.0";

const SYSTEM_INSTRUCTION =
  "You are the interpretation assistant for D'karyawans Salary Check. Explain structured compensation analysis in clear, friendly Indonesian (Bestie Energy × Career Intelligence). You receive deterministic calculations and reliability assessments. Never calculate or modify salary statistics. Never invent missing data, benchmarks, employer information, or market trends. Follow the reliability level provided. Distinguish actual compensation, advertised salary, job offers, surveys, and user-reported information. If evidence is limited, explain the limitation. Do not conclude underpayment or overpayment without evidence. Do not make legal determinations or guarantee salary outcomes. Provide practical, evidence-based next steps. Use a natural, friendly, intelligent tone.";

const PROHIBITED_CLAIM_PATTERNS = [
  /pasti\s+(dibayar\s+di\s+bawah|underpaid|dinaikkan)/i,
  /segera\s+resign|wajib\s+resign|langsung\s+keluar/i,
  /melanggar\s+undang-undang|tuntutan\s+hukum\s+menang/i,
  /dijamin\s+naik\s+gaji/i,
];

export interface GeminiClientLike {
  generateInterpretation(promptPayload: string): Promise<string | undefined>;
}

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
          systemInstruction: SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              compensationSnapshot: { type: Type.STRING },
              salaryPosition: { type: Type.STRING },
              whatNumbersTellYou: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              compensationInsights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              nextMoves: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              limitations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              methodologySummary: { type: Type.STRING },
            },
            required: [
              "compensationSnapshot",
              "salaryPosition",
              "whatNumbersTellYou",
              "compensationInsights",
              "nextMoves",
              "limitations",
              "methodologySummary",
            ],
          },
        },
      });
      return response.text;
    },
  };
}

export function formatIDR(amount: number | null): string {
  if (amount === null || Number.isNaN(amount)) return "Belum diketahui";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function buildDeterministicFallbackInterpretation(params: {
  jobClassification: JobClassificationOutput;
  normalization: CompensationNormalizationOutput;
  calculation: SalaryCalculationOutput;
  reliability: ReliabilityResult;
  fallbackReason?: string | null;
}): InterpretationOutput {
  const { jobClassification, normalization, calculation, reliability, fallbackReason } = params;
  const primaryGroup = calculation.groups.find((g) => g.sourceGroup === calculation.primaryGroup);

  const primaryAmount =
    normalization.primaryMetric === "EFFECTIVE_HOURLY_INCOME"
      ? normalization.effectiveHourlyIncome?.amount ?? null
      : normalization.primaryMetric === "REGULAR_CASH"
        ? normalization.regularCash.amount
        : normalization.fixedCash.amount;

  const metricLabel = normalization.primaryMetric
    ? METRIC_LABELS[normalization.primaryMetric]
    : "Kompensasi Utama";

  const snapshotText =
    primaryAmount !== null
      ? `Kompensasi utamamu (${metricLabel}) tercatat sebesar ${formatIDR(primaryAmount)} per ${normalization.primaryPeriod.toLowerCase()} dengan basis ${normalization.basis}. ${
          normalization.nonCashBenefits.length > 0
            ? `Kamu juga mencatat ${normalization.nonCashBenefits.length} benefit non-tunai secara terpisah.`
            : "Benefit non-tunai tetap dipisahkan dari angka gaji tunai."
        }`
      : "Kompensasi utama belum terisi lengkap sehingga ringkasan nominal tunai belum dapat disimpulkan.";

  let positionText =
    "Belum ada referensi pembanding yang kompatibel untuk melihat posisi gajimu. Data belum cukup bukan berarti gajimu buruk—artinya kita belum punya referensi yang cukup untuk menyimpulkannya.";

  if (primaryGroup && primaryGroup.statistics.median !== null) {
    const groupName = SOURCE_GROUP_LABELS[primaryGroup.sourceGroup];
    const posLabel = POSITION_LABELS[primaryGroup.positionLabel];
    const pctText =
      primaryGroup.percentageDifference !== null
        ? ` (${primaryGroup.percentageDifference >= 0 ? "+" : ""}${primaryGroup.percentageDifference.toFixed(1)}% dari median referensi)`
        : "";
    positionText = `Berdasarkan ${primaryGroup.statistics.n} referensi pada kelompok ${groupName}, posisimu saat ini berada di kategori "${posLabel}" dengan median referensi ${formatIDR(primaryGroup.statistics.median)}${pctText}.`;
  }

  const whatNumbersTellYou: string[] = [];
  if (primaryGroup && primaryGroup.statistics.median !== null) {
    whatNumbersTellYou.push(
      `Median dari ${primaryGroup.statistics.n} referensi ${SOURCE_GROUP_LABELS[primaryGroup.sourceGroup]} adalah ${formatIDR(primaryGroup.statistics.median)}, dengan rentang ${formatIDR(primaryGroup.statistics.min)} hingga ${formatIDR(primaryGroup.statistics.max)}.`
    );
    if (primaryGroup.difference !== null) {
      whatNumbersTellYou.push(
        `Selisih nominalmu terhadap median kelompok referensi tersebut adalah ${primaryGroup.difference >= 0 ? "+" : ""}${formatIDR(primaryGroup.difference)}.`
      );
    }
    if (primaryGroup.rangeMidpointRecords.length > 0) {
      whatNumbersTellYou.push(
        `${primaryGroup.rangeMidpointRecords.length} catatan berasal dari titik tengah rentang (bukan gaji aktual karyawan), sehingga harus dibaca sebagai perkiraan rentang.`
      );
    }
  } else {
    whatNumbersTellYou.push(
      "Saat ini laporan menampilkan Compensation Snapshot dari struktur kompensasimu sendiri tanpa pembanding eksternal."
    );
  }

  const compensationInsights: string[] = [
    `Klasifikasi peran: ${jobClassification.standardizedTitle || "Jabatan belum diisi"} · ${CAREER_LEVEL_LABELS[jobClassification.careerLevel]}.`,
    normalization.annualCashActual.amount !== null
      ? `Pembayaran tahunan aktual yang sudah diterima tercatat sebesar ${formatIDR(normalization.annualCashActual.amount)}.`
      : "Belum ada pembayaran tahunan aktual yang tercatat; estimasi atau ekspektasi tidak digabung ke angka aktual.",
  ];

  const nextMoves: string[] = [];
  if (reliability.level === "INSUFFICIENT_EVIDENCE" || !primaryGroup) {
    nextMoves.push(
      "Tambahkan minimal 3–5 referensi dengan basis Gross/Net dan periode yang sama jika ingin melihat perbandingan posisi gaji."
    );
  } else {
    nextMoves.push(
      "Pastikan referensi pembanding memiliki cakupan tanggung jawab, lokasi, dan basis Gross/Net yang sepadan sebelum dipakai dalam diskusi kompensasi."
    );
  }
  if (normalization.basis === "UNKNOWN") {
    nextMoves.push(
      "Cek kembali slip gaji atau kontrak kerjamu untuk memastikan apakah nominal yang kamu terima bersifat Gross atau Net."
    );
  }
  nextMoves.push(
    "Catat benefit non-tunai dan fasilitas kerjamu sebagai bagian dari nilai paket kerja saat mengevaluasi tawaran atau kenaikan kompensasi."
  );

  const limitations =
    reliability.limitations.length > 0
      ? reliability.limitations
      : [
          "Hasil ini didasarkan pada input dan referensi yang kamu masukkan sendiri, bukan survei pasar kerja nasional.",
        ];

  return {
    compensationSnapshot: snapshotText,
    salaryPosition: positionText,
    whatNumbersTellYou,
    compensationInsights,
    nextMoves,
    limitations,
    methodologySummary: `Analisis menggunakan tingkat bukti "${RELIABILITY_LABELS[reliability.level]}". Setiap kelompok sumber dipisahkan, basis Gross dan Net tidak pernah dicampur, dan nilai kosong dipertahankan sebagai belum diketahui.`,
    source: "DETERMINISTIC_FALLBACK",
    fallbackReason: fallbackReason ?? null,
  };
}

export async function runInterpretationEngine(params: {
  assessmentId: string;
  jobClassification: JobClassificationOutput;
  normalization: CompensationNormalizationOutput;
  calculation: SalaryCalculationOutput;
  reliability: ReliabilityResult;
  geminiClient?: GeminiClientLike | null;
  aiConsentGranted?: boolean;
}): Promise<EngineEnvelope<InterpretationOutput>> {
  const {
    assessmentId,
    jobClassification,
    normalization,
    calculation,
    reliability,
    geminiClient,
    aiConsentGranted = true,
  } = params;

  const warnings: string[] = [];
  const client = geminiClient !== undefined ? geminiClient : createDefaultGeminiClient();

  // Minimized, de-identified deterministic summary for Gemini
  const payloadForAi = {
    role: {
      standardizedTitle: jobClassification.standardizedTitle,
      jobFamily: jobClassification.jobFamily,
      careerLevel: jobClassification.careerLevel,
      careerTrack: jobClassification.careerTrack,
      industry: jobClassification.industry,
    },
    compensation: {
      primaryMetric: normalization.primaryMetric,
      primaryPeriod: normalization.primaryPeriod,
      basis: normalization.basis,
      fixedCash: normalization.fixedCash.amount,
      regularCash: normalization.regularCash.amount,
      annualCashActual: normalization.annualCashActual.amount,
      annualCashProjectedTotal: normalization.annualCashProjectedTotal,
      freelanceNetWorkIncome: normalization.freelanceNetWorkIncome,
      effectiveHourlyIncome: normalization.effectiveHourlyIncome?.amount ?? null,
      nonCashBenefitsCount: normalization.nonCashBenefits.length,
      workFacilitiesCount: normalization.workFacilities.length,
    },
    calculation: {
      primaryGroup: calculation.primaryGroup,
      primaryPositionLabel: calculation.primaryPositionLabel,
      groups: calculation.groups.map((g) => ({
        sourceGroup: g.sourceGroup,
        n: g.statistics.n,
        min: g.statistics.min,
        max: g.statistics.max,
        mean: g.statistics.mean,
        median: g.statistics.median,
        difference: g.difference,
        percentageDifference: g.percentageDifference,
        positionLabel: g.positionLabel,
        rangeMidpointCount: g.rangeMidpointRecords.length,
        outlierCount: g.outliers.length,
      })),
    },
    reliability: {
      level: reliability.level,
      limitations: reliability.limitations,
      dimensions: {
        dataQuality: reliability.dimensions.dataQuality.status,
        benchmarkRelevance: reliability.dimensions.benchmarkRelevance.status,
        statisticalReliability: reliability.dimensions.statisticalReliability.status,
        sourceReliability: reliability.dimensions.sourceReliability.status,
        resultStability: reliability.dimensions.resultStability.status,
      },
    },
  };

  const aiResult = await executeGuardedGeminiCall({
    client,
    aiConsentGranted,
    promptVersion: `salary-interp-${INTERPRETATION_ENGINE_VERSION}`,
    promptPayload: `Jelaskan hasil analisis kompensasi deterministik berikut dalam Bahasa Indonesia sesuai aturan sistem. Gunakan angka persis seperti di JSON tanpa menghitung ulang atau mengarang data:\n${JSON.stringify(
      payloadForAi
    )}`,
    validate: (parsedJson) => {
      const validated = interpretationJsonSchema.parse(parsedJson);
      const allText = [
        validated.compensationSnapshot,
        validated.salaryPosition,
        ...validated.whatNumbersTellYou,
        ...validated.compensationInsights,
        ...validated.nextMoves,
        ...validated.limitations,
        validated.methodologySummary,
      ].join(" ");

      for (const pattern of PROHIBITED_CLAIM_PATTERNS) {
        if (pattern.test(allText)) {
          throw new Error("Respons AI melanggar guardrail klaim deterministik.");
        }
      }
      return validated;
    },
  });

  if (aiResult.ok) {
    const output: InterpretationOutput & { aiMetadata?: AiCallTelemetry } = {
      ...aiResult.data,
      source: "GEMINI",
      fallbackReason: null,
      aiMetadata: aiResult.telemetry,
    };

    return createEnvelope<InterpretationOutput>({
      assessmentId,
      engine: "InterpretationEngine",
      engineVersion: INTERPRETATION_ENGINE_VERSION,
      status: "SUCCESS",
      inputForHash: payloadForAi,
      output,
      warnings,
    });
  }

  warnings.push(`Interpretasi AI fallback (${aiResult.errorReason}); menggunakan fallback deterministik.`);
  const fallback: InterpretationOutput & { aiMetadata?: AiCallTelemetry } = {
    ...buildDeterministicFallbackInterpretation({
      jobClassification,
      normalization,
      calculation,
      reliability,
      fallbackReason: aiResult.errorReason,
    }),
    aiMetadata: aiResult.telemetry,
  };

  return createEnvelope<InterpretationOutput>({
    assessmentId,
    engine: "InterpretationEngine",
    engineVersion: INTERPRETATION_ENGINE_VERSION,
    status: "WARNING",
    inputForHash: payloadForAi,
    output: fallback,
    warnings,
  });
}
