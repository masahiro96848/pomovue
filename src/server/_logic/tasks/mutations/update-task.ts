import { and, eq } from "drizzle-orm";

import { tasks } from "@external/db/drizzle";

import { fetchTaskById } from "../queries";

import { assertGoalOwned } from "./assert-goal-owned";

import type { NewTask, Task } from "@external/db/drizzle";
import type { Db } from "@server/types";
import type { UpdateTaskInput } from "../types";

// ISO 文字列 → Date。null はクリア、undefined は据え置き。
const toTimestamp = (value: string | null | undefined): Date | null | undefined => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return new Date(value);
};

// タスク更新。本人のものでなければ undefined。空更新は現在値をそのまま返す。
// status を done にすると completedAt を打刻、todo に戻すとクリアする。
export const updateTask = async (
  db: Db,
  userId: string,
  id: string,
  input: UpdateTaskInput,
): Promise<Task | undefined> => {
  if (input.goalId) await assertGoalOwned(db, userId, input.goalId);

  const patch: Partial<NewTask> = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.description !== undefined) patch.description = input.description;
  if (input.goalId !== undefined) patch.goalId = input.goalId;
  if (input.priority !== undefined) patch.priority = input.priority;
  if (input.scheduledDate !== undefined) patch.scheduledDate = input.scheduledDate;
  if (input.scheduledStartTime !== undefined)
    patch.scheduledStartTime = toTimestamp(input.scheduledStartTime);
  if (input.scheduledEndTime !== undefined)
    patch.scheduledEndTime = toTimestamp(input.scheduledEndTime);
  if (input.estimatedPomodoros !== undefined) patch.estimatedPomodoros = input.estimatedPomodoros;
  if (input.addedToTodayAt !== undefined) patch.addedToTodayAt = toTimestamp(input.addedToTodayAt);
  if (input.status !== undefined) {
    patch.status = input.status;
    patch.completedAt = input.status === "done" ? new Date() : null;
  }

  if (Object.keys(patch).length === 0) return fetchTaskById(db, userId, id);

  const [task] = await db
    .update(tasks)
    .set(patch)
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
    .returning();

  return task;
};
