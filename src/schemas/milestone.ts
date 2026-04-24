import { z } from "zod";

export const milestoneStatusSchema = z.enum(["open", "closed"]);

export const createMilestoneSchema = z.object({
  title: z
    .string()
    .min(1, "マイルストーン名を入力してください")
    .max(100, "100文字以内で入力してください"),
  description: z
    .string()
    .max(2000)
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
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

export const updateMilestoneSchema = createMilestoneSchema.partial().extend({
  status: milestoneStatusSchema.optional(),
});

export type CreateMilestoneInput = z.infer<typeof createMilestoneSchema>;
export type UpdateMilestoneInput = z.infer<typeof updateMilestoneSchema>;
