import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";

import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { getMondayUTC, toDateStringUTC } from "@shared/lib/date";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

    // 全ポモドーロ取得
    const timeEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: true,
      },
      select: { startedAt: true, durationMinutes: true },
      orderBy: { startedAt: "asc" },
    });

    const totalPomodoros = timeEntries.length;
    const totalMinutes = timeEntries.reduce((sum, e) => sum + e.durationMinutes, 0);

    // 日別カウント
    const dayCountMap = new Map<string, number>();
    for (const entry of timeEntries) {
      const dateStr = toDateStringUTC(new Date(entry.startedAt));
      dayCountMap.set(dateStr, (dayCountMap.get(dateStr) ?? 0) + 1);
    }

    // ストリーク計算（今日から過去へ遡る・UTC ベース）
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    let currentStreak = 0;
    const checkDate = new Date(today);
    // 今日にデータがなければ昨日から開始
    if (!dayCountMap.has(toDateStringUTC(checkDate))) {
      checkDate.setUTCDate(checkDate.getUTCDate() - 1);
    }
    while (dayCountMap.has(toDateStringUTC(checkDate))) {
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

    // 今週（月曜始まり）
    const thisMonday = getMondayUTC(today);
    let thisWeek = 0;
    for (const [dateStr, count] of dayCountMap) {
      const d = new Date(dateStr);
      if (d >= thisMonday && d <= today) thisWeek += count;
    }

    // 今月
    const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
    let thisMonth = 0;
    for (const [dateStr, count] of dayCountMap) {
      const d = new Date(dateStr);
      if (d >= monthStart && d <= today) thisMonth += count;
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

    // カレンダーデータ（過去6ヶ月分）
    const calendarStart = new Date(today);
    calendarStart.setUTCMonth(calendarStart.getUTCMonth() - 6);
    calendarStart.setUTCDate(1);
    const calendar: { date: string; count: number }[] = [];
    for (let d = new Date(calendarStart); d <= today; d.setUTCDate(d.getUTCDate() + 1)) {
      const dateStr = toDateStringUTC(d);
      calendar.push({ date: dateStr, count: dayCountMap.get(dateStr) ?? 0 });
    }

    return successResponse({
      totalPomodoros,
      totalMinutes,
      currentStreak,
      longestStreak,
      thisWeek,
      thisMonth,
      bestDay,
      avgPerDay,
      calendar,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
