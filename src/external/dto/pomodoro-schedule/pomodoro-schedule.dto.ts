import { z } from "zod";

export const createPomodoroScheduleSchema = z.object({
  taskId: z.string().uuid("タスクを選択してください"),
  notifyAt: z.string().datetime(),
  sessionStart: z.string().datetime(),
  fcmTokenId: z.string().uuid().nullable().optional(),
});

export type CreatePomodoroScheduleInput = z.infer<typeof createPomodoroScheduleSchema>;
