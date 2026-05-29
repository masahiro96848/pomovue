import type { PrismaClient } from "@/generated/prisma/client";

/**
 * 直近 N 日の活動日（重複なし）を JST 基準で取得する。
 *
 * ストリーク計算には「実施日のリスト」だけが必要なので、SELECT DISTINCT で
 * 重複を DB 側で潰し、LIMIT で件数を抑える。全期間の TimeEntry を JS 側に
 * 展開する必要がなくなる。
 *
 * 戻り値は "YYYY-MM-DD" 形式の文字列配列（降順）。
 *
 * @param prisma - PrismaClient（引数で受け取ることで Hono 移行や差し替えに対応）
 * @param userId - 対象ユーザー ID（UUID）
 * @param limit - 取得する最大日数
 */
export const fetchActiveDays = async (
  prisma: PrismaClient,
  userId: string,
  limit: number,
): Promise<string[]> => {
  const rows = await prisma.$queryRaw<{ day: string }[]>`
    SELECT DISTINCT TO_CHAR(DATE("started_at" AT TIME ZONE 'Asia/Tokyo'), 'YYYY-MM-DD') AS day
    FROM "time_entries"
    WHERE "user_id" = ${userId}::uuid
      AND "session_type"::text = 'pomodoro'
      AND "completed" = true
    ORDER BY day DESC
    LIMIT ${limit}
  `;
  return rows.map((r) => r.day);
};
