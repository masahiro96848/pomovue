/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./aggregate-week-summary");

import { aggregateWeekStats } from "./aggregate-week-stats";
import { aggregateWeekSummary } from "./aggregate-week-summary";

const createMockPrisma = () => ({
  timeEntry: { count: vi.fn(), groupBy: vi.fn() },
  $queryRaw: vi.fn(),
});

const USER_ID = "user-1";
const WEEK_START = new Date("2026-05-17T00:00:00.000Z");
const WEEK_END = new Date("2026-05-23T23:59:59.999Z");

const baseSummary = {
  pomodoroCount: 10,
  totalMinutes: 250,
  activeDays: 4,
  avgPomodorosPerDay: 2.5,
  avgMinutesPerDay: 62,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(aggregateWeekSummary).mockResolvedValue(baseSummary);
});

describe("aggregateWeekStats", () => {
  const setupMocks = (mockPrisma: ReturnType<typeof createMockPrisma>) => {
    // count: 中断ポモドーロ
    mockPrisma.timeEntry.count.mockResolvedValue(2);

    // 7 つの $queryRaw を順番に返す（aggregate-week-summary の queryRaw は mock 済の summary から復元される）
    let queryRawCallIndex = 0;
    const queryResults = [
      // byDay: DOW (0=日, 1=月, ...) と count
      [
        { day: 1, count: BigInt(3) },
        { day: 3, count: BigInt(4) },
      ],
      // byGoal
      [{ goal_name: "英語", goal_color: "#f97316", count: BigInt(7), minutes: BigInt(175) }],
      // byTimeOfDay
      [
        { slot: "morning", count: BigInt(2) },
        { slot: "afternoon", count: BigInt(8) },
      ],
    ];
    mockPrisma.$queryRaw.mockImplementation(() => {
      const result = queryResults[queryRawCallIndex] ?? [];
      queryRawCallIndex += 1;
      return Promise.resolve(result);
    });

    // groupBy: focusLevel, interruptionReason の順に呼ばれる
    let groupByCallIndex = 0;
    const groupByResults: any[][] = [
      // focusLevel
      [
        { focusLevel: "high", _count: { _all: 6 } },
        { focusLevel: "medium", _count: { _all: 4 } },
      ],
      // interruptionReason
      [
        { interruptionReason: "external", _count: { _all: 1 } },
        { interruptionReason: null, _count: { _all: 1 } },
      ],
    ];
    mockPrisma.timeEntry.groupBy.mockImplementation(() => {
      const result = groupByResults[groupByCallIndex] ?? [];
      groupByCallIndex += 1;
      return Promise.resolve(result);
    });
  };

  it("曜日別カウントが日〜土の固定順で返される", async () => {
    const mockPrisma = createMockPrisma();
    setupMocks(mockPrisma);

    const result = await aggregateWeekStats(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result.byDayOfWeek).toHaveLength(7);
    expect(result.byDayOfWeek.map((d) => d.count)).toEqual([0, 3, 0, 4, 0, 0, 0]);
  });

  it("ゴール別の集計が降順（count desc）で返される", async () => {
    const mockPrisma = createMockPrisma();
    setupMocks(mockPrisma);

    const result = await aggregateWeekStats(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result.byGoal).toEqual([
      { goalName: "英語", goalColor: "#f97316", pomodoroCount: 7, totalMinutes: 175 },
    ]);
  });

  it("goal_name が null のとき '未分類' になる", async () => {
    const mockPrisma = createMockPrisma();
    setupMocks(mockPrisma);
    let queryCallIndex = 0;
    mockPrisma.$queryRaw.mockImplementation(() => {
      queryCallIndex += 1;
      if (queryCallIndex === 2) {
        // byGoal の応答
        return Promise.resolve([
          { goal_name: null, goal_color: null, count: BigInt(3), minutes: BigInt(75) },
        ]);
      }
      return Promise.resolve([]);
    });

    const result = await aggregateWeekStats(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result.byGoal[0]!.goalName).toBe("未分類");
  });

  it("集中度が high/medium/low の固定順で percentage 込みで返される", async () => {
    const mockPrisma = createMockPrisma();
    setupMocks(mockPrisma);

    const result = await aggregateWeekStats(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result.byFocusLevel).toEqual([
      { level: "high", count: 6, percentage: 60 },
      { level: "medium", count: 4, percentage: 40 },
      { level: "low", count: 0, percentage: 0 },
    ]);
  });

  it("中断統計が completedCount/interruptedCount/rate/byReason を含む", async () => {
    const mockPrisma = createMockPrisma();
    setupMocks(mockPrisma);

    const result = await aggregateWeekStats(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result.interruptionStats.completedCount).toBe(10); // summary から
    expect(result.interruptionStats.interruptedCount).toBe(2);
    expect(result.interruptionStats.interruptionRate).toBe(17); // 2/12 = 16.67 → 17
    expect(result.interruptionStats.byReason).toEqual([
      { reason: "external", count: 1 },
      { reason: "other", count: 1 },
    ]);
  });

  it("時間帯別が 4 スロット固定順で percentage 込みで返される", async () => {
    const mockPrisma = createMockPrisma();
    setupMocks(mockPrisma);

    const result = await aggregateWeekStats(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result.byTimeOfDay).toEqual([
      { slot: "morning", count: 2, percentage: 20 },
      { slot: "afternoon", count: 8, percentage: 80 },
      { slot: "evening", count: 0, percentage: 0 },
      { slot: "night", count: 0, percentage: 0 },
    ]);
  });

  it("maxStreak は連続稼働日の最大値", async () => {
    const mockPrisma = createMockPrisma();
    setupMocks(mockPrisma);
    // 日,月,火,水,木,金,土 → 0,3,0,4,0,0,0 → 連続最大 1
    const result = await aggregateWeekStats(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);
    expect(result.maxStreak).toBe(1);
  });

  it("空データの場合に percentage はすべて 0", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.count.mockResolvedValue(0);
    mockPrisma.$queryRaw.mockResolvedValue([]);
    mockPrisma.timeEntry.groupBy.mockResolvedValue([]);
    vi.mocked(aggregateWeekSummary).mockResolvedValue({
      pomodoroCount: 0,
      totalMinutes: 0,
      activeDays: 0,
      avgPomodorosPerDay: 0,
      avgMinutesPerDay: 0,
    });

    const result = await aggregateWeekStats(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result.byFocusLevel.every((f) => f.percentage === 0)).toBe(true);
    expect(result.byTimeOfDay.every((t) => t.percentage === 0)).toBe(true);
    expect(result.interruptionStats.interruptionRate).toBe(0);
    expect(result.maxStreak).toBe(0);
  });
});
