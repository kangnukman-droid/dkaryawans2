import type {
  ComparabilityDecision,
  ComparabilityOutput,
  ComparisonReference,
  CompensationNormalizationOutput,
  DimensionMatch,
  EmploymentProfile,
  EngineEnvelope,
  JobClassificationOutput,
  ReferenceComparabilityAssessment,
  SourceClassificationOutput,
  SourceGroup,
} from "../../shared/types.ts";
import { SOURCE_TYPE_TO_GROUP } from "../../shared/constants.ts";
import { createEnvelope } from "./utils.ts";

export const COMPARABILITY_ENGINE_VERSION = "1.0.0";

const CAREER_LEVEL_ORDER: Record<string, number> = {
  L1: 1,
  L2: 2,
  L3: 3,
  L4: 4,
  L5: 5,
  L6: 6,
  L7: 7,
};

export function runComparabilityEngine(params: {
  assessmentId: string;
  profile: EmploymentProfile;
  jobClassification: JobClassificationOutput;
  normalization: CompensationNormalizationOutput;
  sourceClassification: SourceClassificationOutput;
  references: ComparisonReference[];
}): EngineEnvelope<ComparabilityOutput> {
  const {
    assessmentId,
    profile,
    jobClassification,
    normalization,
    references,
  } = params;

  const warnings: string[] = [];
  const assessments: ReferenceComparabilityAssessment[] = [];

  const comparableCountByGroup: Record<SourceGroup, number> = {
    ACTUAL_COMPENSATION: 0,
    ADVERTISED_SALARY: 0,
    OFFERED_COMPENSATION: 0,
    SURVEY_BENCHMARK: 0,
    USER_REPORTED_REFERENCE: 0,
    ECONOMIC_CONTEXT: 0,
  };

  const excludedCountByGroup: Record<SourceGroup, number> = {
    ACTUAL_COMPENSATION: 0,
    ADVERTISED_SALARY: 0,
    OFFERED_COMPENSATION: 0,
    SURVEY_BENCHMARK: 0,
    USER_REPORTED_REFERENCE: 0,
    ECONOMIC_CONTEXT: 0,
  };

  const userMetric = normalization.primaryMetric ?? "FIXED_CASH";
  const userBasis = normalization.basis;
  const userPeriod = normalization.primaryPeriod;

  for (const ref of references) {
    const sourceGroup = SOURCE_TYPE_TO_GROUP[ref.sourceType] ?? ref.sourceGroup;

    // 1. Job family
    const jobFamilyDim: DimensionMatch =
      !ref.jobFamily || jobClassification.jobFamily === "UNCLASSIFIED"
        ? "UNKNOWN"
        : ref.jobFamily === jobClassification.jobFamily
          ? "MATCH"
          : "MISMATCH";

    // 2. Responsibility (checked via career level or explicit title proximity when available)
    const responsibilityDim: DimensionMatch =
      ref.jobTitle && profile.jobTitle
        ? titlesShareKeyword(ref.jobTitle, profile.jobTitle)
          ? "MATCH"
          : jobFamilyDim === "MATCH"
            ? "PARTIAL"
            : "UNKNOWN"
        : "UNKNOWN";

    // 3. Career level
    let careerLevelDim: DimensionMatch = "UNKNOWN";
    if (
      ref.careerLevel &&
      ref.careerLevel !== "UNCLASSIFIED" &&
      jobClassification.careerLevel !== "UNCLASSIFIED"
    ) {
      const diff = Math.abs(
        (CAREER_LEVEL_ORDER[ref.careerLevel] ?? 0) -
          (CAREER_LEVEL_ORDER[jobClassification.careerLevel] ?? 0)
      );
      careerLevelDim = diff === 0 ? "MATCH" : diff === 1 ? "PARTIAL" : "MISMATCH";
    }

    // 4. Industry
    const industryDim: DimensionMatch =
      !ref.industry || !profile.industry
        ? "UNKNOWN"
        : ref.industry.trim().toLowerCase() === profile.industry.trim().toLowerCase()
          ? "MATCH"
          : "PARTIAL";

    // 5. Location
    let locationDim: DimensionMatch = "UNKNOWN";
    if (ref.location && (profile.city || profile.province)) {
      const refLoc = ref.location.trim().toLowerCase();
      const city = (profile.city ?? "").trim().toLowerCase();
      const prov = (profile.province ?? "").trim().toLowerCase();
      if (city && refLoc.includes(city)) {
        locationDim = "MATCH";
      } else if (prov && refLoc.includes(prov)) {
        locationDim = "PARTIAL";
      } else {
        locationDim = "MISMATCH";
      }
    }

    // 6. Gross / Net basis — STRICT: no cross-basis comparison
    let grossNetDim: "MATCH" | "MISMATCH" | "UNKNOWN" = "UNKNOWN";
    if (userBasis === "UNKNOWN" || ref.basis === "UNKNOWN") {
      grossNetDim = "UNKNOWN";
    } else if (userBasis === ref.basis) {
      grossNetDim = "MATCH";
    } else {
      grossNetDim = "MISMATCH";
    }

    // 7. Compensation definition (metric + period)
    const refMetric = ref.metric ?? "FIXED_CASH";
    const periodMatches = ref.period === userPeriod;
    const metricMatches =
      refMetric === userMetric ||
      (refMetric === "FIXED_CASH" && userMetric === "REGULAR_CASH" && normalization.regularCash.amount === normalization.fixedCash.amount);

    let compDefDim: "MATCH" | "MISMATCH" | "UNKNOWN" = "MATCH";
    if (!periodMatches || !metricMatches) {
      compDefDim = "MISMATCH";
    }

    // 8. Employment model
    const empModelDim: DimensionMatch =
      !ref.employmentStatus || !profile.employmentStatus
        ? "UNKNOWN"
        : ref.employmentStatus === profile.employmentStatus
          ? "MATCH"
          : "PARTIAL";

    // 9. Source compatibility (within its own group; ECONOMIC_CONTEXT is CONTEXT_ONLY)
    const sourceCompatibility: "MATCH" | "CONTEXT_ONLY" | "MISMATCH" =
      sourceGroup === "ECONOMIC_CONTEXT" ? "CONTEXT_ONLY" : "MATCH";

    // Decision logic
    const hasValue =
      (ref.amount !== null && ref.amount !== undefined) ||
      (ref.salaryMin !== null &&
        ref.salaryMin !== undefined &&
        ref.salaryMax !== null &&
        ref.salaryMax !== undefined);

    let decision: ComparabilityDecision = "DIRECTLY_COMPARABLE";
    let compatibleForCalculation = true;
    let exclusionReason: string | null = null;
    const explanationParts: string[] = [];

    if (!hasValue) {
      decision = "INSUFFICIENT_INFORMATION";
      compatibleForCalculation = false;
      exclusionReason = "Referensi tidak memiliki nilai nominal maupun rentang.";
      explanationParts.push(exclusionReason);
    } else if (sourceCompatibility === "CONTEXT_ONLY") {
      decision = "CONTEXTUAL_REFERENCE";
      compatibleForCalculation = false;
      exclusionReason = "Konteks ekonomi/makro hanya ditampilkan sebagai konteks, bukan benchmark level jabatan.";
      explanationParts.push(exclusionReason);
    } else if (grossNetDim === "MISMATCH") {
      decision = "NOT_COMPARABLE";
      compatibleForCalculation = false;
      exclusionReason = `Basis tidak cocok (Pengguna: ${userBasis}, Referensi: ${ref.basis}). Gross dan Net tidak boleh dibandingkan langsung.`;
      explanationParts.push(exclusionReason);
    } else if (grossNetDim === "UNKNOWN") {
      decision = "INSUFFICIENT_INFORMATION";
      compatibleForCalculation = false;
      exclusionReason = "Basis Gross/Net belum diketahui pada data pengguna atau referensi.";
      explanationParts.push(exclusionReason);
    } else if (compDefDim === "MISMATCH") {
      decision = "NOT_COMPARABLE";
      compatibleForCalculation = false;
      exclusionReason = !periodMatches
        ? `Periode tidak cocok (${ref.period} vs ${userPeriod}). Tidak dilakukan konversi otomatis.`
        : `Definisi metrik tidak cocok (${refMetric} vs ${userMetric}).`;
      explanationParts.push(exclusionReason);
    } else if (jobFamilyDim === "MISMATCH") {
      decision = "NOT_COMPARABLE";
      compatibleForCalculation = false;
      exclusionReason = "Rumpun pekerjaan berbeda dengan profil pengguna.";
      explanationParts.push(exclusionReason);
    } else if (careerLevelDim === "MISMATCH") {
      decision = "CONTEXTUAL_REFERENCE";
      compatibleForCalculation = false;
      exclusionReason = "Level karier berbeda jauh (>1 tingkat) sehingga hanya menjadi konteks.";
      explanationParts.push(exclusionReason);
    } else if (
      jobFamilyDim === "UNKNOWN" &&
      careerLevelDim === "UNKNOWN" &&
      locationDim === "UNKNOWN"
    ) {
      decision = "COMPARABLE_WITH_ADJUSTMENTS";
      compatibleForCalculation = true;
      explanationParts.push("Basis dan periode cocok, namun metadata peran/lokasi referensi masih minimal.");
    } else if (
      careerLevelDim === "PARTIAL" ||
      locationDim === "MISMATCH" ||
      locationDim === "PARTIAL" ||
      industryDim === "PARTIAL" ||
      empModelDim === "PARTIAL"
    ) {
      decision = "COMPARABLE_WITH_ADJUSTMENTS";
      compatibleForCalculation = true;
      explanationParts.push("Cocok pada basis & definisi, dengan perbedaan konteks lokasi/industri/level terdekat.");
    } else {
      decision = "DIRECTLY_COMPARABLE";
      compatibleForCalculation = true;
      explanationParts.push("Selaras pada rumpun, basis Gross/Net, periode, dan definisi kompensasi.");
    }

    if (compatibleForCalculation) {
      comparableCountByGroup[sourceGroup] += 1;
    } else {
      excludedCountByGroup[sourceGroup] += 1;
    }

    assessments.push({
      recordId: ref.recordId,
      sourceGroup,
      decision,
      dimensions: {
        jobFamily: jobFamilyDim,
        responsibility: responsibilityDim,
        careerLevel: careerLevelDim,
        industry: industryDim,
        location: locationDim,
        grossNet: grossNetDim,
        compensationDefinition: compDefDim,
        employmentModel: empModelDim,
        sourceCompatibility,
      },
      compatibleForCalculation,
      exclusionReason,
      explanation: explanationParts.join(" "),
    });
  }

  const totalExcluded = Object.values(excludedCountByGroup).reduce((a, b) => a + b, 0);
  if (totalExcluded > 0) {
    warnings.push(
      `${totalExcluded} referensi tidak dimasukkan ke kalkulasi langsung karena perbedaan basis Gross/Net, periode, definisi metrik, atau sifat kontekstual.`
    );
  }

  return createEnvelope<ComparabilityOutput>({
    assessmentId,
    engine: "ComparabilityEngine",
    engineVersion: COMPARABILITY_ENGINE_VERSION,
    status: warnings.length > 0 ? "WARNING" : "SUCCESS",
    inputForHash: {
      jobFamily: jobClassification.jobFamily,
      careerLevel: jobClassification.careerLevel,
      userMetric,
      userBasis,
      userPeriod,
      references,
    },
    output: {
      assessments,
      comparableCountByGroup,
      excludedCountByGroup,
    },
    warnings,
  });
}

function titlesShareKeyword(a: string, b: string): boolean {
  const stopWords = new Set(["staff", "staf", "senior", "junior", "officer", "dan", "the", "of"]);
  const wordsA = a
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));
  const wordsB = new Set(
    b
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stopWords.has(w))
  );
  return wordsA.some((w) => wordsB.has(w));
}
