import type {
  ExpressionCatalogEntry,
  ExpressionId,
  QuestionContext,
} from "./interviewTypes.ts";

/**
 * Asset coverage (Visual Handoff V1): the supplied Sarah reference sheet contains
 * 10 panels, not 24. Only the expressions that visibly match a panel are mapped
 * below (EX-01, 03, 09, 11, 12, 19, 20). All other IDs keep `assetUrl: null`
 * (MISSING) and resolve to the EX-01 portrait at render time — see
 * `resolveExpressionAsset`. Panels 03 (surprised), 05 (tongue wink) and 07
 * (laughing) are intentionally unmapped: no catalog meaning fits them.
 * Mapping is approximate and should be confirmed by the brand owner.
 */
export const EXPRESSION_CATALOG: Record<ExpressionId, ExpressionCatalogEntry> = {
  "EX-01": { id: "EX-01", category: "Ramah", meaning: "Senyum ramah", assetUrl: "/assets/sarah/panel-01.jpg" },
  "EX-02": { id: "EX-02", category: "Ramah", meaning: "Senyum lebar", assetUrl: null },
  "EX-03": { id: "EX-03", category: "Ramah", meaning: "Senyum tipis", assetUrl: "/assets/sarah/panel-10.jpg" },
  "EX-04": { id: "EX-04", category: "Mendengarkan", meaning: "Mengangguk", assetUrl: null },
  "EX-05": { id: "EX-05", category: "Mendengarkan", meaning: "Fokus memperhatikan", assetUrl: null },
  "EX-06": { id: "EX-06", category: "Mendengarkan", meaning: "Kepala sedikit miring", assetUrl: null },
  "EX-07": { id: "EX-07", category: "Mendengarkan", meaning: "Alis sedikit terangkat", assetUrl: null },
  "EX-08": { id: "EX-08", category: "Mendengarkan", meaning: "Memahami", assetUrl: null },
  "EX-09": { id: "EX-09", category: "Berpikir", meaning: "Berpikir", assetUrl: "/assets/sarah/panel-04.jpg" },
  "EX-10": { id: "EX-10", category: "Berpikir", meaning: "Melihat ke atas", assetUrl: null },
  "EX-11": { id: "EX-11", category: "Berpikir", meaning: "Alis berkerut ringan", assetUrl: "/assets/sarah/panel-06.jpg" },
  "EX-12": { id: "EX-12", category: "Berpikir", meaning: "Penasaran", assetUrl: "/assets/sarah/panel-08.jpg" },
  "EX-13": { id: "EX-13", category: "Serius", meaning: "Serius", assetUrl: null },
  "EX-14": { id: "EX-14", category: "Empati", meaning: "Prihatin", assetUrl: null },
  "EX-15": { id: "EX-15", category: "Empati", meaning: "Empati", assetUrl: null },
  "EX-16": { id: "EX-16", category: "Empati", meaning: "Tenang dan meyakinkan", assetUrl: null },
  "EX-17": { id: "EX-17", category: "Apresiasi", meaning: "Senyum apresiatif", assetUrl: null },
  "EX-18": { id: "EX-18", category: "Apresiasi", meaning: "Bangga", assetUrl: null },
  "EX-19": { id: "EX-19", category: "Positif", meaning: "Antusias", assetUrl: "/assets/sarah/panel-09.jpg" },
  "EX-20": { id: "EX-20", category: "Positif", meaning: "Memberi semangat", assetUrl: "/assets/sarah/panel-02.jpg" },
  "EX-21": { id: "EX-21", category: "Transisi", meaning: "Senyum menenangkan", assetUrl: null },
  "EX-22": { id: "EX-22", category: "Transisi", meaning: "Serius reflektif", assetUrl: null },
  "EX-23": { id: "EX-23", category: "Penutup", meaning: "Senyum puas", assetUrl: null },
  "EX-24": { id: "EX-24", category: "Penutup", meaning: "Ramah dan optimistis", assetUrl: null },
};

export interface ExpressionMappingConfig {
  byContext: Record<QuestionContext, ExpressionId>;
  onAnswerSaved: ExpressionId;
  onTransition: ExpressionId;
  onSensitiveAnswer: ExpressionId;
  fallback: ExpressionId;
}

export const DEFAULT_EXPRESSION_MAPPING: ExpressionMappingConfig = {
  byContext: {
    opening: "EX-01",
    reflective: "EX-09",
    sensitive: "EX-16",
    achievement: "EX-17",
    transition_preparation: "EX-20",
    closing: "EX-24",
  },
  onAnswerSaved: "EX-04",
  onTransition: "EX-21",
  onSensitiveAnswer: "EX-15",
  fallback: "EX-01",
};

export function resolveInterviewerExpression(params: {
  questionContext: QuestionContext;
  stage: "PROMPT" | "TRANSITION" | "CLOSING";
  isSpecialOrSensitiveResponse?: boolean;
  mapping?: ExpressionMappingConfig;
}): ExpressionCatalogEntry {
  const cfg = params.mapping ?? DEFAULT_EXPRESSION_MAPPING;
  let id: ExpressionId = cfg.fallback;

  if (params.stage === "CLOSING") {
    id = cfg.byContext.closing;
  } else if (params.stage === "TRANSITION") {
    id = params.isSpecialOrSensitiveResponse ? cfg.onSensitiveAnswer : cfg.onTransition;
  } else {
    id = cfg.byContext[params.questionContext] ?? cfg.fallback;
  }

  return EXPRESSION_CATALOG[id] ?? EXPRESSION_CATALOG[cfg.fallback];
}

export interface ResolvedExpressionAsset {
  url: string | null;
  /** True when the requested expression has no official asset and the neutral fallback is shown. */
  isFallback: boolean;
  requestedId: ExpressionId;
  shownId: ExpressionId;
}

/** Resolve the image to display for an expression, falling back to the neutral portrait. */
export function resolveExpressionAsset(
  expression: ExpressionCatalogEntry,
  fallbackId: ExpressionId = DEFAULT_EXPRESSION_MAPPING.fallback
): ResolvedExpressionAsset {
  if (expression.assetUrl) {
    return { url: expression.assetUrl, isFallback: false, requestedId: expression.id, shownId: expression.id };
  }
  const fb = EXPRESSION_CATALOG[fallbackId];
  return { url: fb?.assetUrl ?? null, isFallback: true, requestedId: expression.id, shownId: fallbackId };
}
