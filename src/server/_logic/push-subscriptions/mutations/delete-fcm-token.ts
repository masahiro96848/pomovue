import { and, eq } from "drizzle-orm";

import { fcmTokens } from "@external/db/drizzle";

import type { Db } from "@server/types";
import type { DeleteFcmTokenInput } from "../types";

// 本人の指定トークンを削除する。冪等（存在しなくてもエラーにしない）。
export const deleteFcmToken = async (
  db: Db,
  userId: string,
  input: DeleteFcmTokenInput,
): Promise<void> => {
  await db
    .delete(fcmTokens)
    .where(and(eq(fcmTokens.userId, userId), eq(fcmTokens.token, input.token)));
};
