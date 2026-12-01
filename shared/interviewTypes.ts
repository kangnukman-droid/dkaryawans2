export type ExpressionId =
  | "EX-01" | "EX-02" | "EX-03" | "EX-04" | "EX-05" | "EX-06"
  | "EX-07" | "EX-08" | "EX-09" | "EX-10" | "EX-11" | "EX-12"
  | "EX-13" | "EX-14" | "EX-15" | "EX-16" | "EX-17" | "EX-18"
  | "EX-19" | "EX-20" | "EX-21" | "EX-22" | "EX-23" | "EX-24";

export type ExpressionCategory =
  | "Ramah"
  | "Mendengarkan"
  | "Berpikir"
  | "Serius"
  | "Empati"
  | "Apresiasi"
  | "Positif"
  | "Transisi"
  | "Penutup";

export type QuestionContext =
  | "opening"
  | "reflective"
  | "sensitive"
  | "achievement"
  | "transition_preparation"
  | "closing";

export type InterviewStage = "PROMPT" | "TRANSITION" | "CLOSING";

export interface ExpressionCatalogEntry {
  id: ExpressionId;
  category: ExpressionCategory;
  meaning: string;
  // null = official asset not supplied yet (renders the neutral fallback portrait)
  assetUrl: string | null;
}

export interface InterviewOption {
  key: string;
  label: string;
  hint?: string;
}

export interface InterviewSpecialOption {
  state: string;
  label: string;
  description?: string;
}

export interface InterviewQuestion {
  id: string;
  groupLabel: string;
  /** Label progres internal; dapat berbeda dari label yang ditampilkan agar konstruk tidak dibocorkan sebelum hasil. */
  progressGroupLabel?: string;
  prompt: string;
  helperNote?: string;
  questionContext: QuestionContext;
  transitionLine?: string;
  options: InterviewOption[];
  allowSkip?: boolean;
  specialOptions?: InterviewSpecialOption[];
}

export interface InterviewAnswer {
  questionId: string;
  selectedOption: string | null;
  specialState: string | null;
}
