import { eq } from "drizzle-orm";

import { user } from "@external/auth/schema";

import { fetchProfile } from "../queries/fetch-profile";

import type { Db } from "@server/types";
import type { SettingsProfile, UpdateProfileInput } from "../types";

// 名前を更新して最新のプロフィールを返す。対象ユーザーが無ければ undefined。
export const updateProfile = async (
  db: Db,
  userId: string,
  input: UpdateProfileInput,
): Promise<SettingsProfile | undefined> => {
  await db.update(user).set({ name: input.name, updatedAt: new Date() }).where(eq(user.id, userId));

  return fetchProfile(db, userId);
};
