import { and, desc, eq, gte, isNull, lte, or } from "drizzle-orm";

import { tasks } from "@external/db/drizzle";

import type { Db } from "@server/types";
import type { TaskWithStats } from "../types";

import { fetchTaskStatsByTaskIds } from "./task-stats";

// Today カレンダー表示に必要なタスクだけを返す（3 レーンの union）。
//   - 予定済み: scheduledDate が [from, to]（包含）のタスク（全ステータス。完了も当日分は残す）
//     → 今日やることリスト（時刻なし）+ カレンダー（時刻あり）を含む
//   - インボックス: 真の未計画（scheduledDate=null）かつ status=todo
// 全タスク取得を避けることで、続く time_entries の統計集計を返却タスクに限定し読み取り行数を抑える。
// （scheduledStartTime が非 null のタスクは必ず scheduledDate を持つ不変条件を前提にする）
export const fetchTasksForCalendar = async (
  db: Db,
  userId: string,
  from: string,
  to: string,
): Promise<TaskWithStats[]> => {
  const rows = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, userId),
        or(
          and(gte(tasks.scheduledDate, from), lte(tasks.scheduledDate, to)),
          and(isNull(tasks.scheduledDate), eq(tasks.status, "todo")),
        ),
      ),
    )
    .orderBy(desc(tasks.createdAt));

  const statsByTask = await fetchTaskStatsByTaskIds(
    db,
    userId,
    rows.map((row) => row.id),
  );

  return rows.map((task) => {
    const stats = statsByTask.get(task.id);
    return {
      ...task,
      pomodoroCount: stats?.pomodoroCount ?? 0,
      totalMinutes: stats?.totalMinutes ?? 0,
    };
  });
};
