import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";

import { errorResponse, handleApiError, successResponse } from "@lib/api-response";

/** 今週の月曜日（月曜始まり）を取得 */
function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getWeekEnd(monday: Date): Date {
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  return sunday;
}

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

    // 今週分のレビューがなければ自動生成
    const monday = getMonday(new Date());
    const existing = await prisma.weeklyReview.findFirst({
      where: { userId: user.id, weekStartDate: monday },
    });

    if (!existing) {
      const sunday = getWeekEnd(monday);

      const completedTaskCount = await prisma.task.count({
        where: {
          userId: user.id,
          completedAt: { gte: monday, lte: sunday },
        },
      });

      await prisma.weeklyReview.create({
        data: {
          userId: user.id,
          weekStartDate: monday,
          completedTaskCount,
        },
      });
    }

    // 全レビュー取得
    const reviews = await prisma.weeklyReview.findMany({
      where: { userId: user.id },
      orderBy: { weekStartDate: "desc" },
    });

    // 各週の TimeEntry からポモドーロ統計を集計
    const allTimeEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: true,
      },
      select: { startedAt: true, durationMinutes: true },
      orderBy: { startedAt: "asc" },
    });

    // 週ごとに集計用マップを構築
    const weekStatsMap = new Map<string, { pomodoroCount: number; totalMinutes: number }>();
    for (const entry of allTimeEntries) {
      const entryMonday = getMonday(new Date(entry.startedAt));
      const key = entryMonday.toISOString();
      const stats = weekStatsMap.get(key) ?? { pomodoroCount: 0, totalMinutes: 0 };
      stats.pomodoroCount += 1;
      stats.totalMinutes += entry.durationMinutes;
      weekStatsMap.set(key, stats);
    }

    const result = reviews.map((review, index) => {
      const weekEnd = getWeekEnd(new Date(review.weekStartDate));
      const key = new Date(review.weekStartDate).toISOString();
      const stats = weekStatsMap.get(key) ?? { pomodoroCount: 0, totalMinutes: 0 };

      const prevReview = reviews[index + 1];
      const prevKey = prevReview ? new Date(prevReview.weekStartDate).toISOString() : null;
      const prevStats = prevKey
        ? (weekStatsMap.get(prevKey) ?? { pomodoroCount: 0, totalMinutes: 0 })
        : { pomodoroCount: 0, totalMinutes: 0 };

      return {
        id: review.id,
        weekStartDate: review.weekStartDate,
        weekEndDate: weekEnd.toISOString(),
        pomodoroCount: stats.pomodoroCount,
        totalMinutes: stats.totalMinutes,
        prevPomodoroCount: prevStats.pomodoroCount,
        prevTotalMinutes: prevStats.totalMinutes,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt,
      };
    });

    return successResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}
