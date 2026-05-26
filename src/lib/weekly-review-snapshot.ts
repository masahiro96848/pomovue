import { prisma } from "@external/client/db/prisma";
import { getSundayUTC } from "@shared/lib/date";

/**
 * 週の最初のポモドーロ完了時に WeeklyReview.goalSnapshot を確定する。
 *
 * 冪等性:
 * - 既に goalSnapshot がセットされていれば何もしない
 * - WeeklyReview が無ければ upsert で create
 * - User.weeklyPomodoroGoal が null なら何もしない（記録すべき値がない）
 */
export const ensureWeeklyReviewSnapshot = async (
  userId: string,
  pomodoroStartedAt: Date,
): Promise<void> => {
  const weekStart = getSundayUTC(pomodoroStartedAt);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { weeklyPomodoroGoal: true },
  });
  if (!user || user.weeklyPomodoroGoal == null) return;

  const existing = await prisma.weeklyReview.findUnique({
    where: { userId_weekStartDate: { userId, weekStartDate: weekStart } },
    select: { goalSnapshot: true },
  });
  if (existing && existing.goalSnapshot != null) return;

  await prisma.weeklyReview.upsert({
    where: { userId_weekStartDate: { userId, weekStartDate: weekStart } },
    create: {
      userId,
      weekStartDate: weekStart,
      goalSnapshot: user.weeklyPomodoroGoal,
    },
    update: { goalSnapshot: user.weeklyPomodoroGoal },
  });
};
