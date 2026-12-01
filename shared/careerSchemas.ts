import { z } from "zod";

export const careerOptionSchema = z.enum(["A", "B", "C", "D"]);
export const careerSpecialStateSchema = z.enum([
  "SKIPPED",
  "DONT_KNOW",
  "NOT_RELEVANT",
  "NOT_THINKING_ABOUT_YET",
]);

export const careerResponseItemSchema = z
  .object({
    questionId: z.string().min(1).max(32),
    option: careerOptionSchema.nullable(),
    specialState: careerSpecialStateSchema.nullable(),
    updatedAt: z.string().optional(),
  })
  .refine((item) => !(item.option !== null && item.specialState !== null), {
    message: "Respons tidak boleh memiliki nilai numerik dan specialState sekaligus.",
  });

export const careerSessionUpdateSchema = z.object({
  workStatusId: z.string().min(1).max(64).optional(),
  referenceActivityId: z.string().min(1).max(64).optional(),
  title: z.string().min(1).max(160).optional(),
  currentQuestionIndex: z.number().int().min(0).max(23).optional(),
  responses: z.array(careerResponseItemSchema).max(24).optional(),
});

export const careerSubmitSchema = z.object({
  idempotencyKey: z.string().min(6).max(120),
});

export const careerInterpretationJsonSchema = z.object({
  snapshot: z.string().min(10).max(1500),
  dimensionSummaries: z
    .array(
      z.object({
        dimension: z.enum(["C1", "C2", "C3", "C4", "C5", "C6"]),
        title: z.string().min(2).max(120),
        summary: z.string().min(10).max(800),
        scorable: z.boolean(),
      })
    )
    .min(1)
    .max(6),
  strengths: z.array(z.string().min(5).max(500)).max(6),
  growthAreas: z.array(z.string().min(5).max(500)).max(6),
  nextMoves: z.array(z.string().min(5).max(500)).min(1).max(6),
  limitations: z.array(z.string().min(5).max(500)).min(1).max(8),
});
