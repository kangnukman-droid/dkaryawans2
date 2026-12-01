export type Basis = "GROSS" | "NET" | "UNKNOWN";

export type Period =
  | "MONTHLY"
  | "WEEKLY"
  | "DAILY"
  | "HOURLY"
  | "ANNUAL"
  | "PROJECT"
  | "OTHER";

export type ValueStatus = "ACTUAL" | "ESTIMATED" | "EXPECTED" | "UNKNOWN";

export type SourceGroup =
  | "ACTUAL_COMPENSATION"
  | "ADVERTISED_SALARY"
  | "OFFERED_COMPENSATION"
  | "SURVEY_BENCHMARK"
  | "USER_REPORTED_REFERENCE"
  | "ECONOMIC_CONTEXT";

export type SourceType =
  | "JOB_ADVERTISEMENT"
  | "ACTUAL_JOB_OFFER"
  | "ACTUAL_EMPLOYEE_COMPENSATION"
  | "SALARY_SURVEY"
  | "PERSONAL_KNOWLEDGE"
  | "OTHER_UNKNOWN";

export type CompensationMetric =
  | "FIXED_CASH"
  | "REGULAR_CASH"
  | "ANNUAL_CASH"
  | "EFFECTIVE_HOURLY_INCOME";

export type JobFamily =
  | "ADMINISTRATION"
  | "FINANCE_ACCOUNTING"
  | "SALES"
  | "MARKETING"
  | "CUSTOMER_SERVICE"
  | "HUMAN_RESOURCES"
  | "OPERATIONS"
  | "IT_TECHNOLOGY"
  | "DESIGN_CREATIVE"
  | "MANAGEMENT"
  | "OTHER_NOT_SURE";

export type EmploymentStatus =
  | "PKWTT"
  | "PKWT"
  | "OUTSOURCING"
  | "FREELANCE"
  | "PART_TIME"
  | "DAILY_WORKER"
  | "PROBATION"
  | "OTHER"
  | "NOT_SURE";

export type CareerLevel =
  | "L1"
  | "L2"
  | "L3"
  | "L4"
  | "L5"
  | "L6"
  | "L7"
  | "UNCLASSIFIED";

export type CareerTrack = "IC" | "MANAGEMENT" | "UNCLASSIFIED";

export type FieldKnowledgeState = "KNOWN" | "UNKNOWN" | "NOT_APPLICABLE";

export interface OptionalSelectionState {
  status: "SELECTED" | "NONE" | "NOT_SURE" | "NOT_APPLICABLE" | "SKIPPED";
  items: string[];
  otherText?: string | null;
}

export interface EmploymentProfile {
  jobTitle: string | null;
  jobFamily: JobFamily | null;
  industry: string | null;
  city: string | null;
  province: string | null;
  experienceYears: number | null;
  experienceYearsStatus: FieldKnowledgeState;
  currentTenureMonths: number | null;
  currentTenureStatus: FieldKnowledgeState;
  employmentStatus: EmploymentStatus | null;
  underlyingAgreement?: EmploymentStatus | null;
  responsibilities?: {
    summary: string | null;
    teamSize: number | null;
    directReports: number | null;
    decisionMaking: "INDIVIDUAL" | "TEAM_ADVISORY" | "DEPARTMENT" | "STRATEGIC" | "UNKNOWN" | "NOT_APPLICABLE" | null;
    budgetResponsibility: boolean | null;
    projectOwnership: boolean | null;
    skipped?: boolean;
  } | null;
  benefits: OptionalSelectionState;
  facilities: OptionalSelectionState;
}

export interface VariableCompensationItem {
  id: string;
  category: "COMMISSION" | "INCENTIVE" | "PERFORMANCE_BONUS" | "OVERTIME" | "OTHER";
  label?: string | null;
  amount: number | null;
  isRecurring: boolean | null;
  valueStatus: ValueStatus;
  period: Period;
}

export interface AnnualPaymentItem {
  id: string;
  category: "THR" | "ANNUAL_BONUS" | "OTHER";
  label?: string | null;
  amount: number | null;
  valueStatus: ValueStatus;
}

export interface FreelanceCompensation {
  projectRevenue: number | null;
  workRelatedExpenses: number | null;
  actualHoursWorked: number | null;
  projectPeriod: "WEEKLY" | "MONTHLY" | "PER_PROJECT" | "QUARTERLY" | "ANNUAL" | "UNKNOWN" | null;
  activeProjects: number | null;
  revenueStatus: ValueStatus;
  expensesStatus: FieldKnowledgeState;
  hoursStatus: FieldKnowledgeState;
}

export interface CompensationInput {
  currency: "IDR";
  paymentFrequency: Period;
  basis: Basis;
  basicSalary: number | null;
  basicSalaryStatus: ValueStatus | "NOT_APPLICABLE";
  fixedAllowances: number | null;
  fixedAllowancesStatus: ValueStatus | "NOT_APPLICABLE";
  variableItems: VariableCompensationItem[];
  variableNotApplicable?: boolean;
  annualPayments: AnnualPaymentItem[];
  annualNotApplicable?: boolean;
  freelance: FreelanceCompensation | null;
  notes?: string | null;
}

export interface ComparisonReference {
  recordId: string;
  sourceType: SourceType;
  sourceGroup: SourceGroup;
  jobTitle?: string | null;
  jobFamily?: JobFamily | null;
  industry?: string | null;
  location?: string | null;
  careerLevel?: CareerLevel | null;
  employmentStatus?: EmploymentStatus | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  amount?: number | null;
  basis: Basis;
  period: Period;
  metric?: CompensationMetric | null;
  sourceDate?: string | null;
  sourceName?: string | null;
  sourceUrl?: string | null;
  employerIdentifier?: string | null;
  publisher?: string | null;
  sampleSize?: number | null;
  statisticalMeasure?: "MEDIAN" | "MEAN" | "P25" | "P75" | "RANGE" | "UNKNOWN" | null;
  methodology?: string | null;
  licensing?: string | null;
  notes?: string | null;
}

export type InputValidationStatus =
  | "VALID"
  | "INCOMPLETE"
  | "UNKNOWN"
  | "NOT_APPLICABLE"
  | "NEEDS_REVIEW"
  | "INVALID";

export interface FieldValidationFinding {
  field: string;
  section: "PROFILE" | "COMPENSATION" | "REFERENCES";
  status: InputValidationStatus;
  message: string;
}

export interface InputEngineOutput {
  overallStatus: InputValidationStatus;
  canProceedToSnapshot: boolean;
  canProceedToComparison: boolean;
  findings: FieldValidationFinding[];
  missingFields: string[];
  unknownFields: string[];
  notApplicableFields: string[];
  sanitizedProfile: EmploymentProfile;
  sanitizedCompensation: CompensationInput;
  sanitizedReferences: ComparisonReference[];
}

export interface JobClassificationOutput {
  jobFamily: JobFamily | "UNCLASSIFIED";
  standardizedTitle: string | null;
  responsibilityTags: string[];
  careerLevel: CareerLevel;
  careerTrack: CareerTrack;
  industry: string | null;
  classificationConfidence: "HIGH" | "MEDIUM" | "LOW" | "UNCLASSIFIED";
  rationale: string[];
}

export interface NormalizedCompensationMetric {
  metric: CompensationMetric;
  amount: number | null;
  currency: "IDR";
  basis: Basis;
  period: Period;
  valueStatus: ValueStatus;
  notes: string[];
}

export interface CompensationNormalizationOutput {
  primaryMetric: CompensationMetric | null;
  primaryPeriod: Period;
  basis: Basis;
  fixedCash: NormalizedCompensationMetric;
  regularCash: NormalizedCompensationMetric;
  annualCashActual: NormalizedCompensationMetric;
  annualCashProjectedTotal: number | null;
  freelanceNetWorkIncome: number | null;
  effectiveHourlyIncome: NormalizedCompensationMetric | null;
  nonCashBenefits: string[];
  workFacilities: string[];
  normalizationNotes: string[];
}

export interface ClassifiedSourceRecord {
  recordId: string;
  sourceType: SourceType;
  sourceGroup: SourceGroup;
  evidenceType: "PRIMARY_ACTUAL" | "ADVERTISED_OFFER" | "OFFER_DOCUMENT" | "PUBLISHED_SURVEY" | "SELF_REPORTED" | "MACRO_CONTEXT";
  verificationLevel: "VERIFIED_SURVEY" | "DOCUMENTED_INPUT" | "UNVERIFIED_USER_INPUT";
  methodologyTransparency: "HIGH" | "PARTIAL" | "NONE";
  freshnessMonths: number | null;
  freshnessStatus: "RECENT" | "AGING" | "STALE" | "UNDATED";
  licensing: string | null;
  isRangeRecord: boolean;
  representativeAmount: number | null;
  employerIdentifier: string | null;
}

export interface SourceClassificationOutput {
  recordsByGroup: Record<SourceGroup, ClassifiedSourceRecord[]>;
  groupCounts: Record<SourceGroup, number>;
  employerConcentrationWarnings: string[];
  freshnessWarnings: string[];
}

export type ComparabilityDecision =
  | "DIRECTLY_COMPARABLE"
  | "COMPARABLE_WITH_ADJUSTMENTS"
  | "CONTEXTUAL_REFERENCE"
  | "NOT_COMPARABLE"
  | "INSUFFICIENT_INFORMATION";

export type DimensionMatch = "MATCH" | "PARTIAL" | "MISMATCH" | "UNKNOWN";

export interface ReferenceComparabilityAssessment {
  recordId: string;
  sourceGroup: SourceGroup;
  decision: ComparabilityDecision;
  dimensions: {
    jobFamily: DimensionMatch;
    responsibility: DimensionMatch;
    careerLevel: DimensionMatch;
    industry: DimensionMatch;
    location: DimensionMatch;
    grossNet: "MATCH" | "MISMATCH" | "UNKNOWN";
    compensationDefinition: "MATCH" | "MISMATCH" | "UNKNOWN";
    employmentModel: DimensionMatch;
    sourceCompatibility: "MATCH" | "CONTEXT_ONLY" | "MISMATCH";
  };
  compatibleForCalculation: boolean;
  exclusionReason: string | null;
  explanation: string;
}

export interface ComparabilityOutput {
  assessments: ReferenceComparabilityAssessment[];
  comparableCountByGroup: Record<SourceGroup, number>;
  excludedCountByGroup: Record<SourceGroup, number>;
}

export interface DescriptiveStatistics {
  n: number;
  min: number | null;
  max: number | null;
  mean: number | null;
  median: number | null;
  percentiles: { p25: number; p75: number } | null;
}

export type SalaryPositionLabel =
  | "ABOVE_REFERENCE"
  | "WITHIN_REFERENCE_RANGE"
  | "BELOW_REFERENCE"
  | "NO_COMPARABLE_REFERENCE";

export interface SourceGroupCalculation {
  sourceGroup: SourceGroup;
  metric: CompensationMetric;
  basis: Basis;
  period: Period;
  userValue: number | null;
  statistics: DescriptiveStatistics;
  difference: number | null;
  percentageDifference: number | null;
  positionLabel: SalaryPositionLabel;
  includedRecordIds: string[];
  excludedRecords: Array<{ recordId: string; reason: string }>;
  rangeMidpointRecords: Array<{ recordId: string; min: number; max: number; midpoint: number }>;
  outliers: Array<{ recordId: string; amount: number; reason: string }>;
  notes: string[];
}

export interface SalaryCalculationOutput {
  primaryGroup: SourceGroup | null;
  primaryPositionLabel: SalaryPositionLabel;
  groups: SourceGroupCalculation[];
  crossGroupNotice: string;
}

export type ReliabilityLevel =
  | "DESCRIPTIVE_RESULT"
  | "QUALIFIED_COMPARISON"
  | "STRONGER_BENCHMARK_EVIDENCE"
  | "INSUFFICIENT_EVIDENCE";

export interface ReliabilityDimensionAssessment {
  status: "STRONG" | "MODERATE" | "LIMITED" | "INSUFFICIENT";
  summary: string;
  factors: string[];
}

export interface ReliabilityResult {
  level: ReliabilityLevel;
  dimensions: {
    dataQuality: ReliabilityDimensionAssessment;
    benchmarkRelevance: ReliabilityDimensionAssessment;
    statisticalReliability: ReliabilityDimensionAssessment;
    sourceReliability: ReliabilityDimensionAssessment;
    resultStability: ReliabilityDimensionAssessment;
  };
  limitations: string[];
  calibrationNotice: string;
}

export interface InterpretationOutput {
  compensationSnapshot: string;
  salaryPosition: string;
  whatNumbersTellYou: string[];
  compensationInsights: string[];
  nextMoves: string[];
  limitations: string[];
  methodologySummary: string;
  source: "GEMINI" | "DETERMINISTIC_FALLBACK";
  fallbackReason?: string | null;
}

export interface EngineEnvelope<T> {
  assessmentId: string;
  engine: string;
  engineVersion: string;
  status: "SUCCESS" | "WARNING" | "BLOCKED" | "FAILED";
  inputHash: string;
  output: T;
  warnings: string[];
  errors: string[];
  executedAt: string;
}

export interface OrchestratorPipelineResult {
  assessmentId: string;
  orchestratorVersion: string;
  executedAt: string;
  blocked: boolean;
  blockReason: string | null;
  input: EngineEnvelope<InputEngineOutput>;
  jobClassification: EngineEnvelope<JobClassificationOutput>;
  normalization: EngineEnvelope<CompensationNormalizationOutput>;
  sourceClassification: EngineEnvelope<SourceClassificationOutput>;
  comparability: EngineEnvelope<ComparabilityOutput>;
  calculation: EngineEnvelope<SalaryCalculationOutput>;
  reliability: EngineEnvelope<ReliabilityResult>;
  interpretation: EngineEnvelope<InterpretationOutput>;
}

export interface SalaryReport {
  id: string;
  assessmentId: string;
  userId: string;
  reportVersion: number;
  createdAt: string;
  isSyntheticDemo?: boolean;
  pipeline: OrchestratorPipelineResult;
}

export type AssessmentStatus = "DRAFT" | "COMPLETED";

export interface AssessmentRecord {
  id: string;
  userId: string;
  assessmentType: "SALARY_CHECK" | "WORKPLACE_CHECK" | "CAREER_CHECK";
  status: AssessmentStatus;
  title: string;
  isSyntheticDemo?: boolean;
  profile: EmploymentProfile;
  compensation: CompensationInput;
  comparisonReferences: ComparisonReference[];
  latestReportId?: string | null;
  latestPositionLabel?: SalaryPositionLabel | null;
  latestReliabilityLevel?: ReliabilityLevel | null;
  createdAt: string;
  updatedAt: string;
}

export type ConsentType =
  | "WORK_DATA_STORAGE"
  | "AI_INTERPRETATION"
  | "BENCHMARK_CONTRIBUTION";

export interface ConsentRecord {
  id: string;
  userId: string;
  consentType: ConsentType;
  granted: boolean;
  consentVersion: string;
  createdAt: string;
}

export interface UserAccount {
  id: string;
  email: string;
  displayName: string;
  isGuest: boolean;
  createdAt: string;
}

export interface AiCallTelemetry {
  provider: "GEMINI" | "NONE";
  modelId: string | null;
  promptVersion: string;
  status: "SUCCESS" | "FALLBACK" | "SKIPPED_NO_CONSENT" | "SKIPPED_NO_KEY" | "BLOCKED_BY_GATE";
  errorCode: string | null;
  durationMs: number;
  attemptedAt: string;
}

export type EffectiveConsentMap = Record<ConsentType, boolean>;
