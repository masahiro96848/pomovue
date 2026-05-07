import { z } from "zod";

export const milestoneStatusSchema = z.enum(["open", "closed"]);

const milestoneFields = z.object({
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

const dateRangeRefinement = {
  check: (d: { startDate?: string | undefined; endDate?: string | undefined }) =>
    !d.startDate || !d.endDate || d.startDate <= d.endDate,
  message: "終了日は開始日以降にしてください",
  path: ["endDate"] as [string],
};

export const createMilestoneSchema = milestoneFields.refine(dateRangeRefinement.check, {
  message: dateRangeRefinement.message,
  path: dateRangeRefinement.path,
});

export const updateMilestoneSchema = milestoneFields
  .partial()
  .extend({ status: milestoneStatusSchema.optional() })
  .refine(dateRangeRefinement.check, {
    message: dateRangeRefinement.message,
    path: dateRangeRefinement.path,
  });

export type CreateMilestoneInput = z.infer<typeof createMilestoneSchema>;
export type UpdateMilestoneInput = z.infer<typeof updateMilestoneSchema>;
