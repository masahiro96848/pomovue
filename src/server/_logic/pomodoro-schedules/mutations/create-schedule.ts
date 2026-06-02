import { and, eq } from "drizzle-orm";

import { pomodoroSchedules } from "@external/db/drizzle";

import { AppError } from "../../../lib/errors";

import { assertTaskOwned } from "./assert-task-owned";

import type { PomodoroSchedule } from "@external/db/drizzle";
import type { Db } from "@server/types";
import type { CreatePomodoroScheduleInput } from "../types";

// 通知スケジュール作成。既存の未通知スケジュールを置き換える（1 ユーザー 1 件）。
export const createPomodoroSchedule = async (
  db: Db,
  userId: string,
  input: CreatePomodoroScheduleInput,
): Promise<PomodoroSchedule> => {
  await assertTaskOwned(db, userId, input.taskId);

  await db
    .delete(pomodoroSchedules)
    .where(and(eq(pomodoroSchedules.userId, userId), eq(pomodoroSchedules.notified, false)));

  const [row] = await db
    .insert(pomodoroSchedules)
    .values({
      userId,
      taskId: input.taskId,
      notifyAt: new Date(input.notifyAt),
      sessionStart: new Date(input.sessionStart),
      fcmTokenId: input.fcmTokenId ?? null,
    })
    .returning();

  if (!row) throw new AppError("internal_error", "通知スケジュールの作成に失敗しました");
  return row;
};
