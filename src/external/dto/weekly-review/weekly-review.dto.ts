import { z } from "zod";

export const moodSchema = z.enum(["great", "good", "normal", "tired", "tough"]);

export const updateWeeklyReviewSchema = z.object({
  mood: moodSchema.optional(),
  reflection: z.string().max(2000, "2000文字以内で入力してください").optional(),
});

export type UpdateWeeklyReviewInput = z.infer<typeof updateWeeklyReviewSchema>;
