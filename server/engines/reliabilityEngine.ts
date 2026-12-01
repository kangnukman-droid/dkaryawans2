import type {
  ComparabilityOutput,
  CompensationNormalizationOutput,
  EngineEnvelope,
  InputEngineOutput,
  JobClassificationOutput,
  ReliabilityDimensionAssessment,
  ReliabilityLevel,
  ReliabilityResult,
  SalaryCalculationOutput,
  SourceClassificationOutput,
} from "../../shared/types.ts";
import { createEnvelope } from "./utils.ts";

export const RELIABILITY_ENGINE_VERSION = "1.0.0";

// Explicit uncalibrated configuration items (not hard market cutoffs)
export const RELIABILITY_CONFIG = {
  calibrated: false,
  calibrationNote:
    "Ambang evaluasi bukti ini bersifat konfigurasi awal yang belum dikalibrasi secara empiris untuk seluruh sektor kerja Indonesia.",
  smallSampleCeiling: 5,
};

export function runReliabilityEngine(params: {
  assessmentId: string;
  inputOutput: InputEngineOutput;
  jobClassification: JobClassificationOutput;
  normalization: CompensationNormalizationOutput;
  sourceClassification: SourceClassificationOutput;
  comparability: ComparabilityOutput;
  calculation: SalaryCalculationOutput;
}): EngineEnvelope<ReliabilityResult> {
  const {
    assessmentId,
    inputOutput,
    jobClassification,
    normalization,
    sourceClassification,
    comparability,
    calculation,
  } = params;

  const limitations: string[] = [];
  const warnings: string[] = [];

  // 1. Data Quality
  const dataQualityFactors: string[] = [];
  let dataQualityStatus: ReliabilityDimensionAssessment["status"] = "STRONG";
  if (normalization.basis === "UNKNOWN") {
    dataQualityStatus = "LIMITED";
    dataQualityFactors.push("Basis Gross/Net kompensasi pengguna belum diketahui.");
    limitations.push("Basis Gross/Net belum jelas sehingga pembandingan langsung dengan referensi dibatasi.");
  } else {
    dataQualityFactors.push(`Basis kompensasi (${normalization.basis}) dan frekuensi (${normalization.primaryPeriod}) tercatat.`);
  }
  if (inputOutput.unknownFields.length > 0) {
    if (dataQualityStatus === "STRONG") dataQualityStatus = "MODERATE";
    dataQualityFactors.push(`${inputOutput.unknownFields.length} field opsional/sekunder berstatus Belum Tahu.`);
  }
  if (jobClassification.classificationConfidence === "LOW" || jobClassification.classificationConfidence === "UNCLASSIFIED") {
    if (dataQualityStatus === "STRONG") dataQualityStatus = "MODERATE";
    dataQualityFactors.push("Klasifikasi peran atau level karier masih terbatas.");
  }

  // 2. Benchmark Relevance
  const primaryGroupCalc = calculation.groups.find((g) => g.sourceGroup === calculation.primaryGroup);
  const totalComparable = primaryGroupCalc?.statistics.n ?? 0;
  const comparableAssessments = comparability.assessments.filter((a) => a.compatibleForCalculation);
  const directMatches = comparableAssessments.filter((a) => a.decision === "DIRECTLY_COMPARABLE").length;

  let benchmarkRelevanceStatus: ReliabilityDimensionAssessment["status"] = "INSUFFICIENT";
  const benchmarkRelevanceFactors: string[] = [];
  if (totalComparable === 0) {
    benchmarkRelevanceStatus = "INSUFFICIENT";
    benchmarkRelevanceFactors.push("Tidak ada referensi yang kompatibel pada basis, periode, dan metrik yang sama.");
  } else if (directMatches > 0 && directMatches === comparableAssessments.length) {
    benchmarkRelevanceStatus = "STRONG";
    benchmarkRelevanceFactors.push("Seluruh referensi terpakai selaras langsung dengan profil pengguna.");
  } else {
    benchmarkRelevanceStatus = "MODERATE";
    benchmarkRelevanceFactors.push(
      `${directMatches} dari ${comparableAssessments.length} referensi kompatibel selaras langsung; sisanya perlu penyesuaian konteks.`
    );
  }

  // 3. Statistical Reliability (NEVER treat n=5 as automatically representative)
  let statisticalStatus: ReliabilityDimensionAssessment["status"] = "INSUFFICIENT";
  const statisticalFactors: string[] = [];
  if (totalComparable === 0) {
    statisticalStatus = "INSUFFICIENT";
    statisticalFactors.push("Belum ada observasi pembanding yang dapat dihitung.");
  } else if (totalComparable === 1) {
    statisticalStatus = "LIMITED";
    statisticalFactors.push("Hanya tersedia 1 referensi; bersifat deskriptif tunggal, bukan sebaran statistik.");
    limitations.push("Hanya ada 1 referensi pembanding—tidak dapat menggambarkan rentang pasar.");
  } else if (totalComparable < RELIABILITY_CONFIG.smallSampleCeiling) {
    statisticalStatus = "LIMITED";
    statisticalFactors.push(
      `Ukuran sampel kecil (n=${totalComparable}); hanya ringkasan deskriptif atas referensi yang diinput.`
    );
    limitations.push(`Sampel masih kecil (n=${totalComparable}) sehingga belum representatif terhadap pasar.`);
  } else {
    statisticalStatus = "MODERATE";
    statisticalFactors.push(
      `Tersedia n=${totalComparable} referensi pada kelompok utama; tetap merupakan sampel input pengguna dan belum otomatis representatif terhadap keseluruhan pasar.`
    );
    limitations.push(
      `Meski berjumlah n=${totalComparable}, data berasal dari referensi yang dimasukkan dan belum tentu mewakili pasar kerja secara luas.`
    );
  }

  // 4. Source Reliability
  const activeRecords = calculation.primaryGroup
    ? sourceClassification.recordsByGroup[calculation.primaryGroup]
    : [];
  const hasVerifiedSurvey = activeRecords.some((r) => r.verificationLevel === "VERIFIED_SURVEY");
  const hasOnlyUserReported =
    activeRecords.length > 0 &&
    activeRecords.every((r) => r.verificationLevel === "UNVERIFIED_USER_INPUT");
  const hasOnlyAdvertised = calculation.primaryGroup === "ADVERTISED_SALARY";

  let sourceStatus: ReliabilityDimensionAssessment["status"] = "INSUFFICIENT";
  const sourceFactors: string[] = [];
  if (activeRecords.length === 0) {
    sourceStatus = "INSUFFICIENT";
    sourceFactors.push("Belum ada sumber referensi aktif.");
  } else if (hasVerifiedSurvey) {
    sourceStatus = "STRONG";
    sourceFactors.push("Menggunakan survei gaji dengan penerbit dan metodologi terdokumentasi.");
  } else if (hasOnlyAdvertised) {
    sourceStatus = "MODERATE";
    sourceFactors.push("Menggunakan iklan lowongan kerja (gaji yang diiklankan, bukan gaji aktual karyawan).");
    limitations.push("Iklan lowongan mencerminkan penawaran yang diiklankan, bukan kompensasi aktual yang diterima.");
  } else if (hasOnlyUserReported) {
    sourceStatus = "LIMITED";
    sourceFactors.push("Seluruh referensi berupa input mandiri tanpa verifikasi dokumen atau metodologi survei.");
    limitations.push("Referensi bersumber dari input mandiri tanpa verifikasi independen.");
  } else {
    sourceStatus = "MODERATE";
    sourceFactors.push("Terdapat dokumentasi sumber sebagian (tautan/penerbit/tanggal).");
  }

  if (sourceClassification.employerConcentrationWarnings.length > 0) {
    if (sourceStatus === "STRONG") sourceStatus = "MODERATE";
    sourceFactors.push(...sourceClassification.employerConcentrationWarnings);
    limitations.push(...sourceClassification.employerConcentrationWarnings);
  }
  if (sourceClassification.freshnessWarnings.length > 0) {
    if (sourceStatus === "STRONG") sourceStatus = "MODERATE";
    sourceFactors.push("Sebagian atau seluruh sumber tidak mencantumkan tanggal atau sudah cukup lama.");
    limitations.push(...sourceClassification.freshnessWarnings);
  }

  // 5. Result Stability
  let stabilityStatus: ReliabilityDimensionAssessment["status"] = "INSUFFICIENT";
  const stabilityFactors: string[] = [];
  const outlierCount = primaryGroupCalc?.outliers.length ?? 0;
  if (totalComparable === 0) {
    stabilityStatus = "INSUFFICIENT";
    stabilityFactors.push("Belum ada perbandingan sehingga stabilitas posisi belum dapat dievaluasi.");
  } else if (totalComparable < 3 || outlierCount > 0) {
    stabilityStatus = "LIMITED";
    if (totalComparable < 3) {
      stabilityFactors.push("Menambah atau mengubah 1 referensi saja dapat menggeser median secara signifikan.");
    }
    if (outlierCount > 0) {
      stabilityFactors.push(`Terdapat ${outlierCount} nilai ekstrem (outlier) yang memengaruhi sebaran.`);
    }
  } else {
    stabilityStatus = "MODERATE";
    stabilityFactors.push("Median relatif lebih tahan terhadap nilai ekstrem dibanding rata-rata, namun tetap sensitif pada sampel terbatas.");
  }

  // Overall descriptive evidence level (NO arbitrary 0-100 score!)
  let level: ReliabilityLevel = "INSUFFICIENT_EVIDENCE";
  if (totalComparable === 0 || normalization.fixedCash.amount === null && normalization.freelanceNetWorkIncome === null) {
    level = "INSUFFICIENT_EVIDENCE";
  } else if (
    totalComparable >= RELIABILITY_CONFIG.smallSampleCeiling &&
    hasVerifiedSurvey &&
    sourceClassification.employerConcentrationWarnings.length === 0 &&
    sourceClassification.freshnessWarnings.length === 0 &&
    dataQualityStatus === "STRONG"
  ) {
    level = "STRONGER_BENCHMARK_EVIDENCE";
  } else if (
    totalComparable >= 3 &&
    !hasOnlyUserReported &&
    dataQualityStatus !== "LIMITED" &&
    sourceClassification.employerConcentrationWarnings.length === 0
  ) {
    level = "QUALIFIED_COMPARISON";
  } else {
    level = "DESCRIPTIVE_RESULT";
  }

  if (level === "INSUFFICIENT_EVIDENCE") {
    warnings.push("Bukti pembanding belum memadai; hasil berfokus pada Compensation Snapshot.");
  }

  return createEnvelope<ReliabilityResult>({
    assessmentId,
    engine: "ReliabilityEngine",
    engineVersion: RELIABILITY_ENGINE_VERSION,
    status: warnings.length > 0 ? "WARNING" : "SUCCESS",
    inputForHash: {
      inputStatus: inputOutput.overallStatus,
      jobClassification,
      normalizationBasis: normalization.basis,
      totalComparable,
      sourceClassification: sourceClassification.groupCounts,
      outliers: outlierCount,
    },
    output: {
      level,
      dimensions: {
        dataQuality: { status: dataQualityStatus, summary: summarizeDim(dataQualityStatus), factors: dataQualityFactors },
        benchmarkRelevance: {
          status: benchmarkRelevanceStatus,
          summary: summarizeDim(benchmarkRelevanceStatus),
          factors: benchmarkRelevanceFactors,
        },
        statisticalReliability: {
          status: statisticalStatus,
          summary: summarizeDim(statisticalStatus),
          factors: statisticalFactors,
        },
        sourceReliability: { status: sourceStatus, summary: summarizeDim(sourceStatus), factors: sourceFactors },
        resultStability: { status: stabilityStatus, summary: summarizeDim(stabilityStatus), factors: stabilityFactors },
      },
      limitations: Array.from(new Set(limitations)),
      calibrationNotice: RELIABILITY_CONFIG.calibrationNote,
    },
    warnings,
  });
}

function summarizeDim(status: ReliabilityDimensionAssessment["status"]): string {
  switch (status) {
    case "STRONG":
      return "Memadai";
    case "MODERATE":
      return "Cukup dengan Catatan";
    case "LIMITED":
      return "Terbatas";
    case "INSUFFICIENT":
      return "Belum Memadai";
  }
}
