// PROVISIONAL CONFIGURATION — SEPARATED FROM PRODUCTION CALIBRATED RULES
// Referensi: Open Decisions OD-WC-03, OD-WC-04, OD-WC-05, OD-WC-06, OD-WC-07, OD-WC-08

export const WORKPLACE_PROVISIONAL_CONFIG = {
  configStatus: "PROVISIONAL_UNVALIDATED" as const,
  // OD-WC-03: Minimum valid numeric responses per dimension (temporary structural rule: >= 1 allows descriptive calculation; < 4 marks PARTIALLY_COMPLETE)
  minNumericPerDimensionForDescriptiveMean: 1,
  questionsPerDimension: 4,
  // OD-WC-04: Overall completion threshold for COMPLETE status (all 24 answered or >= 3 numeric per dim)
  minDimensionsWithFullNumericForQualified: 4,
  // OD-WC-06: Overall score is NOT calculated by default
  computeOverallScore: false,
  // OD-WC-07 & OD-WC-08: Candidate patterns remain DISABLED until trigger & overlap rules are approved
  candidatePatternsEnabled: false,
} as const;
