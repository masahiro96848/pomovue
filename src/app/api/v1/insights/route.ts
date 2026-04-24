import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { prisma } from "@lib/prisma";
import { createClient } from "@lib/supabase/server";

const DAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"];

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getPeriodStart(period: string): Date | null {
  const now = new Date();
  if (period === "1m") {
    now.setMonth(now.getMonth() - 1);
    return now;
  }
  if (period === "3m") {
    now.setMonth(now.getMonth() - 3);
    return now;
  }
  return null; // "all"
}

function formatWeekLabel(monday: Date): string {
  return `${monday.getMonth() + 1}/${monday.getDate()}`;
}

export async function GET(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

    const { searchParams } = new URL(req.url);
    const period = searchParams.get("period") ?? "1m";
    const periodStart = getPeriodStart(period);

    const timeEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: true,
        ...(periodStart ? { startedAt: { gte: periodStart } } : {}),
      },
      include: { goal: { select: { name: true, color: true } } },
      orderBy: { startedAt: "asc" },
    });

    const totalPomodoros = timeEntries.length;
    const totalMinutes = timeEntries.reduce((sum, e) => sum + e.durationMinutes, 0);

    // --- Trends (週次推移) ---
    const weekMap = new Map<
      string,
      {
        weekLabel: string;
        pomodoroCount: number;
        totalMinutes: number;
        highCount: number;
        totalCount: number;
      }
    >();
    for (const entry of timeEntries) {
      const monday = getMonday(new Date(entry.startedAt));
      const key = monday.toISOString();
      const existing = weekMap.get(key);
      if (existing) {
        existing.pomodoroCount += 1;
        existing.totalMinutes += entry.durationMinutes;
        existing.highCount += entry.focusLevel === "high" ? 1 : 0;
        existing.totalCount += 1;
      } else {
        weekMap.set(key, {
          weekLabel: formatWeekLabel(monday),
          pomodoroCount: 1,
          totalMinutes: entry.durationMinutes,
          highCount: entry.focusLevel === "high" ? 1 : 0,
          totalCount: 1,
        });
      }
    }
    const trends = Array.from(weekMap.values()).map((w) => ({
      weekLabel: w.weekLabel,
      pomodoroCount: w.pomodoroCount,
      totalMinutes: w.totalMinutes,
      highFocusRate: w.totalCount > 0 ? Math.round((w.highCount / w.totalCount) * 100) : 0,
    }));

    // --- Energy Map (曜日 × 時間帯) ---
    const energyMap: { day: number; hour: number; count: number }[] = [];
    const energyCellMap = new Map<string, number>();
    for (const entry of timeEntries) {
      const d = new Date(entry.startedAt);
      const day = d.getDay();
      const hour = d.getHours();
      const key = `${day}-${hour}`;
      energyCellMap.set(key, (energyCellMap.get(key) ?? 0) + 1);
    }
    for (const [key, count] of energyCellMap) {
      const parts = key.split("-").map(Number);
      energyMap.push({ day: parts[0] ?? 0, hour: parts[1] ?? 0, count });
    }

    // --- Goal Distribution ---
    const goalMap = new Map<
      string,
      { goalName: string; goalColor: string | null; pomodoroCount: number; totalMinutes: number }
    >();
    for (const entry of timeEntries) {
      const goalName = entry.goal?.name ?? "未分類";
      const goalColor = entry.goal?.color ?? null;
      const existing = goalMap.get(goalName);
      if (existing) {
        existing.pomodoroCount += 1;
        existing.totalMinutes += entry.durationMinutes;
      } else {
        goalMap.set(goalName, {
          goalName,
          goalColor,
          pomodoroCount: 1,
          totalMinutes: entry.durationMinutes,
        });
      }
    }
    const goalDistribution = Array.from(goalMap.values())
      .sort((a, b) => b.pomodoroCount - a.pomodoroCount)
      .map((g) => ({
        ...g,
        percentage: totalPomodoros > 0 ? Math.round((g.pomodoroCount / totalPomodoros) * 100) : 0,
      }));

    // --- Focus Analysis ---
    // By hour
    const hourMap = new Map<number, { high: number; total: number }>();
    for (const entry of timeEntries) {
      const hour = new Date(entry.startedAt).getHours();
      const existing = hourMap.get(hour) ?? { high: 0, total: 0 };
      existing.high += entry.focusLevel === "high" ? 1 : 0;
      existing.total += 1;
      hourMap.set(hour, existing);
    }
    const byHour = Array.from(hourMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([hour, { high, total }]) => ({
        hour,
        highRate: total > 0 ? Math.round((high / total) * 100) : 0,
        count: total,
      }));

    // By day of week
    const dayMap = new Map<number, { high: number; total: number }>();
    for (const entry of timeEntries) {
      const day = new Date(entry.startedAt).getDay();
      const existing = dayMap.get(day) ?? { high: 0, total: 0 };
      existing.high += entry.focusLevel === "high" ? 1 : 0;
      existing.total += 1;
      dayMap.set(day, existing);
    }
    const dayOrder = [1, 2, 3, 4, 5, 6, 0];
    const byDayOfWeek: DayFocusItem[] = dayOrder
      .filter((d) => dayMap.has(d))
      .map((d) => {
        const { high, total } = dayMap.get(d)!;
        return {
          day: DAY_LABELS[d] ?? "",
          highRate: total > 0 ? Math.round((high / total) * 100) : 0,
          count: total,
        };
      });

    // --- Insight Cards ---
    const cards = generateInsightCards(timeEntries, trends, byDayOfWeek, byHour);

    return successResponse({
      trends,
      goalDistribution,
      energyMap,
      focusAnalysis: { byHour, byDayOfWeek },
      cards,
      totalPomodoros,
      totalMinutes,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

type TimeEntryWithGoal = {
  startedAt: Date;
  durationMinutes: number;
  focusLevel: string;
  goal: { name: string; color: string | null } | null;
};

type DayFocusItem = { day: string; highRate: number; count: number };
type HourFocusItem = { hour: number; highRate: number; count: number };
type TrendItem = {
  weekLabel: string;
  pomodoroCount: number;
  totalMinutes: number;
  highFocusRate: number;
};

function generateInsightCards(
  entries: TimeEntryWithGoal[],
  trends: TrendItem[],
  byDayOfWeek: DayFocusItem[],
  byHour: HourFocusItem[],
) {
  const cards: { type: string; message: string; detail: string | null }[] = [];

  if (entries.length < 5) return cards;

  // Golden time
  const bestHour = byHour.filter((h) => h.count >= 3).sort((a, b) => b.highRate - a.highRate)[0];
  const bestDay = byDayOfWeek
    .filter((d) => d.count >= 3)
    .sort((a, b) => b.highRate - a.highRate)[0];
  if (bestHour && bestDay) {
    cards.push({
      type: "golden_time",
      message: `${bestDay.day}曜日 ${bestHour.hour}:00 台が最も高集中です`,
      detail: `高集中率: ${bestDay.day}曜 ${bestDay.highRate}%、${bestHour.hour}時台 ${bestHour.highRate}%`,
    });
  }

  // Growth
  if (trends.length >= 2) {
    const recent = trends[trends.length - 1]!;
    const prev = trends[trends.length - 2]!;
    const diff = recent.pomodoroCount - prev.pomodoroCount;
    if (diff > 0) {
      cards.push({
        type: "growth",
        message: `先週より ${diff} ポモドーロ増えています`,
        detail: `${prev.weekLabel}週: ${prev.pomodoroCount}回 → ${recent.weekLabel}週: ${recent.pomodoroCount}回`,
      });
    } else if (diff < 0) {
      cards.push({
        type: "growth",
        message: `先週より ${Math.abs(diff)} ポモドーロ減っています`,
        detail: `${prev.weekLabel}週: ${prev.pomodoroCount}回 → ${recent.weekLabel}週: ${recent.pomodoroCount}回`,
      });
    }
  }

  // Weak day
  const weakDay = byDayOfWeek.filter((d) => d.count >= 2).sort((a, b) => a.count - b.count)[0];
  const strongDay = byDayOfWeek.filter((d) => d.count >= 2).sort((a, b) => b.count - a.count)[0];
  if (weakDay && strongDay && weakDay.day !== strongDay.day) {
    cards.push({
      type: "weak_day",
      message: `${weakDay.day}曜日のポモドーロ数が他の曜日より少ないです`,
      detail: `${weakDay.day}曜: ${weakDay.count}回、${strongDay.day}曜: ${strongDay.count}回`,
    });
  }

  // Focus pattern
  const lowFocusHour = byHour
    .filter((h) => h.count >= 3)
    .sort((a, b) => a.highRate - b.highRate)[0];
  if (lowFocusHour && bestHour && lowFocusHour.hour !== bestHour.hour) {
    cards.push({
      type: "focus_pattern",
      message: `${lowFocusHour.hour}時台は集中度が低い傾向にあります`,
      detail: `高集中率: ${lowFocusHour.highRate}%（${bestHour.hour}時台は ${bestHour.highRate}%）`,
    });
  }

  return cards;
}
