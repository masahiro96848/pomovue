import { describe, expect, it } from "vitest";

import {
  FALLBACK_WEEKLY_GOAL,
  computeConsistency,
  computeFocusQuality,
  computeFocusVolume,
  computeGoalAlignment,
  computeGrowthRadar,
  computeStability,
} from "./radar";

import type { components } from "@external/api-client/generated/types";

type WeekSummary = components["schemas"]["WeekSummary"];
type WeekStats = components["schemas"]["WeekStats"];

const makeSummary = (overrides: Partial<WeekSummary> = {}): WeekSummary => ({
  pomodoroCount: 20,
  totalMinutes: 500,
  activeDays: 5,
  avgPomodorosPerDay: 4,
  avgMinutesPerDay: 100,
  ...overrides,
});

const makeStats = (overrides: Partial<WeekStats> = {}): WeekStats => ({
  byDayOfWeek: [],
  byGoal: [
    { goalName: "英語学習", goalColor: "#f97316", pomodoroCount: 12, totalMinutes: 300 },
    { goalName: "未分類", goalColor: null, pomodoroCount: 8, totalMinutes: 200 },
  ],
  byFocusLevel: [
    { level: "high", count: 10, percentage: 50 },
    { level: "medium", count: 6, percentage: 30 },
    { level: "low", count: 4, percentage: 20 },
  ],
  interruptionStats: {
    completedCount: 18,
    interruptedCount: 2,
    interruptionRate: 10,
    byReason: [],
  },
  byTimeOfDay: [],
  maxStreak: 4,
  ...overrides,
});

describe("computeFocusVolume", () => {
  it("完了ポモ ÷ 目標 を 0-100 に正規化する", () => {
    expect(computeFocusVolume(20, 25)).toBe(80);
  });

  it("目標超過は 100 にクランプする", () => {
    expect(computeFocusVolume(30, 25)).toBe(100);
  });

  it("目標未設定は FALLBACK_WEEKLY_GOAL を分母にする", () => {
    expect(computeFocusVolume(FALLBACK_WEEKLY_GOAL, null)).toBe(100);
    expect(computeFocusVolume(5, null)).toBe(20);
  });
});

describe("computeConsistency", () => {
  it("稼働日数 ÷ 7 を正規化する（四捨五入）", () => {
    expect(computeConsistency(7)).toBe(100);
    expect(computeConsistency(5)).toBe(71);
    expect(computeConsistency(0)).toBe(0);
  });
});

describe("computeFocusQuality", () => {
  it("high=100 / medium=60 / low=30 の加重平均を返す", () => {
    // (10*100 + 6*60 + 4*30) / 20 = 1480 / 20 = 74
    expect(computeFocusQuality(makeStats().byFocusLevel)).toBe(74);
  });

  it("全件 high なら 100", () => {
    expect(
      computeFocusQuality([
        { level: "high", count: 5, percentage: 100 },
        { level: "medium", count: 0, percentage: 0 },
        { level: "low", count: 0, percentage: 0 },
      ]),
    ).toBe(100);
  });

  it("データなしは 0", () => {
    expect(
      computeFocusQuality([
        { level: "high", count: 0, percentage: 0 },
        { level: "medium", count: 0, percentage: 0 },
        { level: "low", count: 0, percentage: 0 },
      ]),
    ).toBe(0);
  });
});

describe("computeStability", () => {
  it("100 − 中断率を返す", () => {
    expect(computeStability(makeStats().interruptionStats)).toBe(90);
  });

  it("セッションが 1 件もない週は 0（無データを満点にしない）", () => {
    expect(
      computeStability({
        completedCount: 0,
        interruptedCount: 0,
        interruptionRate: 0,
        byReason: [],
      }),
    ).toBe(0);
  });
});

describe("computeGoalAlignment", () => {
  it("ゴール紐付きポモ ÷ 全ポモを返す（未分類を除外）", () => {
    // 12 / (12 + 8) = 60%
    expect(computeGoalAlignment(makeStats().byGoal)).toBe(60);
  });

  it("全ポモがゴール紐付きなら 100", () => {
    expect(
      computeGoalAlignment([
        { goalName: "英語学習", goalColor: "#f97316", pomodoroCount: 10, totalMinutes: 250 },
      ]),
    ).toBe(100);
  });

  it("ユーザーが「未分類」という名前のゴールを持つ場合は goalColor で区別する", () => {
    expect(
      computeGoalAlignment([
        { goalName: "未分類", goalColor: "#0ea5e9", pomodoroCount: 10, totalMinutes: 250 },
      ]),
    ).toBe(100);
  });

  it("データなしは 0", () => {
    expect(computeGoalAlignment([])).toBe(0);
  });
});

describe("computeGrowthRadar", () => {
  it("5 軸を固定順で返し、各スコアが 0-100 に収まる", () => {
    const axes = computeGrowthRadar(makeSummary(), makeStats(), 25);

    expect(axes.map((axis) => axis.key)).toEqual([
      "focusVolume",
      "consistency",
      "focusQuality",
      "stability",
      "goalAlignment",
    ]);
    expect(axes.map((axis) => axis.score)).toEqual([80, 71, 74, 90, 60]);
    for (const axis of axes) {
      expect(axis.score).toBeGreaterThanOrEqual(0);
      expect(axis.score).toBeLessThanOrEqual(100);
    }
  });

  it("空データの週は全軸 0", () => {
    const axes = computeGrowthRadar(
      makeSummary({ pomodoroCount: 0, activeDays: 0 }),
      makeStats({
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
      }),
      null,
    );

    expect(axes.every((axis) => axis.score === 0)).toBe(true);
  });
});
