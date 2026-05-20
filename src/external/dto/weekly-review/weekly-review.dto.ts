import { z } from "zod";

import { nextActionsSchema } from "./next-action.dto";

export const upsertWeeklyReviewSchema = z.object({
  weekStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日付形式が不正です"),
  achievement: z.string().max(2000, "2000文字以内で入力してください").nullable().optional(),
  improvement: z.string().max(2000, "2000文字以内で入力してください").nullable().optional(),
  nextAction: z.string().max(2000, "2000文字以内で入力してください").nullable().optional(),
  nextActions: nextActionsSchema.nullable().optional(),
  memo: z.string().max(2000, "2000文字以内で入力してください").nullable().optional(),
});

export type UpsertWeeklyReviewInput = z.infer<typeof upsertWeeklyReviewSchema>;
