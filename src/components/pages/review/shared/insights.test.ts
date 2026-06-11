import { describe, expect, it } from "vitest";

import { generateAxisInsights, generateHeadline } from "./insights";

import type { HeadlineSegment } from "./insights";

import type { components } from "@external/api-client/generated/types";

type WeekSummary = components["schemas"]["WeekSummary"];
type WeekStats = components["schemas"]["WeekStats"];

const makeSummary = (overrides: Partial<WeekSummary> = {}): WeekSummary => ({
  pomodoroCount: 11,
  totalMinutes: 275,
  activeDays: 6,
  avgPomodorosPerDay: 1.8,
  avgMinutesPerDay: 46,
  ...overrides,
});

const makeStats = (overrides: Partial<WeekStats> = {}): WeekStats => ({
  byDayOfWeek: [
    { day: "日", count: 0 },
    { day: "月", count: 2 },
    { day: "火", count: 2 },
    { day: "水", count: 3 },
    { day: "木", count: 1 },
    { day: "金", count: 2 },
    { day: "土", count: 1 },
  ],
  byGoal: [
    { goalName: "英語学習", goalColor: "#f97316", pomodoroCount: 10, totalMinutes: 250 },
    { goalName: "未分類", goalColor: null, pomodoroCount: 1, totalMinutes: 25 },
  ],
  byFocusLevel: [
    { level: "high", count: 6, percentage: 55 },
    { level: "medium", count: 4, percentage: 36 },
    { level: "low", count: 1, percentage: 9 },
  ],
  interruptionStats: {
    completedCount: 11,
    interruptedCount: 2,
    interruptionRate: 15,
    byReason: [
      { reason: "meeting", count: 1 },
      { reason: "other", count: 1 },
    ],
  },
  byTimeOfDay: [
    { slot: "morning", count: 3, percentage: 27 },
    { slot: "afternoon", count: 5, percentage: 45 },
    { slot: "evening", count: 3, percentage: 27 },
    { slot: "night", count: 0, percentage: 0 },
  ],
  maxStreak: 6,
  ...overrides,
});

const joinHeadline = (segments: HeadlineSegment[]): string =>
  segments.map((segment) => segment.text).join("");

describe("generateHeadline", () => {
  it("前週差分 + 最多曜日で生成する", () => {
    const prev = makeSummary({ totalMinutes: 175, pomodoroCount: 7 });
    expect(joinHeadline(generateHeadline(makeSummary(), prev, makeStats().byDayOfWeek))).toBe(
      "集中時間は先週より 1h 40m 増えました。水曜日が最も集中できた一週間でした。",
    );
  });

  it("前週データなしは初週メッセージ", () => {
    expect(joinHeadline(generateHeadline(makeSummary(), null, makeStats().byDayOfWeek))).toBe(
      "合計 4h 35m 集中した一週間でした。最初の記録、おつかれさまでした。",
    );
  });

  it("記録ゼロの週は再スタートを促す", () => {
    const summary = makeSummary({ pomodoroCount: 0, totalMinutes: 0 });
    expect(
      joinHeadline(generateHeadline(summary, makeSummary(), makeStats().byDayOfWeek)),
    ).toContain("記録がありませんでした");
  });
});

describe("generateAxisInsights", () => {
  it("5 軸すべての読み解きを生成する", () => {
    const prev = makeSummary({ pomodoroCount: 7 });
    const insights = generateAxisInsights(makeSummary(), makeStats(), 10, prev);

    expect(insights.focusVolume).toBe("完了 11 ポモで週間目標（10）を達成。先週より +4");
    expect(insights.consistency).toBe("6/7 日稼働。空白は日曜");
    expect(insights.focusQuality).toBe("high が 55%。ゴールデンタイムは昼");
    expect(insights.stability).toBe("中断は 2 件（会議 1・その他 1）");
    expect(insights.goalAlignment).toBe("11 ポモ中 10 がゴール紐付き（未分類 1）");
  });

  it("目標未達は残り数を示す", () => {
    const summary = makeSummary({ pomodoroCount: 6 });
    const insights = generateAxisInsights(summary, makeStats(), 10, null);
    expect(insights.focusVolume).toBe("完了 6 ポモ。週間目標（10）まで残り 4");
  });

  it("7日稼働・中断ゼロは称賛する", () => {
    const summary = makeSummary({ activeDays: 7 });
    const stats = makeStats({
      interruptionStats: {
        completedCount: 11,
        interruptedCount: 0,
        interruptionRate: 0,
        byReason: [],
      },
    });
    const insights = generateAxisInsights(summary, stats, null, null);
    expect(insights.consistency).toBe("7/7 日稼働。休まず継続できた一週間");
    expect(insights.stability).toBe("中断ゼロでやり切った");
  });

  it("記録ゼロの週はゼロ向けの文言を返す", () => {
    const summary = makeSummary({ pomodoroCount: 0, activeDays: 0 });
    const stats = makeStats({
      byGoal: [],
      byFocusLevel: [
        { level: "high", count: 0, percentage: 0 },
        { level: "medium", count: 0, percentage: 0 },
        { level: "low", count: 0, percentage: 0 },
      ],
      interruptionStats: {
        completedCount: 0,
        interruptedCount: 0,
        interruptionRate: 0,
        byReason: [],
      },
    });
    const insights = generateAxisInsights(summary, stats, null, null);
    expect(insights.focusQuality).toBe("集中の記録がない週");
    expect(insights.stability).toBe("セッションの記録がない週");
    expect(insights.goalAlignment).toBe("ポモの記録がない週");
  });
});
