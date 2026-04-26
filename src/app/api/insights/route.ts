import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";

import { errorResponse, handleApiError, successResponse } from "@lib/api-response";

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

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
      const dateStr = toDateStr(new Date(entry.startedAt));
      dayCountMap.set(dateStr, (dayCountMap.get(dateStr) ?? 0) + 1);
    }

    // ストリーク計算（今日から過去へ遡る）
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let currentStreak = 0;
    const checkDate = new Date(today);
    // 今日にデータがなければ昨日から開始
    if (!dayCountMap.has(toDateStr(checkDate))) {
      checkDate.setDate(checkDate.getDate() - 1);
    }
    while (dayCountMap.has(toDateStr(checkDate))) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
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
    const thisMonday = getMonday(today);
    let thisWeek = 0;
    for (const [dateStr, count] of dayCountMap) {
      const d = new Date(dateStr);
      if (d >= thisMonday && d <= today) thisWeek += count;
    }

    // 今月
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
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
    calendarStart.setMonth(calendarStart.getMonth() - 6);
    calendarStart.setDate(1);
    const calendar: { date: string; count: number }[] = [];
    for (let d = new Date(calendarStart); d <= today; d.setDate(d.getDate() + 1)) {
      const dateStr = toDateStr(d);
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
