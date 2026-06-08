import { goals } from "@external/db/drizzle";

import { AppError } from "../../../lib/errors";

import type { Goal } from "@external/db/drizzle";
import type { Db } from "@server/types";
import type { CreateGoalInput } from "../types";

// ゴール作成。id は drizzle の $defaultFn(uuidv7) で採番される。
export const createGoal = async (db: Db, userId: string, input: CreateGoalInput): Promise<Goal> => {
  const [goal] = await db
    .insert(goals)
    .values({ ...input, userId })
    .returning();

  if (!goal) throw new AppError("internal_error", "ゴールの作成に失敗しました");
  return goal;
};
