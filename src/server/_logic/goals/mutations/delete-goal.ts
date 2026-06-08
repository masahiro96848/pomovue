import { and, eq } from "drizzle-orm";

import { goals } from "@external/db/drizzle";

import type { Db } from "@server/types";

// ゴール削除。削除できたら true、対象が無ければ（他人 or 不存在）false。
export const deleteGoal = async (db: Db, userId: string, id: string): Promise<boolean> => {
  const rows = await db
    .delete(goals)
    .where(and(eq(goals.id, id), eq(goals.userId, userId)))
    .returning({ id: goals.id });

  return rows.length > 0;
};
