import { and, eq } from "drizzle-orm";

import { goals } from "@external/db/drizzle";

import type { Goal } from "@external/db/drizzle";
import type { Db } from "@server/types";

// 単一ゴール。本人のものでなければ undefined。
export const fetchGoalById = async (
  db: Db,
  userId: string,
  id: string,
): Promise<Goal | undefined> => {
  const rows = await db
    .select()
    .from(goals)
    .where(and(eq(goals.id, id), eq(goals.userId, userId)))
    .limit(1);

  return rows[0];
};
