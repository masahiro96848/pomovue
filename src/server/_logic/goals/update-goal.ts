import { and, eq } from "drizzle-orm";

import { goals } from "@external/db/drizzle";

import { fetchGoalById } from "./fetch-goal";

import type { Goal } from "@external/db/drizzle";
import type { Db } from "@server/types";
import type { UpdateGoalInput } from "./types";

// ゴール更新。本人のものでなければ undefined。空更新は現在値をそのまま返す。
export const updateGoal = async (
  db: Db,
  userId: string,
  id: string,
  input: UpdateGoalInput,
): Promise<Goal | undefined> => {
  if (Object.keys(input).length === 0) return fetchGoalById(db, userId, id);

  const [goal] = await db
    .update(goals)
    .set(input)
    .where(and(eq(goals.id, id), eq(goals.userId, userId)))
    .returning();

  return goal;
};
