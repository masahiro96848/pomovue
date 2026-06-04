import { and, eq, inArray, sql } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import type { Db } from "@server/types";

export type TaskStats = {
  pomodoroCount: number;
  totalMinutes: number;
};

// time_entries を taskId ごとに集計する。
// pomodoroCount = 完了ポモドーロ件数、totalMinutes = 全エントリ（中断・手動含む）の作業時間合計。
export const fetchTaskStatsByTaskIds = async (
  db: Db,
  userId: string,
  taskIds: string[],
): Promise<Map<string, TaskStats>> => {
  if (taskIds.length === 0) return new Map();

  const rows = await db
    .select({
      taskId: timeEntries.taskId,
      pomodoroCount: sql<number>`sum(case when ${timeEntries.sessionType} = 'pomodoro' and ${timeEntries.completed} = 1 then 1 else 0 end)`,
      totalMinutes: sql<number>`coalesce(sum(${timeEntries.durationMinutes}), 0)`,
    })
    .from(timeEntries)
    .where(and(eq(timeEntries.userId, userId), inArray(timeEntries.taskId, taskIds)))
    .groupBy(timeEntries.taskId);

  return new Map(
    rows.map((row) => [
      row.taskId,
      { pomodoroCount: Number(row.pomodoroCount), totalMinutes: Number(row.totalMinutes) },
    ]),
  );
};
