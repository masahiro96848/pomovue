import { z } from "zod";

export const focusLevelSchema = z.enum(["high", "medium", "low"]);
export type FocusLevel = z.infer<typeof focusLevelSchema>;

export const sessionTypeSchema = z.enum(["pomodoro", "manual"]);
export const interruptionReasonSchema = z.enum(["external", "self", "meeting", "other"]);

export const createTimeEntrySchema = z.object({
  taskId: z.string().uuid("タスクを選択してください"),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime(),
  durationMinutes: z.number().int().min(1, "1分以上で入力してください"),
  focusLevel: focusLevelSchema.nullable(),
  sessionType: sessionTypeSchema,
  completed: z.boolean().default(true),
  interruptionReason: interruptionReasonSchema.nullable().optional(),
});

export type CreateTimeEntryInput = z.infer<typeof createTimeEntrySchema>;

export const updateTimeEntrySchema = z.object({
  focusLevel: focusLevelSchema.nullable(),
});

export type UpdateTimeEntryInput = z.infer<typeof updateTimeEntrySchema>;
