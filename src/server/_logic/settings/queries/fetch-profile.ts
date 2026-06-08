import { eq } from "drizzle-orm";

import { user } from "@external/auth/schema";

import type { Db } from "@server/types";
import type { SettingsProfile } from "../types";

// ログインユーザーのプロフィール。存在しなければ undefined。
export const fetchProfile = async (
  db: Db,
  userId: string,
): Promise<SettingsProfile | undefined> => {
  const rows = await db
    .select({
      id: user.id,
      email: user.email,
      name: user.name,
      timezone: user.timezone,
      weeklyPomodoroGoal: user.weeklyPomodoroGoal,
      createdAt: user.createdAt,
    })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  const row = rows[0];
  if (!row) return undefined;

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    timezone: row.timezone,
    weeklyPomodoroGoal: row.weeklyPomodoroGoal,
    createdAt: row.createdAt.toISOString(),
  };
};
