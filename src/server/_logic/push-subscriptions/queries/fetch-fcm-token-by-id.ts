import { and, eq } from "drizzle-orm";

import { fcmTokens } from "@external/db/drizzle";

import type { Db } from "@server/types";

export type FcmTokenRow = { id: string; token: string };

// 指定 ID の FCM トークンを本人スコープで1件取得する（Cron の開始デバイス送信用）。
// 見つからなければ undefined（削除済み等）。
export const fetchFcmTokenById = async (
  db: Db,
  userId: string,
  id: string,
): Promise<FcmTokenRow | undefined> => {
  const [row] = await db
    .select({ id: fcmTokens.id, token: fcmTokens.token })
    .from(fcmTokens)
    .where(and(eq(fcmTokens.userId, userId), eq(fcmTokens.id, id)))
    .limit(1);
  return row;
};
