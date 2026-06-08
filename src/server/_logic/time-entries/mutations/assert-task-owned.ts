import { AppError } from "../../../lib/errors";
import { fetchTaskById } from "../../tasks/queries";

import type { Db } from "@server/types";

// taskId に紐付ける前に、そのタスクが本人のものか検証する。なければ 404。
export const assertTaskOwned = async (db: Db, userId: string, taskId: string): Promise<void> => {
  const task = await fetchTaskById(db, userId, taskId);
  if (!task) throw new AppError("not_found", "タスクが見つかりません");
};
