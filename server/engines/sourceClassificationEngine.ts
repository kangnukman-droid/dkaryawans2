import type {
  ClassifiedSourceRecord,
  ComparisonReference,
  EngineEnvelope,
  SourceClassificationOutput,
  SourceGroup,
} from "../../shared/types.ts";
import { SOURCE_TYPE_TO_GROUP } from "../../shared/constants.ts";
import { createEnvelope } from "./utils.ts";

export const SOURCE_CLASSIFICATION_ENGINE_VERSION = "1.0.0";

const ALL_SOURCE_GROUPS: SourceGroup[] = [
  "ACTUAL_COMPENSATION",
  "ADVERTISED_SALARY",
  "OFFERED_COMPENSATION",
  "SURVEY_BENCHMARK",
  "USER_REPORTED_REFERENCE",
  "ECONOMIC_CONTEXT",
];

export function runSourceClassificationEngine(params: {
  assessmentId: string;
  references: ComparisonReference[];
  referenceDate?: Date;
}): EngineEnvelope<SourceClassificationOutput> {
  const { assessmentId, references, referenceDate = new Date() } = params;
  const warnings: string[] = [];

  const recordsByGroup: Record<SourceGroup, ClassifiedSourceRecord[]> = {
    ACTUAL_COMPENSATION: [],
    ADVERTISED_SALARY: [],
    OFFERED_COMPENSATION: [],
    SURVEY_BENCHMARK: [],
    USER_REPORTED_REFERENCE: [],
    ECONOMIC_CONTEXT: [],
  };

  const groupCounts: Record<SourceGroup, number> = {
    ACTUAL_COMPENSATION: 0,
    ADVERTISED_SALARY: 0,
    OFFERED_COMPENSATION: 0,
    SURVEY_BENCHMARK: 0,
    USER_REPORTED_REFERENCE: 0,
    ECONOMIC_CONTEXT: 0,
  };

  const employerCounts = new Map<string, number>();
  const freshnessWarnings: string[] = [];
  const employerConcentrationWarnings: string[] = [];

  for (const ref of references) {
    const sourceGroup = SOURCE_TYPE_TO_GROUP[ref.sourceType] ?? ref.sourceGroup;
    const isRangeRecord =
      ref.salaryMin !== null &&
      ref.salaryMin !== undefined &&
      ref.salaryMax !== null &&
      ref.salaryMax !== undefined;

    const representativeAmount = isRangeRecord
      ? Math.round(((ref.salaryMin ?? 0) + (ref.salaryMax ?? 0)) / 2)
      : ref.amount ?? null;

    const { months, status: freshnessStatus } = evaluateFreshness(ref.sourceDate, referenceDate);

    if (freshnessStatus === "UNDATED") {
      freshnessWarnings.push(
        `Referensi "${ref.jobTitle || ref.sourceName || ref.recordId}" tidak mencantumkan tanggal sumber.`
      );
    } else if (freshnessStatus === "STALE") {
      freshnessWarnings.push(
        `Referensi "${ref.jobTitle || ref.sourceName || ref.recordId}" berusia lebih dari 24 bulan (${months} bulan).`
      );
    }

    const employerKey = (ref.employerIdentifier ?? "").trim().toLowerCase();
    if (employerKey) {
      employerCounts.set(employerKey, (employerCounts.get(employerKey) ?? 0) + 1);
    }

    let evidenceType: ClassifiedSourceRecord["evidenceType"] = "SELF_REPORTED";
    let verificationLevel: ClassifiedSourceRecord["verificationLevel"] = "UNVERIFIED_USER_INPUT";
    let methodologyTransparency: ClassifiedSourceRecord["methodologyTransparency"] = "NONE";

    switch (sourceGroup) {
      case "ACTUAL_COMPENSATION":
        evidenceType = "PRIMARY_ACTUAL";
        verificationLevel = ref.sourceUrl ? "DOCUMENTED_INPUT" : "UNVERIFIED_USER_INPUT";
        break;
      case "ADVERTISED_SALARY":
        evidenceType = "ADVERTISED_OFFER";
        verificationLevel = ref.sourceUrl || ref.sourceName ? "DOCUMENTED_INPUT" : "UNVERIFIED_USER_INPUT";
        break;
      case "OFFERED_COMPENSATION":
        evidenceType = "OFFER_DOCUMENT";
        verificationLevel = ref.sourceName || ref.sourceDate ? "DOCUMENTED_INPUT" : "UNVERIFIED_USER_INPUT";
        break;
      case "SURVEY_BENCHMARK":
        evidenceType = "PUBLISHED_SURVEY";
        verificationLevel = ref.publisher ? "VERIFIED_SURVEY" : "UNVERIFIED_USER_INPUT";
        methodologyTransparency =
          ref.methodology && ref.sampleSize ? "HIGH" : ref.methodology || ref.publisher ? "PARTIAL" : "NONE";
        break;
      case "USER_REPORTED_REFERENCE":
        evidenceType = "SELF_REPORTED";
        verificationLevel = "UNVERIFIED_USER_INPUT";
        break;
      case "ECONOMIC_CONTEXT":
        evidenceType = "MACRO_CONTEXT";
        verificationLevel = ref.publisher || ref.sourceName ? "DOCUMENTED_INPUT" : "UNVERIFIED_USER_INPUT";
        methodologyTransparency = ref.methodology ? "PARTIAL" : "NONE";
        break;
    }

    const classified: ClassifiedSourceRecord = {
      recordId: ref.recordId,
      sourceType: ref.sourceType,
      sourceGroup,
      evidenceType,
      verificationLevel,
      methodologyTransparency,
      freshnessMonths: months,
      freshnessStatus,
      licensing: ref.licensing ?? null,
      isRangeRecord,
      representativeAmount,
      employerIdentifier: ref.employerIdentifier ?? null,
    };

    recordsByGroup[sourceGroup].push(classified);
    groupCounts[sourceGroup] += 1;
  }

  for (const [emp, count] of employerCounts.entries()) {
    if (count >= 2 && references.length >= 2 && count === references.length) {
      employerConcentrationWarnings.push(
        `Seluruh referensi (${count}) berasal dari satu pemberi kerja/sumber (${emp}); terdapat risiko konsentrasi sampel.`
      );
    } else if (count >= 3) {
      employerConcentrationWarnings.push(
        `${count} referensi berasal dari sumber/perusahaan yang sama (${emp}).`
      );
    }
  }

  if (freshnessWarnings.length > 0) {
    warnings.push(`${freshnessWarnings.length} referensi tidak bertanggal atau berusia > 24 bulan.`);
  }
  if (employerConcentrationWarnings.length > 0) {
    warnings.push(...employerConcentrationWarnings);
  }

  const activeGroups = ALL_SOURCE_GROUPS.filter((g) => groupCounts[g] > 0);
  if (activeGroups.length > 1) {
    warnings.push(
      `Terdapat ${activeGroups.length} kelompok sumber berbeda; masing-masing dianalisis terpisah tanpa digabung.`
    );
  }

  return createEnvelope<SourceClassificationOutput>({
    assessmentId,
    engine: "SourceClassificationEngine",
    engineVersion: SOURCE_CLASSIFICATION_ENGINE_VERSION,
    status: warnings.length > 0 ? "WARNING" : "SUCCESS",
    inputForHash: references,
    output: {
      recordsByGroup,
      groupCounts,
      employerConcentrationWarnings,
      freshnessWarnings,
    },
    warnings,
  });
}

function evaluateFreshness(
  sourceDate: string | null | undefined,
  referenceDate: Date
): { months: number | null; status: ClassifiedSourceRecord["freshnessStatus"] } {
  if (!sourceDate || !sourceDate.trim()) {
    return { months: null, status: "UNDATED" };
  }
  const clean = sourceDate.trim();
  const yearMonthMatch = clean.match(/^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/);
  if (!yearMonthMatch) {
    const parsed = new Date(clean);
    if (Number.isNaN(parsed.getTime())) {
      return { months: null, status: "UNDATED" };
    }
    const diffMonths =
      (referenceDate.getFullYear() - parsed.getFullYear()) * 12 +
      (referenceDate.getMonth() - parsed.getMonth());
    const clamped = Math.max(0, diffMonths);
    return {
      months: clamped,
      status: clamped <= 12 ? "RECENT" : clamped <= 24 ? "AGING" : "STALE",
    };
  }

  const year = Number(yearMonthMatch[1]);
  const month = yearMonthMatch[2] ? Number(yearMonthMatch[2]) - 1 : 6;
  const diffMonths =
    (referenceDate.getFullYear() - year) * 12 + (referenceDate.getMonth() - month);
  const clamped = Math.max(0, diffMonths);
  return {
    months: clamped,
    status: clamped <= 12 ? "RECENT" : clamped <= 24 ? "AGING" : "STALE",
  };
}
