export type WorkplaceDimensionId = "W1" | "W2" | "W3" | "W4" | "W5" | "W6";

export type WorkplaceOptionKey = "A" | "B" | "C" | "D";

export type WorkplaceSpecialState =
  | "SKIPPED"
  | "NOT_EXPERIENCED"
  | "DONT_KNOW"
  | "NOT_RELEVANT"
  | "MISSING"
  | "INVALID";

export type QuestionPolarity = "POSITIVE" | "REVERSE";

export interface WorkplaceQuestionDef {
  id: string;
  dimension: WorkplaceDimensionId;
  constructIntent: string;
  draftPromptId: string;
  auditNote: string;
  polarity: QuestionPolarity;
  questionContext: "opening" | "reflective" | "sensitive" | "achievement" | "transition_preparation" | "closing";
  transitionLine?: string;
}

export interface WorkplaceResponseItem {
  questionId: string;
  option: WorkplaceOptionKey | null;
  specialState: WorkplaceSpecialState | null;
  updatedAt: string;
}

export type WorkplaceSessionStatus =
  | "DRAFT"
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "PROCESSING"
  | "COMPLETED"
  | "PARTIALLY_COMPLETED"
  | "FAILED"
  | "NEEDS_REVIEW";

export type WorkplaceDimensionStatus =
  | "COMPLETE"
  | "PARTIALLY_COMPLETE"
  | "NOT_SCORABLE"
  | "NEEDS_REVIEW";

export type WorkplaceReliabilityStatus =
  | "DESCRIPTIVE_RESULT"
  | "QUALIFIED_INTERPRETATION"
  | "INSUFFICIENT_EVIDENCE"
  | "INVALID_RESULT";

export interface WorkplaceValidationFinding {
  questionId: string;
  code:
    | "UNKNOWN_QUESTION_ID"
    | "INVALID_OPTION"
    | "DUPLICATE_RESPONSE"
    | "VERSION_MISMATCH"
    | "CONFLICTING_STATE";
  message: string;
}

export interface WorkplaceInputValidationOutput {
  valid: boolean;
  assessmentVersion: string;
  findings: WorkplaceValidationFinding[];
  normalizedResponses: Record<string, WorkplaceResponseItem>;
  answeredCount: number;
  numericCount: number;
  specialCounts: Record<WorkplaceSpecialState, number>;
}

export interface WorkplaceDimensionScore {
  dimension: WorkplaceDimensionId;
  name: string;
  indonesianName: string;
  activeQuestions: number;
  eligibleNumericCount: number;
  specialCounts: Record<WorkplaceSpecialState, number>;
  completenessPct: number;
  meanScore: number | null;
  status: WorkplaceDimensionStatus;
  notes: string[];
}

export interface WorkplaceScoringOutput {
  questionnaireVersion: string;
  overallStatus: "COMPLETE" | "PARTIALLY_COMPLETED" | "INCOMPLETE" | "NEEDS_REVIEW";
  overallCompletenessPct: number;
  totalEligibleNumeric: number;
  dimensions: WorkplaceDimensionScore[];
  provisionalConfigUsed: {
    minNumericPerDimension: number;
    status: "PROVISIONAL_UNVALIDATED";
  };
  warnings: string[];
}

export interface WorkplaceReliabilityComponents {
  r1ResponseCompleteness: { status: string; detail: string };
  r2DataIntegrity: { status: string; detail: string };
  r3AssessmentConsistency: { status: string; detail: string };
  r4MeasurementValidity: { status: "NOT_ESTABLISHED"; detail: string };
  r5ResultStability: { status: string; detail: string };
  r6InterpretationConfidence: { status: WorkplaceReliabilityStatus; detail: string };
}

export interface WorkplaceReliabilityOutput {
  status: WorkplaceReliabilityStatus;
  gateDecision: {
    allowScoringDisplay: boolean;
    allowPatternDetection: boolean;
    allowInterpretation: boolean;
    scope: "BLOCKED" | "DESCRIPTIVE_ONLY" | "QUALIFIED_INTERPRETATION";
    reason: string;
  };
  components: WorkplaceReliabilityComponents;
  limitations: string[];
}

export interface CandidatePatternDef {
  id: string;
  name: string;
  dimensionCombination: string;
  supportingDimensions: WorkplaceDimensionId[];
  enabled: false;
  approvalStatus: "CANDIDATE_UNVALIDATED";
}

export interface WorkplacePatternOutput {
  candidatePatternsEnabled: false;
  triggeredPatterns: Array<{
    patternId: string;
    name: string;
    supportingDimensions: WorkplaceDimensionId[];
    evidenceReferences: string[];
    limitations: string[];
  }>;
  suppressedReason: string;
  registeredCandidateCount: number;
}

export interface WorkplaceInterpretationOutput {
  reportStatus: "INTERPRETED" | "DESCRIPTIVE_LIMITED" | "BLOCKED";
  snapshot: string;
  dimensionInterpretations: Array<{
    dimension: WorkplaceDimensionId;
    title: string;
    summary: string;
    scorable: boolean;
  }>;
  strengths: string[];
  attentionAreas: string[];
  patternNarratives: string[];
  reflection: string;
  nextMoves: string[];
  limitations: string[];
  source: "GEMINI" | "DETERMINISTIC_FALLBACK";
  fallbackReason?: string | null;
}

export interface WorkplaceEngineEnvelope<T> {
  assessmentId: string;
  assessmentVersion: string;
  engine: string;
  engineVersion: string;
  status: "success" | "warning" | "blocked" | "failed";
  inputHash: string;
  result: T;
  warnings: string[];
  errors: string[];
  processedAt: string;
}

export interface WorkplaceAuditEntry {
  id: string;
  assessmentId: string;
  userId: string;
  action: "SESSION_CREATED" | "RESPONSE_SAVED" | "STATUS_CHANGED" | "PROCESSING_ATTEMPT" | "PROCESSING_FAILED" | "REPORT_GENERATED";
  detail: string;
  timestamp: string;
}

export interface WorkplaceReport {
  id: string;
  assessmentId: string;
  userId: string;
  reportVersion: number;
  idempotencyKey: string;
  processingId: string;
  createdAt: string;
  versions: {
    questionnaireVersion: string;
    scoringEngineVersion: string;
    reliabilityEngineVersion: string;
    patternEngineVersion: string;
    interpretationEngineVersion: string;
    orchestratorVersion: string;
  };
  validation: WorkplaceEngineEnvelope<WorkplaceInputValidationOutput>;
  scoring: WorkplaceEngineEnvelope<WorkplaceScoringOutput>;
  reliability: WorkplaceEngineEnvelope<WorkplaceReliabilityOutput>;
  patterns: WorkplaceEngineEnvelope<WorkplacePatternOutput>;
  interpretation: WorkplaceEngineEnvelope<WorkplaceInterpretationOutput>;
}

export interface WorkplaceAssessmentSession {
  id: string;
  userId: string;
  questionnaireVersion: string;
  status: WorkplaceSessionStatus;
  title: string;
  responses: WorkplaceResponseItem[];
  currentQuestionIndex: number;
  latestReportId: string | null;
  latestReliabilityStatus: WorkplaceReliabilityStatus | null;
  createdAt: string;
  updatedAt: string;
}
