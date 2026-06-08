import { and, eq } from "drizzle-orm";

import { tasks } from "@external/db/drizzle";

import type { Db } from "@server/types";
import type { TaskWithStats } from "../types";

import { fetchTaskStatsByTaskIds } from "./task-stats";

// 単一タスク + time_entries の集計。本人のものでなければ undefined。
export const fetchTaskById = async (
  db: Db,
  userId: string,
  id: string,
): Promise<TaskWithStats | undefined> => {
  const rows = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
    .limit(1);

  const task = rows[0];
  if (!task) return undefined;

  const statsByTask = await fetchTaskStatsByTaskIds(db, userId, [task.id]);
  const stats = statsByTask.get(task.id);
  return {
    ...task,
    pomodoroCount: stats?.pomodoroCount ?? 0,
    totalMinutes: stats?.totalMinutes ?? 0,
  };
};
