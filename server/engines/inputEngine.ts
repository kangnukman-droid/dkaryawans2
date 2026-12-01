import type {
  ComparisonReference,
  CompensationInput,
  EmploymentProfile,
  EngineEnvelope,
  FieldValidationFinding,
  InputEngineOutput,
  InputValidationStatus,
} from "../../shared/types.ts";
import { SOURCE_TYPE_TO_GROUP } from "../../shared/constants.ts";
import { createEnvelope } from "./utils.ts";

export const INPUT_ENGINE_VERSION = "1.0.0";

export function runInputEngine(params: {
  assessmentId: string;
  profile: EmploymentProfile;
  compensation: CompensationInput;
  comparisonReferences: ComparisonReference[];
}): EngineEnvelope<InputEngineOutput> {
  const { assessmentId, profile, compensation, comparisonReferences } = params;
  const findings: FieldValidationFinding[] = [];
  const missingFields: string[] = [];
  const unknownFields: string[] = [];
  const notApplicableFields: string[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];

  // Profile checks (employer name & payslip never required)
  if (!profile.jobTitle || profile.jobTitle.trim() === "") {
    missingFields.push("profile.jobTitle");
    findings.push({
      field: "profile.jobTitle",
      section: "PROFILE",
      status: "INCOMPLETE",
      message: "Nama jabatan belum diisi. Klasifikasi peran bisa menjadi kurang spesifik.",
    });
  } else {
    findings.push({
      field: "profile.jobTitle",
      section: "PROFILE",
      status: "VALID",
      message: "Jabatan tercatat.",
    });
  }

  if (!profile.jobFamily || profile.jobFamily === "OTHER_NOT_SURE") {
    unknownFields.push("profile.jobFamily");
    findings.push({
      field: "profile.jobFamily",
      section: "PROFILE",
      status: "UNKNOWN",
      message: "Rumpun pekerjaan belum dipilih atau belum yakin.",
    });
  }

  if (profile.experienceYearsStatus === "UNKNOWN" || profile.experienceYears === null) {
    unknownFields.push("profile.experienceYears");
  } else if (profile.experienceYearsStatus === "NOT_APPLICABLE") {
    notApplicableFields.push("profile.experienceYears");
  } else if (profile.experienceYears < 0 || profile.experienceYears > 70) {
    errors.push("Pengalaman kerja tidak valid (harus antara 0 dan 70 tahun).");
    findings.push({
      field: "profile.experienceYears",
      section: "PROFILE",
      status: "INVALID",
      message: "Angka pengalaman kerja di luar batas wajar.",
    });
  }

  if (profile.currentTenureStatus === "UNKNOWN" || profile.currentTenureMonths === null) {
    unknownFields.push("profile.currentTenureMonths");
  } else if (profile.currentTenureStatus === "NOT_APPLICABLE") {
    notApplicableFields.push("profile.currentTenureMonths");
  } else if (profile.currentTenureMonths < 0) {
    errors.push("Masa kerja saat ini tidak boleh negatif.");
    findings.push({
      field: "profile.currentTenureMonths",
      section: "PROFILE",
      status: "INVALID",
      message: "Masa kerja saat ini bernilai negatif.",
    });
  }

  if (profile.employmentStatus === "PROBATION" && !profile.underlyingAgreement) {
    warnings.push("Status probation dipilih tanpa perjanjian kerja dasar (PKWT/PKWTT).");
    findings.push({
      field: "profile.underlyingAgreement",
      section: "PROFILE",
      status: "NEEDS_REVIEW",
      message: "Probation sebaiknya dilengkapi jenis perjanjian kerja dasarnya jika diketahui.",
    });
  }

  if (profile.benefits.status === "NOT_APPLICABLE") {
    notApplicableFields.push("profile.benefits");
  } else if (profile.benefits.status === "NOT_SURE" || profile.benefits.status === "SKIPPED") {
    unknownFields.push("profile.benefits");
  }

  if (profile.facilities.status === "NOT_APPLICABLE") {
    notApplicableFields.push("profile.facilities");
  } else if (profile.facilities.status === "NOT_SURE" || profile.facilities.status === "SKIPPED") {
    unknownFields.push("profile.facilities");
  }

  // Compensation checks — null is strictly distinct from 0
  const isFreelance =
    profile.employmentStatus === "FREELANCE" ||
    compensation.paymentFrequency === "PROJECT";

  if (compensation.basis === "UNKNOWN") {
    unknownFields.push("compensation.basis");
    warnings.push("Basis gaji (Gross/Net) belum diketahui. Perbandingan langsung akan dibatasi.");
    findings.push({
      field: "compensation.basis",
      section: "COMPENSATION",
      status: "UNKNOWN",
      message: "Basis Gross atau Net belum diketahui — tidak akan diasumsikan otomatis.",
    });
  }

  if (compensation.basicSalary !== null && compensation.basicSalary < 0) {
    errors.push("Gaji pokok tidak boleh bernilai negatif.");
    findings.push({
      field: "compensation.basicSalary",
      section: "COMPENSATION",
      status: "INVALID",
      message: "Nilai gaji pokok negatif.",
    });
  }

  if (compensation.fixedAllowances !== null && compensation.fixedAllowances < 0) {
    errors.push("Tunjangan tetap tidak boleh bernilai negatif.");
    findings.push({
      field: "compensation.fixedAllowances",
      section: "COMPENSATION",
      status: "INVALID",
      message: "Nilai tunjangan tetap negatif.",
    });
  }

  if (compensation.fixedAllowances === null && compensation.fixedAllowancesStatus !== "NOT_APPLICABLE") {
    unknownFields.push("compensation.fixedAllowances");
    findings.push({
      field: "compensation.fixedAllowances",
      section: "COMPENSATION",
      status: compensation.fixedAllowancesStatus === "UNKNOWN" ? "UNKNOWN" : "INCOMPLETE",
      message: "Tunjangan tetap tidak diisi (tetap dicatat sebagai kosong/belum tahu, bukan 0).",
    });
  } else if (compensation.fixedAllowancesStatus === "NOT_APPLICABLE") {
    notApplicableFields.push("compensation.fixedAllowances");
  }

  const hasFreelanceRevenue =
    compensation.freelance !== null && compensation.freelance.projectRevenue !== null;
  const hasBasicSalary = compensation.basicSalary !== null;

  if (!hasBasicSalary && !(isFreelance && hasFreelanceRevenue)) {
    missingFields.push(isFreelance ? "compensation.freelance.projectRevenue" : "compensation.basicSalary");
    errors.push(
      isFreelance
        ? "Masukkan pendapatan proyek (atau gaji pokok) agar ringkasan kompensasi dapat dihitung."
        : "Masukkan nominal gaji pokok (atau isi 0 jika memang tidak ada gaji pokok) agar ringkasan kompensasi dapat dihitung."
    );
    findings.push({
      field: isFreelance ? "compensation.freelance.projectRevenue" : "compensation.basicSalary",
      section: "COMPENSATION",
      status: "INCOMPLETE",
      message: "Komponen kompensasi utama belum terisi.",
    });
  }

  if (compensation.freelance) {
    if (
      compensation.freelance.projectRevenue !== null &&
      compensation.freelance.projectRevenue < 0
    ) {
      errors.push("Pendapatan proyek freelance tidak boleh negatif.");
    }
    if (
      compensation.freelance.workRelatedExpenses !== null &&
      compensation.freelance.workRelatedExpenses < 0
    ) {
      errors.push("Biaya operasional kerja tidak boleh negatif.");
    }
    if (
      compensation.freelance.actualHoursWorked !== null &&
      compensation.freelance.actualHoursWorked < 0
    ) {
      errors.push("Jam kerja aktual tidak boleh negatif.");
    }
  }

  // Reference checks
  const sanitizedReferences: ComparisonReference[] = comparisonReferences.map((ref) => ({
    ...ref,
    sourceGroup: SOURCE_TYPE_TO_GROUP[ref.sourceType] ?? ref.sourceGroup,
  }));

  for (const ref of sanitizedReferences) {
    const isRange = ref.salaryMin !== null && ref.salaryMin !== undefined && ref.salaryMax !== null && ref.salaryMax !== undefined;
    if (isRange) {
      if ((ref.salaryMin ?? 0) < 0 || (ref.salaryMax ?? 0) < 0) {
        errors.push(`Referensi ${ref.recordId} memiliki nominal negatif.`);
      } else if ((ref.salaryMax ?? 0) < (ref.salaryMin ?? 0)) {
        errors.push(`Referensi ${ref.recordId} memiliki rentang maksimum lebih kecil dari minimum.`);
        findings.push({
          field: `references.${ref.recordId}`,
          section: "REFERENCES",
          status: "INVALID",
          message: "Nilai maksimum rentang lebih kecil daripada nilai minimum.",
        });
      }
    } else if (ref.amount === null || ref.amount === undefined) {
      warnings.push(`Referensi ${ref.recordId} belum memiliki nominal maupun rentang gaji.`);
      findings.push({
        field: `references.${ref.recordId}`,
        section: "REFERENCES",
        status: "INCOMPLETE",
        message: "Referensi pembanding tidak memiliki nominal atau rentang.",
      });
    } else if (ref.amount < 0) {
      errors.push(`Referensi ${ref.recordId} memiliki nominal negatif.`);
    }

    if (ref.basis === "UNKNOWN") {
      findings.push({
        field: `references.${ref.recordId}.basis`,
        section: "REFERENCES",
        status: "UNKNOWN",
        message: "Basis Gross/Net referensi tidak diketahui.",
      });
    }
  }

  let overallStatus: InputValidationStatus = "VALID";
  if (errors.length > 0) {
    overallStatus = missingFields.length > 0 && errors.length === 1 ? "INCOMPLETE" : "INVALID";
  } else if (warnings.length > 0 || missingFields.length > 0) {
    overallStatus = "NEEDS_REVIEW";
  } else if (unknownFields.length > 0) {
    overallStatus = "VALID";
  }

  const canProceedToSnapshot = errors.length === 0 && (hasBasicSalary || hasFreelanceRevenue);
  const canProceedToComparison = canProceedToSnapshot;

  return createEnvelope<InputEngineOutput>({
    assessmentId,
    engine: "InputEngine",
    engineVersion: INPUT_ENGINE_VERSION,
    status: errors.length > 0 ? "BLOCKED" : warnings.length > 0 ? "WARNING" : "SUCCESS",
    inputForHash: { profile, compensation, comparisonReferences: sanitizedReferences },
    output: {
      overallStatus,
      canProceedToSnapshot,
      canProceedToComparison,
      findings,
      missingFields,
      unknownFields,
      notApplicableFields,
      sanitizedProfile: profile,
      sanitizedCompensation: compensation,
      sanitizedReferences,
    },
    warnings,
    errors,
  });
}
