import { and, eq } from "drizzle-orm";

import { pomodoroSchedules } from "@external/db/drizzle";

import type { Db } from "@server/types";

// 本人の未通知スケジュールを全削除する。冪等。
export const deletePendingSchedules = async (db: Db, userId: string): Promise<void> => {
  await db
    .delete(pomodoroSchedules)
    .where(and(eq(pomodoroSchedules.userId, userId), eq(pomodoroSchedules.notified, false)));
};
