import { createTimeEntry } from "./create-time-entry";

import type { Db } from "@server/types";

export type EnsurePomodoroTimeEntryInput = {
  taskId: string;
  sessionStart: Date;
  notifyAt: Date;
};

// Cron（バックグラウンド完了）からポモドーロの TimeEntry を冪等に記録する。
// タブを開いたままのクライアント自動記録と (userId, taskId, startedAt) で衝突するため、
// createTimeEntry の onConflictDoNothing により二重記録されない。
// 記録した（または既存の）entry の id を返し、Push payload に載せて画面遷移に使う。
export const ensurePomodoroTimeEntry = async (
  db: Db,
  userId: string,
  input: EnsurePomodoroTimeEntryInput,
): Promise<string> => {
  const durationMinutes = Math.round(
    (input.notifyAt.getTime() - input.sessionStart.getTime()) / 60000,
  );

  const { entry } = await createTimeEntry(db, userId, {
    taskId: input.taskId,
    startedAt: input.sessionStart.toISOString(),
    endedAt: input.notifyAt.toISOString(),
    durationMinutes,
    focusLevel: null,
    sessionType: "pomodoro",
    completed: true,
  });

  return entry.id;
};
