import { and, desc, eq } from "drizzle-orm";

import { tasks } from "@external/db/drizzle";

import type { Task } from "@external/db/drizzle";
import type { Db } from "@server/types";
import type { TaskStatus } from "../types";

type TaskFilters = { goalId?: string; status?: TaskStatus };

// ユーザーのタスク一覧。goalId / status で絞り込み、作成日時の降順で返す。
export const fetchTasksByUser = async (
  db: Db,
  userId: string,
  filters: TaskFilters = {},
): Promise<Task[]> => {
  const conditions = [eq(tasks.userId, userId)];
  if (filters.goalId) conditions.push(eq(tasks.goalId, filters.goalId));
  if (filters.status) conditions.push(eq(tasks.status, filters.status));

  return db
    .select()
    .from(tasks)
    .where(and(...conditions))
    .orderBy(desc(tasks.createdAt));
};
