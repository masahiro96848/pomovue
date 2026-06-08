import { and, eq } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import type { TimeEntry } from "@external/db/drizzle";
import type { Db } from "@server/types";
import type { UpdateTimeEntryInput } from "../types";

// タイムエントリ更新（集中度のみ）。本人のものでなければ undefined。
export const updateTimeEntry = async (
  db: Db,
  userId: string,
  id: string,
  input: UpdateTimeEntryInput,
): Promise<TimeEntry | undefined> => {
  const [entry] = await db
    .update(timeEntries)
    .set({ focusLevel: input.focusLevel })
    .where(and(eq(timeEntries.id, id), eq(timeEntries.userId, userId)))
    .returning();

  return entry;
};
