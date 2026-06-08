import { and, desc, eq } from "drizzle-orm";

import { goals } from "@external/db/drizzle";

import type { Goal } from "@external/db/drizzle";
import type { Db } from "@server/types";
import type { GoalStatus } from "../types";

// ユーザーのゴール一覧。status 指定時は絞り込み、作成日時の降順で返す。
export const fetchGoalsByUser = async (
  db: Db,
  userId: string,
  status?: GoalStatus,
): Promise<Goal[]> => {
  const where = status
    ? and(eq(goals.userId, userId), eq(goals.status, status))
    : eq(goals.userId, userId);

  return db.select().from(goals).where(where).orderBy(desc(goals.createdAt));
};
