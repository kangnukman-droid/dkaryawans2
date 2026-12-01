import type { AiCallTelemetry } from "./types.ts";
import type { V14EngineResult } from "./careerV14Engine.ts";
import type { V14ResultPage } from "./careerV14Narrative.ts";

export type CareerDimensionId = "C1" | "C2" | "C3" | "C4" | "C5" | "C6";
export type LegacyCareerV1DimensionId = "C1" | "C2" | "C3" | "C4";
export type CareerOptionKey = "A" | "B" | "C" | "D";
export type CareerSpecialState =
  | "SKIPPED"
  | "DONT_KNOW"
  | "NOT_RELEVANT"
  | "NOT_THINKING_ABOUT_YET";

export type CareerResponseScaleType =
  | "PERCEPTION"
  | "FREQUENCY"
  | "BEHAVIOR"
  | "EXPERIENCE"
  | "READINESS";

export type CareerQuestionContext =
  | "opening"
  | "reflective"
  | "sensitive"
  | "achievement"
  | "transition_preparation"
  | "closing";

export interface CareerQuestionSlotDef {
  id: string;
  dimension: CareerDimensionId;
  constructIntent: string;
  promptText: string | null;
  responseScaleType: CareerResponseScaleType;
  referencePeriod: string;
  applicabilityRule: string;
  approvalStatus: "PENDING_QUESTION_BANK_APPROVAL" | "APPROVED";
  questionContext: CareerQuestionContext;
  transitionLine?: string;
}

export interface LegacyCareerV1QuestionDef {
  id: string;
  dimension: LegacyCareerV1DimensionId;
  constructIntent: string;
  draftPromptId: string;
  questionContext: CareerQuestionContext;
  transitionLine?: string;
}

export interface CareerResponseItem {
  questionId: string;
  option: CareerOptionKey | null;
  specialState: CareerSpecialState | null;
  updatedAt: string;
}

export type CareerSessionStatus =
  | "DRAFT"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "PARTIALLY_COMPLETED"
  | "NEEDS_REVIEW"
  | "BLOCKED_PENDING_APPROVAL";

export type CareerReliabilityStatus =
  | "DESCRIPTIVE_RESULT"
  | "QUALIFIED_INTERPRETATION"
  | "INSUFFICIENT_EVIDENCE"
  | "INVALID_RESULT";

export interface CareerDimensionScore {
  dimension: CareerDimensionId;
  name: string;
  indonesianName: string;
  activeQuestions: number;
  eligibleNumericCount: number;
  specialStateCounts: Record<CareerSpecialState, number>;
  completenessPct: number;
  meanScore: number | null;
  status: "COMPLETE" | "PARTIALLY_COMPLETE" | "NOT_SCORABLE";
}

export interface CareerScoringOutput {
  questionnaireVersion: string;
  instrumentModel: "V14_6D_24ITEM" | "V2_6D_24SLOT" | "LEGACY_V1_4D_12ITEM";
  overallStatus: "COMPLETE" | "PARTIALLY_COMPLETED" | "INCOMPLETE";
  overallCompletenessPct: number;
  totalEligibleNumeric: number;
  dimensions: CareerDimensionScore[];
  warnings: string[];
}

export interface CareerReliabilityOutput {
  status: CareerReliabilityStatus;
  limitations: string[];
  instrumentValidationStatus:
    | "PENDING_QUESTION_BANK_APPROVAL"
    | "DRAFT_UNVALIDATED"
    | "APPROVED_UNVALIDATED";
}

export interface ExternalCareerEvidenceRecord {
  sourceName: string;
  sourceUrlOrRef: string;
  publisher: string;
  dataPeriod: string;
  accessDate: string;
  geography: string;
  occupationMapping: string;
  taskMappingNote?: string | null;
  methodologyAndLimitations: string;
  staleAfterDays?: number;
  signals?: {
    demandOutlook?: string | null;
    taskDisruption?: string | null;
    marketCompetition?: string | null;
    skillEvolution?: string | null;
    careerLongevity?: string | null;
  };
}

export interface FutureCareerOutlookOutput {
  status: "EVIDENCE_AVAILABLE" | "INSUFFICIENT_EVIDENCE";
  staleDetected: boolean;
  historicalDataSummary: string;
  currentMarketConditionSummary: string;
  scenarioOutlook: {
    horizonSupported: boolean;
    horizonLabel: string | null;
    summary: string;
  };
  evidenceSources: ExternalCareerEvidenceRecord[];
  limitations: string[];
}

export interface CareerResilienceOutput {
  status: "DESCRIPTIVE" | "INSUFFICIENT_EVIDENCE";
  summary: string;
  preparednessSignals: string[];
  assumptionsAvoided: string[];
  limitations: string[];
}

export interface PostCareerReadinessOutput {
  status: "DESCRIPTIVE" | "NOT_YET_CONSIDERED" | "INSUFFICIENT_EVIDENCE";
  ageBasedRuleUsed: false;
  nonBusinessOptionsIncluded: true;
  incomeGuaranteeClaimed: false;
  summary: string;
  considerations: string[];
  limitations: string[];
}

export interface CareerActionRecommendation {
  id: string;
  title: string;
  description: string;
  targetDimensions: CareerDimensionId[];
  costTier: "FREE" | "LOW_COST" | "STRUCTURED";
  phase: "IMMEDIATE_2_WEEKS" | "MEDIUM_1_3_MONTHS" | "LONGER_3_12_MONTHS";
  groundedReason: string;
}

export interface CareerInterpretationOutput {
  snapshot: string;
  dimensionSummaries: Array<{
    dimension: CareerDimensionId;
    title: string;
    summary: string;
    scorable: boolean;
  }>;
  strengths: string[];
  growthAreas: string[];
  nextMoves: string[];
  limitations: string[];
  source: "GEMINI" | "DETERMINISTIC_FALLBACK";
  fallbackReason?: string | null;
}

/** Muatan laporan V1.4: sumber kebenaran hasil. Tanpa skor, persentase, atau agregat lintas dimensi. */
export interface CareerV14Payload {
  instrumentVersion: "V1.4";
  referenceActivity: { id: string; label: string };
  engine: V14EngineResult;
  page: V14ResultPage;
}

export interface CareerReport {
  id: string;
  /** Ada hanya pada laporan V1.4. Bila ada, field scoring/futureOutlook/dll. bersifat inert (kompatibilitas tipe). */
  v14?: CareerV14Payload;
  assessmentId: string;
  userId: string;
  reportVersion: number;
  idempotencyKey: string;
  createdAt: string;
  legacyReadOnly?: boolean;
  versions: {
    questionnaireVersion: string;
    scoringEngineVersion: string;
    reliabilityEngineVersion: string;
    futureOutlookEngineVersion: string;
    resilienceEngineVersion: string;
    postCareerEngineVersion: string;
    actionSelectorVersion: string;
    interpretationEngineVersion: string;
    orchestratorVersion: string;
  };
  scoring: CareerScoringOutput;
  reliability: CareerReliabilityOutput;
  futureOutlook: FutureCareerOutlookOutput;
  resilience: CareerResilienceOutput;
  postCareer: PostCareerReadinessOutput;
  actions: CareerActionRecommendation[];
  interpretation: CareerInterpretationOutput;
  aiMetadata?: AiCallTelemetry | null;
}

export type CareerEligibility = "ELIGIBLE" | "INELIGIBLE";

export interface CareerAssessmentSession {
  id: string;
  /** Pernyataan pengguna tentang status kerja saat ini (validasi populasi, di luar engine). */
  workStatusId?: string | null;
  eligibility?: CareerEligibility | null;
  /** Aktivitas utama sebagai konteks acuan seluruh pertanyaan. Terkunci setelah ada jawaban. */
  referenceActivity?: { id: string; label: string } | null;
  userId: string;
  questionnaireVersion: string;
  status: CareerSessionStatus;
  title: string;
  responses: CareerResponseItem[];
  currentQuestionIndex: number;
  latestReportId: string | null;
  latestReliabilityStatus: CareerReliabilityStatus | null;
  createdAt: string;
  updatedAt: string;
}
