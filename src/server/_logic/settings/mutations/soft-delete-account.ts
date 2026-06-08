import { eq } from "drizzle-orm";

import { user } from "@external/auth/schema";

import type { Db } from "@server/types";
import type { AccountDeletion } from "../types";

// ユーザーを論理削除（deletedAt をセット）する。以降のリクエストは auth middleware で弾かれる。
export const softDeleteAccount = async (db: Db, userId: string): Promise<AccountDeletion> => {
  const deletedAt = new Date();
  await db.update(user).set({ deletedAt, updatedAt: deletedAt }).where(eq(user.id, userId));

  return { deletedAt: deletedAt.toISOString() };
};
