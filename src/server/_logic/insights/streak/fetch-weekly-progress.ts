import type { PrismaClient } from "@/generated/prisma/client";

export type WeeklyProgress = {
  completed: number;
  goal: number;
};

/**
 * 週の完了ポモドーロ数と週間目標を取得して進捗オブジェクトを返す。
 * 週間目標が未設定（null）の場合は null を返す。
 *
 * @param prisma - PrismaClient（引数で受け取ることで Hono 移行や差し替えに対応）
 * @param userId - 対象ユーザー ID（UUID）
 * @param weekStart - 週の開始日時（包含）
 * @param weekEnd - 週の終了日時（排他）
 */
export const fetchWeeklyProgress = async (
  prisma: PrismaClient,
  userId: string,
  weekStart: Date,
  weekEnd: Date,
): Promise<WeeklyProgress | null> => {
  const [user, completed] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { weeklyPomodoroGoal: true },
    }),
    prisma.timeEntry.count({
      where: {
        userId,
        sessionType: "pomodoro",
        completed: true,
        startedAt: { gte: weekStart, lt: weekEnd },
      },
    }),
  ]);

  if (user?.weeklyPomodoroGoal == null) return null;
  return { completed, goal: user.weeklyPomodoroGoal };
};
