import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { handleApiError, successResponse } from "@lib/api-response";
import { getMondayJST, getTodayJST, toDateStringJST } from "@shared/lib/date";

export async function GET() {
  try {
    const { user } = await requireAuth();

    // 完了ポモドーロ取得
    const timeEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: true,
      },
      select: { startedAt: true, durationMinutes: true },
      orderBy: { startedAt: "asc" },
    });

    // 中断ポモドーロ取得（作業時間の集計用）
    const interruptedEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: false,
      },
      select: { startedAt: true, durationMinutes: true },
    });

    const totalPomodoros = timeEntries.length;
    const totalMinutes = timeEntries.reduce((sum, e) => sum + e.durationMinutes, 0);

    // 日別カウント
    const dayCountMap = new Map<string, number>();
    for (const entry of timeEntries) {
      const dateStr = toDateStringJST(new Date(entry.startedAt));
      dayCountMap.set(dateStr, (dayCountMap.get(dateStr) ?? 0) + 1);
    }

    // ストリーク計算（今日から過去へ遡る・JST ベース）
    const todayJST = getTodayJST();
    const todayStr = toDateStringJST(todayJST);

    let currentStreak = 0;
    const checkDate = new Date(todayStr);
    // 今日にデータがなければ昨日から開始
    if (!dayCountMap.has(toDateStringJST(checkDate))) {
      checkDate.setUTCDate(checkDate.getUTCDate() - 1);
    }
    while (dayCountMap.has(toDateStringJST(checkDate))) {
      currentStreak++;
      checkDate.setUTCDate(checkDate.getUTCDate() - 1);
    }

    // 最長ストリーク
    let longestStreak = 0;
    if (timeEntries.length > 0) {
      const sortedDates = Array.from(dayCountMap.keys()).sort();
      let streak = 1;
      for (let i = 1; i < sortedDates.length; i++) {
        const prev = new Date(sortedDates[i - 1]!);
        const curr = new Date(sortedDates[i]!);
        const diffMs = curr.getTime() - prev.getTime();
        if (diffMs === 86400000) {
          streak++;
        } else {
          longestStreak = Math.max(longestStreak, streak);
          streak = 1;
        }
      }
      longestStreak = Math.max(longestStreak, streak);
    }

    // 今週（月曜始まり・JST）
    const thisMonday = getMondayJST(todayJST);
    const thisMondayStr = toDateStringJST(thisMonday);
    let thisWeek = 0;
    for (const [dateStr, count] of dayCountMap) {
      if (dateStr >= thisMondayStr && dateStr <= todayStr) thisWeek += count;
    }

    // 今週の作業時間（完了 + 中断の durationMinutes を合算）
    const allEntries = [...timeEntries, ...interruptedEntries];
    let thisWeekMinutes = 0;
    const thisWeekDaySet = new Set<string>();
    for (const entry of allEntries) {
      const dateStr = toDateStringJST(new Date(entry.startedAt));
      if (dateStr >= thisMondayStr && dateStr <= todayStr) {
        thisWeekMinutes += entry.durationMinutes;
        thisWeekDaySet.add(dateStr);
      }
    }
    const thisWeekActiveDays = thisWeekDaySet.size;

    // 今月（JST）
    const monthStartStr = todayStr.slice(0, 7) + "-01";
    let thisMonth = 0;
    for (const [dateStr, count] of dayCountMap) {
      if (dateStr >= monthStartStr && dateStr <= todayStr) thisMonth += count;
    }

    // ベストデー
    let bestDay: { date: string; count: number } | null = null;
    for (const [date, count] of dayCountMap) {
      if (!bestDay || count > bestDay.count) {
        bestDay = { date, count };
      }
    }

    // 平均（アクティブ日数ベース）
    const activeDays = dayCountMap.size;
    const avgPerDay = activeDays > 0 ? Math.round((totalPomodoros / activeDays) * 10) / 10 : 0;

    // 月別サマリー（新しい順）
    // 完了タスクを Set 化して includes (O(N)) → has (O(1)) に
    const completedEntrySet = new Set(timeEntries);
    const monthMap = new Map<
      string,
      { pomodoroCount: number; totalMinutes: number; activeDays: Set<string> }
    >();
    for (const entry of allEntries) {
      const dateStr = toDateStringJST(new Date(entry.startedAt));
      const monthKey = dateStr.slice(0, 7); // "2026-05"
      const isCompleted = completedEntrySet.has(entry);
      const existing = monthMap.get(monthKey);
      if (existing) {
        if (isCompleted) existing.pomodoroCount += 1;
        existing.totalMinutes += entry.durationMinutes;
        existing.activeDays.add(dateStr);
      } else {
        monthMap.set(monthKey, {
          pomodoroCount: isCompleted ? 1 : 0,
          totalMinutes: entry.durationMinutes,
          activeDays: new Set([dateStr]),
        });
      }
    }

    const monthlySummary = Array.from(monthMap.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 6)
      .map(([month, data]) => {
        const days = data.activeDays.size;
        return {
          month,
          pomodoroCount: data.pomodoroCount,
          totalMinutes: data.totalMinutes,
          activeDays: days,
          avgPerDay: days > 0 ? Math.round((data.pomodoroCount / days) * 10) / 10 : 0,
        };
      });

    return successResponse({
      totalPomodoros,
      totalMinutes,
      currentStreak,
      longestStreak,
      thisWeek,
      thisWeekMinutes,
      thisWeekActiveDays,
      thisMonth,
      bestDay,
      avgPerDay,
      monthlySummary,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
