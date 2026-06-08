import { AppError } from "../../../lib/errors";
import { fetchGoalById } from "../../goals/queries";

import type { Db } from "@server/types";

// goalId を紐付ける前に、そのゴールが本人のものか検証する。なければ 404。
export const assertGoalOwned = async (db: Db, userId: string, goalId: string): Promise<void> => {
  const goal = await fetchGoalById(db, userId, goalId);
  if (!goal) throw new AppError("not_found", "ゴールが見つかりません");
};
