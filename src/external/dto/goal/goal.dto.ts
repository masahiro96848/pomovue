import { z } from "zod";

export const goalStatusSchema = z.enum(["active", "completed", "archived"]);

export const createGoalSchema = z.object({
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

export const updateGoalSchema = createGoalSchema.partial().extend({
  status: goalStatusSchema.optional(),
});

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
