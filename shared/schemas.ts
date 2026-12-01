import { z } from "zod";

export const basisSchema = z.enum(["GROSS", "NET", "UNKNOWN"]);
export const periodSchema = z.enum([
  "MONTHLY",
  "WEEKLY",
  "DAILY",
  "HOURLY",
  "ANNUAL",
  "PROJECT",
  "OTHER",
]);
export const valueStatusSchema = z.enum(["ACTUAL", "ESTIMATED", "EXPECTED", "UNKNOWN"]);
export const sourceGroupSchema = z.enum([
  "ACTUAL_COMPENSATION",
  "ADVERTISED_SALARY",
  "OFFERED_COMPENSATION",
  "SURVEY_BENCHMARK",
  "USER_REPORTED_REFERENCE",
  "ECONOMIC_CONTEXT",
]);
export const sourceTypeSchema = z.enum([
  "JOB_ADVERTISEMENT",
  "ACTUAL_JOB_OFFER",
  "ACTUAL_EMPLOYEE_COMPENSATION",
  "SALARY_SURVEY",
  "PERSONAL_KNOWLEDGE",
  "OTHER_UNKNOWN",
]);
export const metricSchema = z.enum([
  "FIXED_CASH",
  "REGULAR_CASH",
  "ANNUAL_CASH",
  "EFFECTIVE_HOURLY_INCOME",
]);

export const jobFamilySchema = z.enum([
  "ADMINISTRATION",
  "FINANCE_ACCOUNTING",
  "SALES",
  "MARKETING",
  "CUSTOMER_SERVICE",
  "HUMAN_RESOURCES",
  "OPERATIONS",
  "IT_TECHNOLOGY",
  "DESIGN_CREATIVE",
  "MANAGEMENT",
  "OTHER_NOT_SURE",
]);

export const employmentStatusSchema = z.enum([
  "PKWTT",
  "PKWT",
  "OUTSOURCING",
  "FREELANCE",
  "PART_TIME",
  "DAILY_WORKER",
  "PROBATION",
  "OTHER",
  "NOT_SURE",
]);

export const careerLevelSchema = z.enum([
  "L1",
  "L2",
  "L3",
  "L4",
  "L5",
  "L6",
  "L7",
  "UNCLASSIFIED",
]);

export const optionalSelectionSchema = z.object({
  status: z.enum(["SELECTED", "NONE", "NOT_SURE", "NOT_APPLICABLE", "SKIPPED"]),
  items: z.array(z.string().max(100)).max(30),
  otherText: z.string().max(200).nullable().optional(),
});

export const employmentProfileSchema = z.object({
  jobTitle: z.string().max(120).nullable(),
  jobFamily: jobFamilySchema.nullable(),
  industry: z.string().max(120).nullable(),
  city: z.string().max(100).nullable(),
  province: z.string().max(100).nullable(),
  experienceYears: z.number().min(0).max(70).nullable(),
  experienceYearsStatus: z.enum(["KNOWN", "UNKNOWN", "NOT_APPLICABLE"]),
  currentTenureMonths: z.number().min(0).max(840).nullable(),
  currentTenureStatus: z.enum(["KNOWN", "UNKNOWN", "NOT_APPLICABLE"]),
  employmentStatus: employmentStatusSchema.nullable(),
  underlyingAgreement: employmentStatusSchema.nullable().optional(),
  responsibilities: z
    .object({
      summary: z.string().max(1000).nullable(),
      teamSize: z.number().int().min(0).max(100000).nullable(),
      directReports: z.number().int().min(0).max(10000).nullable(),
      decisionMaking: z
        .enum(["INDIVIDUAL", "TEAM_ADVISORY", "DEPARTMENT", "STRATEGIC", "UNKNOWN", "NOT_APPLICABLE"])
        .nullable(),
      budgetResponsibility: z.boolean().nullable(),
      projectOwnership: z.boolean().nullable(),
      skipped: z.boolean().optional(),
    })
    .nullable()
    .optional(),
  benefits: optionalSelectionSchema,
  facilities: optionalSelectionSchema,
});

export const variableItemSchema = z.object({
  id: z.string().min(1).max(64),
  category: z.enum(["COMMISSION", "INCENTIVE", "PERFORMANCE_BONUS", "OVERTIME", "OTHER"]),
  label: z.string().max(120).nullable().optional(),
  amount: z.number().min(0).max(100_000_000_000).nullable(),
  isRecurring: z.boolean().nullable(),
  valueStatus: valueStatusSchema,
  period: periodSchema,
});

export const annualPaymentSchema = z.object({
  id: z.string().min(1).max(64),
  category: z.enum(["THR", "ANNUAL_BONUS", "OTHER"]),
  label: z.string().max(120).nullable().optional(),
  amount: z.number().min(0).max(100_000_000_000).nullable(),
  valueStatus: valueStatusSchema,
});

export const freelanceSchema = z.object({
  projectRevenue: z.number().min(0).max(100_000_000_000).nullable(),
  workRelatedExpenses: z.number().min(0).max(100_000_000_000).nullable(),
  actualHoursWorked: z.number().min(0).max(10000).nullable(),
  projectPeriod: z
    .enum(["WEEKLY", "MONTHLY", "PER_PROJECT", "QUARTERLY", "ANNUAL", "UNKNOWN"])
    .nullable(),
  activeProjects: z.number().int().min(0).max(1000).nullable(),
  revenueStatus: valueStatusSchema,
  expensesStatus: z.enum(["KNOWN", "UNKNOWN", "NOT_APPLICABLE"]),
  hoursStatus: z.enum(["KNOWN", "UNKNOWN", "NOT_APPLICABLE"]),
});

export const compensationInputSchema = z.object({
  currency: z.literal("IDR"),
  paymentFrequency: periodSchema,
  basis: basisSchema,
  basicSalary: z.number().min(0).max(100_000_000_000).nullable(),
  basicSalaryStatus: z.enum(["ACTUAL", "ESTIMATED", "EXPECTED", "UNKNOWN", "NOT_APPLICABLE"]),
  fixedAllowances: z.number().min(0).max(100_000_000_000).nullable(),
  fixedAllowancesStatus: z.enum(["ACTUAL", "ESTIMATED", "EXPECTED", "UNKNOWN", "NOT_APPLICABLE"]),
  variableItems: z.array(variableItemSchema).max(20),
  variableNotApplicable: z.boolean().optional(),
  annualPayments: z.array(annualPaymentSchema).max(20),
  annualNotApplicable: z.boolean().optional(),
  freelance: freelanceSchema.nullable(),
  notes: z.string().max(1000).nullable().optional(),
});

export const comparisonReferenceSchema = z.object({
  recordId: z.string().min(1).max(64),
  sourceType: sourceTypeSchema,
  sourceGroup: sourceGroupSchema,
  jobTitle: z.string().max(120).nullable().optional(),
  jobFamily: jobFamilySchema.nullable().optional(),
  industry: z.string().max(120).nullable().optional(),
  location: z.string().max(120).nullable().optional(),
  careerLevel: careerLevelSchema.nullable().optional(),
  employmentStatus: employmentStatusSchema.nullable().optional(),
  salaryMin: z.number().min(0).max(100_000_000_000).nullable().optional(),
  salaryMax: z.number().min(0).max(100_000_000_000).nullable().optional(),
  amount: z.number().min(0).max(100_000_000_000).nullable().optional(),
  basis: basisSchema,
  period: periodSchema,
  metric: metricSchema.nullable().optional(),
  sourceDate: z.string().max(40).nullable().optional(),
  sourceName: z.string().max(160).nullable().optional(),
  sourceUrl: z.string().max(500).nullable().optional(),
  employerIdentifier: z.string().max(120).nullable().optional(),
  publisher: z.string().max(160).nullable().optional(),
  sampleSize: z.number().int().min(1).max(10_000_000).nullable().optional(),
  statisticalMeasure: z.enum(["MEDIAN", "MEAN", "P25", "P75", "RANGE", "UNKNOWN"]).nullable().optional(),
  methodology: z.string().max(600).nullable().optional(),
  licensing: z.string().max(300).nullable().optional(),
  notes: z.string().max(600).nullable().optional(),
});

export const assessmentUpdateSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  status: z.enum(["DRAFT", "COMPLETED"]).optional(),
  profile: employmentProfileSchema.optional(),
  compensation: compensationInputSchema.optional(),
  comparisonReferences: z.array(comparisonReferenceSchema).max(50).optional(),
});

export const interpretationJsonSchema = z.object({
  compensationSnapshot: z.string().min(10).max(1500),
  salaryPosition: z.string().min(10).max(1500),
  whatNumbersTellYou: z.array(z.string().min(5).max(500)).min(1).max(6),
  compensationInsights: z.array(z.string().min(5).max(500)).min(1).max(6),
  nextMoves: z.array(z.string().min(5).max(500)).min(1).max(6),
  limitations: z.array(z.string().min(5).max(500)).min(1).max(6),
  methodologySummary: z.string().min(10).max(1500),
});

export const authRegisterSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(6).max(128),
  displayName: z.string().min(2).max(80),
});

export const authLoginSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(1).max(128),
});

export const authUpgradeGuestSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(6).max(128),
  displayName: z.string().min(2).max(80),
});

export const authDeleteAccountSchema = z.object({
  confirmPhrase: z.literal("HAPUS AKUN SAYA"),
});

export const consentSchema = z.object({
  consentType: z.enum(["WORK_DATA_STORAGE", "AI_INTERPRETATION", "BENCHMARK_CONTRIBUTION"]),
  granted: z.boolean(),
  consentVersion: z.string().min(1).max(40),
});
