import type {
  ComparisonReference,
  CompensationInput,
  EmploymentProfile,
  OrchestratorPipelineResult,
} from "../../shared/types.ts";
import { runInputEngine } from "./inputEngine.ts";
import { runJobClassificationEngine } from "./jobClassificationEngine.ts";
import { runCompensationNormalizationEngine } from "./compensationNormalizationEngine.ts";
import { runSourceClassificationEngine } from "./sourceClassificationEngine.ts";
import { runComparabilityEngine } from "./comparabilityEngine.ts";
import { runSalaryCalculationEngine } from "./salaryCalculationEngine.ts";
import { runReliabilityEngine } from "./reliabilityEngine.ts";
import {
  type GeminiClientLike,
  runInterpretationEngine,
} from "./interpretationEngine.ts";

export const ORCHESTRATOR_VERSION = "1.0.0";

export async function runSalaryIntelligenceOrchestrator(params: {
  assessmentId: string;
  profile: EmploymentProfile;
  compensation: CompensationInput;
  comparisonReferences: ComparisonReference[];
  geminiClient?: GeminiClientLike | null;
  aiConsentGranted?: boolean;
  referenceDate?: Date;
}): Promise<OrchestratorPipelineResult> {
  const {
    assessmentId,
    profile,
    compensation,
    comparisonReferences,
    geminiClient,
    aiConsentGranted,
    referenceDate,
  } = params;

  // 1. Input Engine
  const input = runInputEngine({
    assessmentId,
    profile,
    compensation,
    comparisonReferences,
  });

  // 2. Job Classification Engine
  const jobClassification = runJobClassificationEngine({
    assessmentId,
    profile: input.output.sanitizedProfile,
  });

  // 3. Compensation Normalization Engine
  const normalization = runCompensationNormalizationEngine({
    assessmentId,
    profile: input.output.sanitizedProfile,
    compensation: input.output.sanitizedCompensation,
  });

  // 4. Source Classification Engine
  const sourceClassification = runSourceClassificationEngine({
    assessmentId,
    references: input.output.sanitizedReferences,
    referenceDate,
  });

  // Gate: Stop dependent comparison/calculation if critical upstream input validation failed
  if (!input.output.canProceedToSnapshot) {
    const blockedReason =
      input.errors[0] || "Validasi input kritis gagal; pemrosesan perhitungan dihentikan.";

    const emptyComparability = runComparabilityEngine({
      assessmentId,
      profile: input.output.sanitizedProfile,
      jobClassification: jobClassification.output,
      normalization: normalization.output,
      sourceClassification: sourceClassification.output,
      references: [],
    });
    emptyComparability.status = "BLOCKED";
    emptyComparability.errors.push(blockedReason);

    const emptyCalculation = runSalaryCalculationEngine({
      assessmentId,
      normalization: normalization.output,
      comparability: emptyComparability.output,
      references: [],
    });
    emptyCalculation.status = "BLOCKED";
    emptyCalculation.errors.push(blockedReason);

    const blockedReliability = runReliabilityEngine({
      assessmentId,
      inputOutput: input.output,
      jobClassification: jobClassification.output,
      normalization: normalization.output,
      sourceClassification: sourceClassification.output,
      comparability: emptyComparability.output,
      calculation: emptyCalculation.output,
    });
    blockedReliability.status = "BLOCKED";

    const blockedInterpretation = await runInterpretationEngine({
      assessmentId,
      jobClassification: jobClassification.output,
      normalization: normalization.output,
      calculation: emptyCalculation.output,
      reliability: blockedReliability.output,
      geminiClient: null,
    });
    blockedInterpretation.status = "BLOCKED";

    return {
      assessmentId,
      orchestratorVersion: ORCHESTRATOR_VERSION,
      executedAt: new Date().toISOString(),
      blocked: true,
      blockReason: blockedReason,
      input,
      jobClassification,
      normalization,
      sourceClassification,
      comparability: emptyComparability,
      calculation: emptyCalculation,
      reliability: blockedReliability,
      interpretation: blockedInterpretation,
    };
  }

  // 5. Comparability Engine
  const comparability = runComparabilityEngine({
    assessmentId,
    profile: input.output.sanitizedProfile,
    jobClassification: jobClassification.output,
    normalization: normalization.output,
    sourceClassification: sourceClassification.output,
    references: input.output.sanitizedReferences,
  });

  // 6. Salary Calculation Engine
  const calculation = runSalaryCalculationEngine({
    assessmentId,
    normalization: normalization.output,
    comparability: comparability.output,
    references: input.output.sanitizedReferences,
  });

  // 7. Reliability Engine
  const reliability = runReliabilityEngine({
    assessmentId,
    inputOutput: input.output,
    jobClassification: jobClassification.output,
    normalization: normalization.output,
    sourceClassification: sourceClassification.output,
    comparability: comparability.output,
    calculation: calculation.output,
  });

  // 8. Interpretation Engine
  const interpretation = await runInterpretationEngine({
    assessmentId,
    jobClassification: jobClassification.output,
    normalization: normalization.output,
    calculation: calculation.output,
    reliability: reliability.output,
    geminiClient,
    aiConsentGranted,
  });

  return {
    assessmentId,
    orchestratorVersion: ORCHESTRATOR_VERSION,
    executedAt: new Date().toISOString(),
    blocked: false,
    blockReason: null,
    input,
    jobClassification,
    normalization,
    sourceClassification,
    comparability,
    calculation,
    reliability,
    interpretation,
  };
}
