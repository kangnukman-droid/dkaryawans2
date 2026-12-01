import type {
  CompensationInput,
  CompensationMetric,
  CompensationNormalizationOutput,
  EmploymentProfile,
  EngineEnvelope,
} from "../../shared/types.ts";
import { createEnvelope } from "./utils.ts";

export const NORMALIZATION_ENGINE_VERSION = "1.0.0";

export function runCompensationNormalizationEngine(params: {
  assessmentId: string;
  profile: EmploymentProfile;
  compensation: CompensationInput;
}): EngineEnvelope<CompensationNormalizationOutput> {
  const { assessmentId, profile, compensation } = params;
  const warnings: string[] = [];
  const normalizationNotes: string[] = [];

  const isFreelance =
    profile.employmentStatus === "FREELANCE" ||
    compensation.paymentFrequency === "PROJECT";

  // 1. FIXED CASH = basicSalary + fixedAllowances (preserving null vs 0)
  let fixedCashAmount: number | null = null;
  const fixedNotes: string[] = [];

  if (compensation.basicSalary !== null) {
    if (compensation.fixedAllowances !== null) {
      fixedCashAmount = Math.round(compensation.basicSalary + compensation.fixedAllowances);
      fixedNotes.push("Dihitung dari gaji pokok ditambah tunjangan tetap.");
    } else if (compensation.fixedAllowancesStatus === "NOT_APPLICABLE") {
      fixedCashAmount = Math.round(compensation.basicSalary);
      fixedNotes.push("Tunjangan tetap ditandai tidak berlaku; Fixed Cash hanya memuat gaji pokok.");
    } else {
      fixedCashAmount = Math.round(compensation.basicSalary);
      fixedNotes.push(
        "Tunjangan tetap berstatus Belum Tahu (null), sehingga tidak diasumsikan 0 dan tidak ditambahkan."
      );
      warnings.push("Tunjangan tetap belum diketahui; Fixed Cash mencerminkan gaji pokok saja.");
    }
  } else {
    fixedNotes.push("Gaji pokok kosong (null), sehingga Fixed Cash tidak dihitung.");
  }

  // 2. REGULAR CASH = fixedCash + genuinely recurring ACTUAL variable cash in the same period
  let recurringVariableSum = 0;
  let hasRecurringActualVariable = false;
  const regularNotes: string[] = [];

  for (const item of compensation.variableItems) {
    if (item.amount === null) continue;
    if (item.isRecurring === true && item.valueStatus === "ACTUAL") {
      if (item.period === compensation.paymentFrequency) {
        recurringVariableSum += item.amount;
        hasRecurringActualVariable = true;
      } else {
        warnings.push(
          `Komponen variabel "${item.label || item.category}" berperiode ${item.period} berbeda dengan frekuensi utama (${compensation.paymentFrequency}) sehingga tidak digabung otomatis.`
        );
      }
    } else if (item.valueStatus === "EXPECTED" || item.valueStatus === "ESTIMATED") {
      regularNotes.push(
        `Komponen variabel "${item.label || item.category}" berstatus ${item.valueStatus} sehingga tidak dimasukkan ke Regular Cash aktual.`
      );
    }
  }

  const regularCashAmount =
    fixedCashAmount !== null
      ? Math.round(fixedCashAmount + (hasRecurringActualVariable ? recurringVariableSum : 0))
      : null;

  if (hasRecurringActualVariable) {
    regularNotes.push("Menggabungkan Fixed Cash dengan variabel rutin berstatus Aktual pada periode yang sama.");
  } else {
    regularNotes.push("Belum ada variabel rutin aktual pada periode yang sama.");
  }

  // 3. ANNUAL CASH = ACTUAL cash received in relevant 12-month period (separate from EXPECTED/ESTIMATED)
  let actualAnnualSum = 0;
  let hasActualAnnual = false;
  let projectedAnnualSum = 0;
  let hasProjectedAnnual = false;
  const annualNotes: string[] = [];

  for (const item of compensation.annualPayments) {
    if (item.amount === null) continue;
    if (item.valueStatus === "ACTUAL") {
      actualAnnualSum += item.amount;
      hasActualAnnual = true;
    } else if (item.valueStatus === "ESTIMATED" || item.valueStatus === "EXPECTED") {
      projectedAnnualSum += item.amount;
      hasProjectedAnnual = true;
    }
  }

  const annualCashActualAmount = hasActualAnnual ? Math.round(actualAnnualSum) : null;
  if (!hasActualAnnual && hasProjectedAnnual) {
    annualNotes.push(
      "Pembayaran tahunan yang diisi berstatus Estimasi/Ekspektasi sehingga dipisahkan dari Annual Cash aktual."
    );
  } else if (compensation.annualNotApplicable) {
    annualNotes.push("Pembayaran tahunan ditandai Tidak Berlaku.");
  } else if (!hasActualAnnual) {
    annualNotes.push("Belum ada catatan pembayaran tahunan aktual (THR/bonus) yang diterima.");
  }

  // 4. FREELANCE: Net Work Income & Effective Hourly Income ONLY when actual hours known
  let freelanceNetWorkIncome: number | null = null;
  let effectiveHourlyIncome: CompensationNormalizationOutput["effectiveHourlyIncome"] = null;

  if (compensation.freelance) {
    const { projectRevenue, workRelatedExpenses, actualHoursWorked, expensesStatus, hoursStatus, revenueStatus } =
      compensation.freelance;

    if (projectRevenue !== null) {
      if (workRelatedExpenses !== null) {
        freelanceNetWorkIncome = Math.round(projectRevenue - workRelatedExpenses);
        normalizationNotes.push("Net Work Income freelance dihitung dari pendapatan proyek dikurangi biaya operasional kerja.");
      } else if (expensesStatus === "NOT_APPLICABLE") {
        freelanceNetWorkIncome = Math.round(projectRevenue);
        normalizationNotes.push("Biaya operasional kerja tidak berlaku; Net Work Income sama dengan pendapatan proyek.");
      } else {
        warnings.push("Biaya operasional kerja freelance belum diketahui; pendapatan bersih proyek tidak dapat dipastikan.");
      }
    }

    if (
      freelanceNetWorkIncome !== null &&
      hoursStatus === "KNOWN" &&
      actualHoursWorked !== null &&
      actualHoursWorked > 0
    ) {
      effectiveHourlyIncome = {
        metric: "EFFECTIVE_HOURLY_INCOME",
        amount: Math.round(freelanceNetWorkIncome / actualHoursWorked),
        currency: "IDR",
        basis: compensation.basis,
        period: "HOURLY",
        valueStatus: revenueStatus,
        notes: [`Dihitung dari Net Work Income dibagi ${actualHoursWorked} jam kerja aktual.`],
      };
    } else if (isFreelance) {
      normalizationNotes.push(
        "Pendapatan per jam efektif tidak dihitung karena jam kerja aktual belum diisi secara eksplisit."
      );
    }
  }

  // Basis & period preservation notice
  if (compensation.basis === "UNKNOWN") {
    normalizationNotes.push("Basis Gross/Net belum diketahui; sistem tidak mengonversi atau menebak potongan pajak/BPJS.");
  } else {
    normalizationNotes.push(`Basis ${compensation.basis} dipertahankan tanpa konversi silang Gross/Net.`);
  }

  if (compensation.paymentFrequency === "DAILY" || compensation.paymentFrequency === "HOURLY" || compensation.paymentFrequency === "WEEKLY") {
    normalizationNotes.push(
      `Frekuensi pembayaran ${compensation.paymentFrequency} dipertahankan apa adanya tanpa asumsi konversi bulanan.`
    );
  }

  // Primary metric determination
  let primaryMetric: CompensationMetric | null = null;
  if (effectiveHourlyIncome && effectiveHourlyIncome.amount !== null && fixedCashAmount === null) {
    primaryMetric = "EFFECTIVE_HOURLY_INCOME";
  } else if (hasRecurringActualVariable && regularCashAmount !== null) {
    primaryMetric = "REGULAR_CASH";
  } else if (fixedCashAmount !== null) {
    primaryMetric = "FIXED_CASH";
  }

  const nonCashBenefits =
    profile.benefits.status === "SELECTED" ? [...profile.benefits.items] : [];
  const workFacilities =
    profile.facilities.status === "SELECTED" ? [...profile.facilities.items] : [];

  if (nonCashBenefits.length > 0 || workFacilities.length > 0) {
    normalizationNotes.push(
      "Benefit non-tunai dan fasilitas kerja dicatat terpisah dan tidak dimonetisasi ke dalam gaji tunai."
    );
  }

  return createEnvelope<CompensationNormalizationOutput>({
    assessmentId,
    engine: "CompensationNormalizationEngine",
    engineVersion: NORMALIZATION_ENGINE_VERSION,
    status: warnings.length > 0 ? "WARNING" : "SUCCESS",
    inputForHash: { employmentStatus: profile.employmentStatus, compensation },
    output: {
      primaryMetric,
      primaryPeriod: compensation.paymentFrequency,
      basis: compensation.basis,
      fixedCash: {
        metric: "FIXED_CASH",
        amount: fixedCashAmount,
        currency: "IDR",
        basis: compensation.basis,
        period: compensation.paymentFrequency,
        valueStatus:
          compensation.basicSalaryStatus === "NOT_APPLICABLE"
            ? "UNKNOWN"
            : compensation.basicSalaryStatus,
        notes: fixedNotes,
      },
      regularCash: {
        metric: "REGULAR_CASH",
        amount: regularCashAmount,
        currency: "IDR",
        basis: compensation.basis,
        period: compensation.paymentFrequency,
        valueStatus:
          compensation.basicSalaryStatus === "NOT_APPLICABLE"
            ? "UNKNOWN"
            : compensation.basicSalaryStatus,
        notes: regularNotes,
      },
      annualCashActual: {
        metric: "ANNUAL_CASH",
        amount: annualCashActualAmount,
        currency: "IDR",
        basis: compensation.basis,
        period: "ANNUAL",
        valueStatus: hasActualAnnual ? "ACTUAL" : "UNKNOWN",
        notes: annualNotes,
      },
      annualCashProjectedTotal: hasProjectedAnnual ? Math.round(projectedAnnualSum) : null,
      freelanceNetWorkIncome,
      effectiveHourlyIncome,
      nonCashBenefits,
      workFacilities,
      normalizationNotes,
    },
    warnings,
  });
}
