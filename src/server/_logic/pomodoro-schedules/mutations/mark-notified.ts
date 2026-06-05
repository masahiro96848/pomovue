import { and, eq } from "drizzle-orm";

import { pomodoroSchedules } from "@external/db/drizzle";

import type { Db } from "@server/types";

// 送信済みスケジュールを notified=true にする（再送防止の冪等フラグ）。
// userId スコープで他人の行は触らない。
export const markScheduleNotified = async (
  db: Db,
  userId: string,
  scheduleId: string,
): Promise<void> => {
  await db
    .update(pomodoroSchedules)
    .set({ notified: true })
    .where(and(eq(pomodoroSchedules.id, scheduleId), eq(pomodoroSchedules.userId, userId)));
};
