import { and, eq } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import { AppError } from "../../../lib/errors";

import { assertTaskOwned } from "./assert-task-owned";

import type { TimeEntry } from "@external/db/drizzle";
import type { Db } from "@server/types";
import type { CreateTimeEntryInput } from "../types";

// タイムエントリ作成。(userId, taskId, startedAt) が一意。
// 同一キーが既存なら冪等に既存を返す（created: false）。新規なら created: true。
export const createTimeEntry = async (
  db: Db,
  userId: string,
  input: CreateTimeEntryInput,
): Promise<{ entry: TimeEntry; created: boolean }> => {
  await assertTaskOwned(db, userId, input.taskId);

  const startedAt = new Date(input.startedAt);

  const [inserted] = await db
    .insert(timeEntries)
    .values({
      userId,
      taskId: input.taskId,
      startedAt,
      endedAt: new Date(input.endedAt),
      durationMinutes: input.durationMinutes,
      focusLevel: input.focusLevel,
      sessionType: input.sessionType,
      completed: input.completed,
      interruptionReason: input.interruptionReason,
    })
    .onConflictDoNothing({
      target: [timeEntries.userId, timeEntries.taskId, timeEntries.startedAt],
    })
    .returning();

  if (inserted) return { entry: inserted, created: true };

  const [existing] = await db
    .select()
    .from(timeEntries)
    .where(
      and(
        eq(timeEntries.userId, userId),
        eq(timeEntries.taskId, input.taskId),
        eq(timeEntries.startedAt, startedAt),
      ),
    )
    .limit(1);

  if (!existing) throw new AppError("internal_error", "タイムエントリの作成に失敗しました");
  return { entry: existing, created: false };
};
