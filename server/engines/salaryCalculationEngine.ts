import type {
  ComparabilityOutput,
  ComparisonReference,
  CompensationNormalizationOutput,
  DescriptiveStatistics,
  EngineEnvelope,
  SalaryCalculationOutput,
  SalaryPositionLabel,
  SourceGroup,
  SourceGroupCalculation,
} from "../../shared/types.ts";
import { SOURCE_TYPE_TO_GROUP } from "../../shared/constants.ts";
import { createEnvelope } from "./utils.ts";

export const SALARY_CALCULATION_ENGINE_VERSION = "1.0.0";

const GROUP_PRIORITY: SourceGroup[] = [
  "ACTUAL_COMPENSATION",
  "OFFERED_COMPENSATION",
  "SURVEY_BENCHMARK",
  "ADVERTISED_SALARY",
  "USER_REPORTED_REFERENCE",
  "ECONOMIC_CONTEXT",
];

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  const sum = values.reduce((acc, value) => acc + value, 0);
  return sum / values.length;
}

export function percentageDifference(
  userValue: number | null,
  referenceMedian: number | null
): number | null {
  if (userValue === null || referenceMedian === null || referenceMedian === 0) {
    return null;
  }
  return ((userValue - referenceMedian) / referenceMedian) * 100;
}

export function computeDescriptiveStatistics(values: number[]): DescriptiveStatistics {
  if (values.length === 0) {
    return { n: 0, min: null, max: null, mean: null, median: null, percentiles: null };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const p25 = sorted.length >= 5 ? percentileLinear(sorted, 0.25) : null;
  const p75 = sorted.length >= 5 ? percentileLinear(sorted, 0.75) : null;

  return {
    n: sorted.length,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    mean: mean(sorted),
    median: median(sorted),
    percentiles: p25 !== null && p75 !== null ? { p25, p75 } : null,
  };
}

function percentileLinear(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function runSalaryCalculationEngine(params: {
  assessmentId: string;
  normalization: CompensationNormalizationOutput;
  comparability: ComparabilityOutput;
  references: ComparisonReference[];
}): EngineEnvelope<SalaryCalculationOutput> {
  const { assessmentId, normalization, comparability, references } = params;
  const warnings: string[] = [];

  const primaryMetric = normalization.primaryMetric ?? "FIXED_CASH";
  const userValue =
    primaryMetric === "EFFECTIVE_HOURLY_INCOME"
      ? normalization.effectiveHourlyIncome?.amount ?? null
      : primaryMetric === "REGULAR_CASH"
        ? normalization.regularCash.amount
        : normalization.fixedCash.amount;

  const assessmentMap = new Map(comparability.assessments.map((a) => [a.recordId, a]));

  // Partition strictly by sourceGroup — NEVER pool different sourceGroups
  const refsByGroup = new Map<SourceGroup, ComparisonReference[]>();
  for (const ref of references) {
    const group = SOURCE_TYPE_TO_GROUP[ref.sourceType] ?? ref.sourceGroup;
    const existing = refsByGroup.get(group) ?? [];
    existing.push(ref);
    refsByGroup.set(group, existing);
  }

  const groups: SourceGroupCalculation[] = [];

  for (const group of GROUP_PRIORITY) {
    const groupRefs = refsByGroup.get(group);
    if (!groupRefs || groupRefs.length === 0) continue;

    const includedValues: number[] = [];
    const includedRecordIds: string[] = [];
    const excludedRecords: Array<{ recordId: string; reason: string }> = [];
    const rangeMidpointRecords: Array<{
      recordId: string;
      min: number;
      max: number;
      midpoint: number;
    }> = [];
    const groupNotes: string[] = [];

    for (const ref of groupRefs) {
      const comp = assessmentMap.get(ref.recordId);
      if (!comp || !comp.compatibleForCalculation) {
        excludedRecords.push({
          recordId: ref.recordId,
          reason: comp?.exclusionReason ?? "Tidak memenuhi syarat komparabilitas.",
        });
        continue;
      }

      const isRange =
        ref.salaryMin !== null &&
        ref.salaryMin !== undefined &&
        ref.salaryMax !== null &&
        ref.salaryMax !== undefined;

      if (isRange) {
        const min = ref.salaryMin!;
        const max = ref.salaryMax!;
        const midpoint = (min + max) / 2;
        // Advertised range counts as ONE range midpoint record, never two actual salary observations
        includedValues.push(midpoint);
        includedRecordIds.push(ref.recordId);
        rangeMidpointRecords.push({ recordId: ref.recordId, min, max, midpoint });
      } else if (ref.amount !== null && ref.amount !== undefined) {
        includedValues.push(ref.amount);
        includedRecordIds.push(ref.recordId);
      } else {
        excludedRecords.push({
          recordId: ref.recordId,
          reason: "Tidak ada nilai nominal.",
        });
      }
    }

    const statistics = computeDescriptiveStatistics(includedValues);

    // Flag potential outliers without deleting them
    const outliers: Array<{ recordId: string; amount: number; reason: string }> = [];
    if (statistics.median !== null && statistics.median > 0 && includedValues.length >= 3) {
      includedRecordIds.forEach((recordId, idx) => {
        const val = includedValues[idx];
        if (val >= statistics.median! * 2) {
          outliers.push({
            recordId,
            amount: val,
            reason: "Nilai >= 2x median kelompok; ditandai sebagai potensi outlier tanpa dihapus otomatis.",
          });
        } else if (val <= statistics.median! * 0.5) {
          outliers.push({
            recordId,
            amount: val,
            reason: "Nilai <= 0.5x median kelompok; ditandai sebagai potensi outlier tanpa dihapus otomatis.",
          });
        }
      });
    }

    const difference =
      userValue !== null && statistics.median !== null ? userValue - statistics.median : null;
    const pctDiff = percentageDifference(userValue, statistics.median);

    let positionLabel: SalaryPositionLabel = "NO_COMPARABLE_REFERENCE";
    if (userValue !== null && statistics.n > 0 && statistics.median !== null) {
      if (statistics.n === 1) {
        if (rangeMidpointRecords.length === 1) {
          const r = rangeMidpointRecords[0];
          positionLabel =
            userValue < r.min
              ? "BELOW_REFERENCE"
              : userValue > r.max
                ? "ABOVE_REFERENCE"
                : "WITHIN_REFERENCE_RANGE";
        } else {
          const refVal = statistics.median;
          const tolerance = refVal * 0.05;
          positionLabel =
            userValue < refVal - tolerance
              ? "BELOW_REFERENCE"
              : userValue > refVal + tolerance
                ? "ABOVE_REFERENCE"
                : "WITHIN_REFERENCE_RANGE";
        }
      } else {
        // Multi-record band: within +/-10% of median or between p25-p75 when available
        const lower = statistics.percentiles?.p25 ?? statistics.median * 0.9;
        const upper = statistics.percentiles?.p75 ?? statistics.median * 1.1;
        if (userValue < lower) {
          positionLabel = "BELOW_REFERENCE";
        } else if (userValue > upper) {
          positionLabel = "ABOVE_REFERENCE";
        } else {
          positionLabel = "WITHIN_REFERENCE_RANGE";
        }
      }
    }

    if (rangeMidpointRecords.length > 0) {
      groupNotes.push(
        `${rangeMidpointRecords.length} catatan memakai titik tengah rentang (midpoint) sebagai 1 observasi rentang, bukan gaji aktual yang diterima karyawan.`
      );
    }
    if (statistics.n > 0 && statistics.n < 5) {
      groupNotes.push(
        `Ukuran sampel kelompok ini kecil (n=${statistics.n}) dan bersifat deskriptif dari referensi yang kamu input.`
      );
    } else if (statistics.n >= 5) {
      groupNotes.push(
        `Sampel berjumlah n=${statistics.n} dari referensi yang dimasukkan; belum otomatis mewakili seluruh pasar kerja.`
      );
    }

    if (outliers.length > 0) {
      warnings.push(
        `Terdeteksi ${outliers.length} potensi outlier pada kelompok ${group}; seluruh data tetap dipertahankan.`
      );
    }

    groups.push({
      sourceGroup: group,
      metric: primaryMetric,
      basis: normalization.basis,
      period: normalization.primaryPeriod,
      userValue,
      statistics,
      difference,
      percentageDifference: pctDiff,
      positionLabel,
      includedRecordIds,
      excludedRecords,
      rangeMidpointRecords,
      outliers,
      notes: groupNotes,
    });
  }

  // Primary group is highest-priority group with n > 0
  const primaryGroupCalc = groups.find((g) => g.statistics.n > 0) ?? null;

  return createEnvelope<SalaryCalculationOutput>({
    assessmentId,
    engine: "SalaryCalculationEngine",
    engineVersion: SALARY_CALCULATION_ENGINE_VERSION,
    status: warnings.length > 0 ? "WARNING" : "SUCCESS",
    inputForHash: { userValue, primaryMetric, comparability, references },
    output: {
      primaryGroup: primaryGroupCalc?.sourceGroup ?? null,
      primaryPositionLabel: primaryGroupCalc?.positionLabel ?? "NO_COMPARABLE_REFERENCE",
      groups,
      crossGroupNotice:
        "Setiap kelompok sumber (gaji aktual, iklan lowongan, offering, survei, pengetahuan pribadi) dihitung terpisah dan tidak digabung dalam satu statistik.",
    },
    warnings,
  });
}
