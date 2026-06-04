import { and, desc, eq } from "drizzle-orm";

import { tasks } from "@external/db/drizzle";

import type { Db } from "@server/types";
import type { TaskStatus, TaskWithStats } from "../types";

import { fetchTaskStatsByTaskIds } from "./task-stats";

type TaskFilters = { goalId?: string; status?: TaskStatus };

// ユーザーのタスク一覧。goalId / status で絞り込み、作成日時の降順で返す。
// 各タスクに time_entries の集計（pomodoroCount / totalMinutes）を結合する。
export const fetchTasksByUser = async (
  db: Db,
  userId: string,
  filters: TaskFilters = {},
): Promise<TaskWithStats[]> => {
  const conditions = [eq(tasks.userId, userId)];
  if (filters.goalId) conditions.push(eq(tasks.goalId, filters.goalId));
  if (filters.status) conditions.push(eq(tasks.status, filters.status));

  const rows = await db
    .select()
    .from(tasks)
    .where(and(...conditions))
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
