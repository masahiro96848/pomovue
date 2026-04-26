import { z } from "zod";

export const focusLevelSchema = z.enum(["high", "medium", "low"]);
export const sessionTypeSchema = z.enum(["pomodoro", "manual"]);
export const interruptionReasonSchema = z.enum(["external", "self", "meeting", "other"]);

export const createTimeEntrySchema = z.object({
  taskId: z.string().uuid("タスクを選択してください"),
  goalId: z.string().uuid("ゴールを選択してください").nullable().optional(),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime(),
  durationMinutes: z.number().int().min(1, "1分以上で入力してください"),
  focusLevel: focusLevelSchema,
  sessionType: sessionTypeSchema,
  completed: z.boolean().default(true),
  interruptionReason: interruptionReasonSchema.nullable().optional(),
});

export type CreateTimeEntryInput = z.infer<typeof createTimeEntrySchema>;
