import { tasks } from "@external/db/drizzle";

import { AppError } from "../../../lib/errors";

import { assertGoalOwned } from "./assert-goal-owned";

import type { Task } from "@external/db/drizzle";
import type { Db } from "@server/types";
import type { CreateTaskInput } from "../types";

// タスク作成。id は drizzle の $defaultFn(uuidv7) で採番。
// goalId 指定時は本人のゴールであることを検証する。
export const createTask = async (db: Db, userId: string, input: CreateTaskInput): Promise<Task> => {
  if (input.goalId) await assertGoalOwned(db, userId, input.goalId);

  const [task] = await db
    .insert(tasks)
    .values({
      userId,
      title: input.title,
      description: input.description,
      goalId: input.goalId,
      priority: input.priority,
      scheduledDate: input.scheduledDate,
      scheduledStartTime: input.scheduledStartTime ? new Date(input.scheduledStartTime) : undefined,
      scheduledEndTime: input.scheduledEndTime ? new Date(input.scheduledEndTime) : undefined,
      estimatedPomodoros: input.estimatedPomodoros,
    })
    .returning();

  if (!task) throw new AppError("internal_error", "タスクの作成に失敗しました");
  return task;
};
