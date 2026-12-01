import { z } from "zod";

export const workplaceOptionSchema = z.enum(["A", "B", "C", "D"]);

export const workplaceSpecialStateSchema = z.enum([
  "SKIPPED",
  "NOT_EXPERIENCED",
  "DONT_KNOW",
  "NOT_RELEVANT",
  "MISSING",
  "INVALID",
]);

export const workplaceResponseItemSchema = z.object({
  questionId: z.string().min(1).max(32),
  option: workplaceOptionSchema.nullable(),
  specialState: workplaceSpecialStateSchema.nullable(),
  updatedAt: z.string().optional(),
});

export const workplaceSessionUpdateSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  currentQuestionIndex: z.number().int().min(0).max(23).optional(),
  responses: z.array(workplaceResponseItemSchema).max(60).optional(),
});

export const workplaceSubmitSchema = z.object({
  idempotencyKey: z.string().min(6).max(120),
});

export const workplaceInterpretationJsonSchema = z.object({
  snapshot: z.string().min(10).max(1500),
  dimensionInterpretations: z
    .array(
      z.object({
        dimension: z.enum(["W1", "W2", "W3", "W4", "W5", "W6"]),
        title: z.string().min(2).max(100),
        summary: z.string().min(10).max(800),
        scorable: z.boolean(),
      })
    )
    .min(1)
    .max(6),
  strengths: z.array(z.string().min(5).max(500)).max(6),
  attentionAreas: z.array(z.string().min(5).max(500)).max(6),
  patternNarratives: z.array(z.string().min(5).max(500)).max(6),
  reflection: z.string().min(10).max(1200),
  nextMoves: z.array(z.string().min(5).max(500)).min(1).max(6),
  limitations: z.array(z.string().min(5).max(500)).min(1).max(8),
});
