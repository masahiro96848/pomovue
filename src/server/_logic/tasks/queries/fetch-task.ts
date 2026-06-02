import { and, eq } from "drizzle-orm";

import { tasks } from "@external/db/drizzle";

import type { Task } from "@external/db/drizzle";
import type { Db } from "@server/types";

// 単一タスク。本人のものでなければ undefined。
export const fetchTaskById = async (
  db: Db,
  userId: string,
  id: string,
): Promise<Task | undefined> => {
  const rows = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
    .limit(1);

  return rows[0];
};
