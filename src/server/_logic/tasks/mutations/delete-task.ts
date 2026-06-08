import { and, eq } from "drizzle-orm";

import { tasks } from "@external/db/drizzle";

import type { Db } from "@server/types";

// タスク削除。削除できたら true、対象が無ければ（他人 or 不存在）false。
export const deleteTask = async (db: Db, userId: string, id: string): Promise<boolean> => {
  const rows = await db
    .delete(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
    .returning({ id: tasks.id });

  return rows.length > 0;
};
