import { and, eq, lte } from "drizzle-orm";

import { pomodoroSchedules, tasks } from "@external/db/drizzle";

import type { Db } from "@server/types";

export type DueSchedule = {
  id: string;
  userId: string;
  taskId: string;
  taskTitle: string;
  sessionStart: Date;
  notifyAt: Date;
  // 通知を開始したデバイスの FCM トークン ID。null なら送信対象なし。
  fcmTokenId: string | null;
};

// 1 起動で扱う上限。取りこぼしは notified=false のまま残り次の分で回収される。
const DEFAULT_LIMIT = 500;

// 通知時刻が到来した未通知スケジュールを、タスク名つきで古い順に取得する。
// (notified, notify_at) の index を使うクエリ。
export const fetchDueSchedules = async (
  db: Db,
  now: Date,
  limit: number = DEFAULT_LIMIT,
): Promise<DueSchedule[]> => {
  return db
    .select({
      id: pomodoroSchedules.id,
      userId: pomodoroSchedules.userId,
      taskId: pomodoroSchedules.taskId,
      taskTitle: tasks.title,
      sessionStart: pomodoroSchedules.sessionStart,
      notifyAt: pomodoroSchedules.notifyAt,
      fcmTokenId: pomodoroSchedules.fcmTokenId,
    })
    .from(pomodoroSchedules)
    .innerJoin(tasks, eq(tasks.id, pomodoroSchedules.taskId))
    .where(and(eq(pomodoroSchedules.notified, false), lte(pomodoroSchedules.notifyAt, now)))
    .orderBy(pomodoroSchedules.notifyAt)
    .limit(limit);
};
