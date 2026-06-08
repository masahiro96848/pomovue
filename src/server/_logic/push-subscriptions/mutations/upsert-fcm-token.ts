import { fcmTokens } from "@external/db/drizzle";

import { AppError } from "../../../lib/errors";

import type { FcmToken } from "@external/db/drizzle";
import type { Db } from "@server/types";
import type { UpsertFcmTokenInput } from "../types";

// (userId, token) が一意。既存なら userAgent を更新、無ければ作成して返す。
export const upsertFcmToken = async (
  db: Db,
  userId: string,
  input: UpsertFcmTokenInput,
): Promise<FcmToken> => {
  const userAgent = input.userAgent ?? "";

  const [row] = await db
    .insert(fcmTokens)
    .values({ userId, token: input.token, userAgent })
    .onConflictDoUpdate({
      target: [fcmTokens.userId, fcmTokens.token],
      set: { userAgent, updatedAt: new Date() },
    })
    .returning();

  if (!row) throw new AppError("internal_error", "FCM トークンの登録に失敗しました");
  return row;
};
