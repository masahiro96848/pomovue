import { z } from "zod";

export const goalStatusSchema = z.enum(["active", "completed", "archived"]);

const goalFields = z.object({
  name: z.string().min(1, "ゴール名を入力してください").max(100, "100文字以内で入力してください"),
  description: z.string().max(2000).optional(),
  color: z.string().max(20).optional(),
  startDate: z
    .string()
    .optional()
    .transform((v) => (v === "" ? undefined : v))
    .pipe(z.string().date().optional()),
  endDate: z
    .string()
    .optional()
    .transform((v) => (v === "" ? undefined : v))
    .pipe(z.string().date().optional()),
});

const dateRangeRefinement = {
  check: (d: { startDate?: string | undefined; endDate?: string | undefined }) =>
    !d.startDate || !d.endDate || d.startDate <= d.endDate,
  message: "終了日は開始日以降にしてください",
  path: ["endDate"] as [string],
};

export const createGoalSchema = goalFields.refine(dateRangeRefinement.check, {
  message: dateRangeRefinement.message,
  path: dateRangeRefinement.path,
});

export const updateGoalSchema = goalFields
  .partial()
  .extend({ status: goalStatusSchema.optional() })
  .refine(dateRangeRefinement.check, {
    message: dateRangeRefinement.message,
    path: dateRangeRefinement.path,
  });

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
