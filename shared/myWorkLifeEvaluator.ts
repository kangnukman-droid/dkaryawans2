import type { AssessmentRecord, SalaryReport } from "./types.ts";
import type { WorkplaceAssessmentSession, WorkplaceReport } from "./workplaceTypes.ts";
import type { CareerAssessmentSession, CareerReport } from "./careerTypes.ts";
import { isArchivedCareerVersion } from "./careerConstants.ts";

export type ModuleCompletionState =
  | "VALID"
  | "PARTIAL_OR_DRAFT"
  | "LEGACY_ARCHIVE_ONLY"
  | "INVALID_OR_BLOCKED"
  | "NOT_STARTED";

export interface ModuleCompletionSummary {
  module: "SALARY" | "WORKPLACE" | "CAREER";
  state: ModuleCompletionState;
  countsTowardFullReport: boolean;
  stale: boolean;
  staleReason: string | null;
  latestSessionId: string | null;
  latestReportCreatedAt: string | null;
  questionnaireVersion: string | null;
}

export interface MyWorkLifeCompletionEvaluation {
  completedCount: number;
  totalModules: 3;
  isComplete: boolean;
  completedModules: {
    salary: boolean;
    workplace: boolean;
    career: boolean;
  };
  moduleSummaries: {
    salary: ModuleCompletionSummary;
    workplace: ModuleCompletionSummary;
    career: ModuleCompletionSummary;
  };
  selectedSalarySession: AssessmentRecord | null;
  selectedWorkplaceSession: WorkplaceAssessmentSession | null;
  selectedCareerSession: CareerAssessmentSession | null;
  legacyCareerArchiveSession: CareerAssessmentSession | null;
}

function isWorkplaceReliabilityValid(status: WorkplaceAssessmentSession["latestReliabilityStatus"]): boolean {
  return status === "DESCRIPTIVE_RESULT" || status === "QUALIFIED_INTERPRETATION";
}

function isCareerReliabilityValid(status: CareerAssessmentSession["latestReliabilityStatus"]): boolean {
  return status === "DESCRIPTIVE_RESULT" || status === "QUALIFIED_INTERPRETATION";
}

export function evaluateMyWorkLifeCompletion(params: {
  assessments: AssessmentRecord[];
  workplaceSessions: WorkplaceAssessmentSession[];
  careerSessions: CareerAssessmentSession[];
  salaryReportsByAssessmentId?: Record<string, SalaryReport[]>;
  workplaceReportsBySessionId?: Record<string, WorkplaceReport[]>;
  careerReportsBySessionId?: Record<string, CareerReport[]>;
}): MyWorkLifeCompletionEvaluation {
  const {
    assessments,
    workplaceSessions,
    careerSessions,
    salaryReportsByAssessmentId,
    workplaceReportsBySessionId,
    careerReportsBySessionId,
  } = params;

  // 1. SALARY CHECK (real non-synthetic only)
  const realSalaries = assessments
    .filter((a) => a.assessmentType === "SALARY_CHECK" && !a.isSyntheticDemo)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const validSalary =
    realSalaries.find((a) => {
      if (a.status !== "COMPLETED" || !a.latestReportId) return false;
      if (!salaryReportsByAssessmentId) return true;
      const reps = salaryReportsByAssessmentId[a.id] ?? [];
      return reps.some((r) => !r.isSyntheticDemo && !r.pipeline.blocked);
    }) ?? null;

  let salaryStale = false;
  let salaryStaleReason: string | null = null;
  let salaryReportCreatedAt: string | null = null;

  if (validSalary) {
    const matchedSalaryReport = salaryReportsByAssessmentId?.[validSalary.id]?.[0] ?? null;
    salaryReportCreatedAt = matchedSalaryReport?.createdAt ?? validSalary.updatedAt;
    const newerDraft = realSalaries.find(
      (a) => a.id !== validSalary.id && a.status === "DRAFT" && a.updatedAt > validSalary.updatedAt
    );
    if (newerDraft) {
      salaryStale = true;
      salaryStaleReason = "Terdapat draf Salary Check lebih baru yang belum dianalisis.";
    } else if (matchedSalaryReport && validSalary.updatedAt > matchedSalaryReport.createdAt) {
      salaryStale = true;
      salaryStaleReason = "Input Salary Check diubah setelah laporan terakhir diterbitkan.";
    }
  }

  const salarySummary: ModuleCompletionSummary = {
    module: "SALARY",
    state: validSalary
      ? "VALID"
      : realSalaries.length > 0
        ? "PARTIAL_OR_DRAFT"
        : "NOT_STARTED",
    countsTowardFullReport: Boolean(validSalary),
    stale: salaryStale,
    staleReason: salaryStaleReason,
    latestSessionId: validSalary?.id ?? realSalaries[0]?.id ?? null,
    latestReportCreatedAt: salaryReportCreatedAt,
    questionnaireVersion: "salary-1.0",
  };

  // 2. WORKPLACE CHECK
  const sortedWorkplace = [...workplaceSessions].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
  const validWorkplace =
    sortedWorkplace.find((w) => {
      if (
        (w.status !== "COMPLETED" && w.status !== "PARTIALLY_COMPLETED") ||
        !w.latestReportId ||
        !isWorkplaceReliabilityValid(w.latestReliabilityStatus)
      ) {
        return false;
      }
      if (!workplaceReportsBySessionId) return true;
      const reps = workplaceReportsBySessionId[w.id] ?? [];
      return reps.some(
        (r) =>
          r.reliability.result.status === "DESCRIPTIVE_RESULT" ||
          r.reliability.result.status === "QUALIFIED_INTERPRETATION"
      );
    }) ?? null;

  let wpStale = false;
  let wpStaleReason: string | null = null;
  let wpReportCreatedAt: string | null = null;
  if (validWorkplace) {
    const matchedWpReport = workplaceReportsBySessionId?.[validWorkplace.id]?.[0] ?? null;
    wpReportCreatedAt = matchedWpReport?.createdAt ?? validWorkplace.updatedAt;
    const newerOpen = sortedWorkplace.find(
      (w) =>
        w.id !== validWorkplace.id &&
        (w.status === "DRAFT" || w.status === "IN_PROGRESS") &&
        w.updatedAt > validWorkplace.updatedAt
    );
    if (newerOpen) {
      wpStale = true;
      wpStaleReason = "Terdapat sesi Workplace Check baru yang masih berlangsung.";
    } else if (matchedWpReport && validWorkplace.updatedAt > matchedWpReport.createdAt) {
      wpStale = true;
      wpStaleReason = "Jawaban Workplace Check diperbarui setelah laporan terakhir dibuat.";
    }
  }

  const workplaceSummary: ModuleCompletionSummary = {
    module: "WORKPLACE",
    state: validWorkplace
      ? "VALID"
      : sortedWorkplace.some((w) => w.status === "NEEDS_REVIEW")
        ? "INVALID_OR_BLOCKED"
        : sortedWorkplace.length > 0
          ? "PARTIAL_OR_DRAFT"
          : "NOT_STARTED",
    countsTowardFullReport: Boolean(validWorkplace),
    stale: wpStale,
    staleReason: wpStaleReason,
    latestSessionId: validWorkplace?.id ?? sortedWorkplace[0]?.id ?? null,
    latestReportCreatedAt: wpReportCreatedAt,
    questionnaireVersion: validWorkplace?.questionnaireVersion ?? sortedWorkplace[0]?.questionnaireVersion ?? null,
  };

  // 3. CAREER CHECK (strictly excludes legacy career-draft-1.0 from v2 full completion)
  const sortedCareer = [...careerSessions].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
  const validCareer =
    sortedCareer.find((c) => {
      if (isArchivedCareerVersion(c.questionnaireVersion)) {
        return false;
      }
      if (
        (c.status !== "COMPLETED" && c.status !== "PARTIALLY_COMPLETED") ||
        !c.latestReportId ||
        !isCareerReliabilityValid(c.latestReliabilityStatus)
      ) {
        return false;
      }
      if (!careerReportsBySessionId) return true;
      const reps = careerReportsBySessionId[c.id] ?? [];
      return reps.some(
        (r) =>
          !r.legacyReadOnly &&
          (r.reliability.status === "DESCRIPTIVE_RESULT" ||
            r.reliability.status === "QUALIFIED_INTERPRETATION")
      );
    }) ?? null;

  const legacyCareerArchive =
    sortedCareer.find(
      (c) =>
        isArchivedCareerVersion(c.questionnaireVersion) &&
        Boolean(c.latestReportId)
    ) ?? null;

  let crStale = false;
  let crStaleReason: string | null = null;
  let crReportCreatedAt: string | null = null;
  if (validCareer) {
    const matchedCrReport = careerReportsBySessionId?.[validCareer.id]?.[0] ?? null;
    crReportCreatedAt = matchedCrReport?.createdAt ?? validCareer.updatedAt;
    const newerOpen = sortedCareer.find(
      (c) =>
        c.id !== validCareer.id &&
        (c.status === "DRAFT" || c.status === "IN_PROGRESS") &&
        c.updatedAt > validCareer.updatedAt
    );
    if (newerOpen) {
      crStale = true;
      crStaleReason = "Terdapat sesi Career Check baru yang belum diselesaikan.";
    } else if (matchedCrReport && validCareer.updatedAt > matchedCrReport.createdAt) {
      crStale = true;
      crStaleReason = "Respons Career Check diubah setelah laporan terakhir diterbitkan.";
    }
  }

  const careerState: ModuleCompletionState = validCareer
    ? "VALID"
    : legacyCareerArchive
      ? "LEGACY_ARCHIVE_ONLY"
      : sortedCareer.some(
            (c) => c.status === "BLOCKED_PENDING_APPROVAL" || c.status === "NEEDS_REVIEW"
          )
        ? "INVALID_OR_BLOCKED"
        : sortedCareer.length > 0
          ? "PARTIAL_OR_DRAFT"
          : "NOT_STARTED";

  const careerSummary: ModuleCompletionSummary = {
    module: "CAREER",
    state: careerState,
    countsTowardFullReport: Boolean(validCareer),
    stale: crStale,
    staleReason: crStaleReason,
    latestSessionId: validCareer?.id ?? legacyCareerArchive?.id ?? sortedCareer[0]?.id ?? null,
    latestReportCreatedAt: crReportCreatedAt,
    questionnaireVersion:
      validCareer?.questionnaireVersion ??
      legacyCareerArchive?.questionnaireVersion ??
      sortedCareer[0]?.questionnaireVersion ??
      null,
  };

  const completedModules = {
    salary: salarySummary.countsTowardFullReport,
    workplace: workplaceSummary.countsTowardFullReport,
    career: careerSummary.countsTowardFullReport,
  };

  const completedCount = [
    completedModules.salary,
    completedModules.workplace,
    completedModules.career,
  ].filter(Boolean).length;

  return {
    completedCount,
    totalModules: 3,
    isComplete: completedCount === 3,
    completedModules,
    moduleSummaries: {
      salary: salarySummary,
      workplace: workplaceSummary,
      career: careerSummary,
    },
    selectedSalarySession: validSalary,
    selectedWorkplaceSession: validWorkplace,
    selectedCareerSession: validCareer,
    legacyCareerArchiveSession: legacyCareerArchive,
  };
}
