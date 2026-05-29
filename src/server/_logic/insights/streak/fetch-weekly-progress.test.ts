/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchWeeklyProgress } from "./fetch-weekly-progress";

const createMockPrisma = () => ({
  user: { findUnique: vi.fn() },
  timeEntry: { count: vi.fn() },
});

const USER_ID = "user-1";
const WEEK_START = new Date("2026-05-25T00:00:00.000Z");
const WEEK_END = new Date("2026-06-01T00:00:00.000Z");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchWeeklyProgress", () => {
  it("weeklyPomodoroGoal が設定済なら { completed, goal } を返す", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.user.findUnique.mockResolvedValue({ weeklyPomodoroGoal: 6 });
    mockPrisma.timeEntry.count.mockResolvedValue(4);

    const result = await fetchWeeklyProgress(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result).toEqual({ completed: 4, goal: 6 });
  });

  it("weeklyPomodoroGoal が null なら null を返す", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.user.findUnique.mockResolvedValue({ weeklyPomodoroGoal: null });
    mockPrisma.timeEntry.count.mockResolvedValue(3);

    const result = await fetchWeeklyProgress(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result).toBeNull();
  });

  it("ユーザーが見つからなければ null を返す", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.timeEntry.count.mockResolvedValue(2);

    const result = await fetchWeeklyProgress(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result).toBeNull();
  });

  it("週の TimeEntry を Promise.all で並列取得する", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.user.findUnique.mockResolvedValue({ weeklyPomodoroGoal: 6 });
    mockPrisma.timeEntry.count.mockResolvedValue(4);

    await fetchWeeklyProgress(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: USER_ID },
      select: { weeklyPomodoroGoal: true },
    });
    expect(mockPrisma.timeEntry.count).toHaveBeenCalledWith({
      where: {
        userId: USER_ID,
        sessionType: "pomodoro",
        completed: true,
        startedAt: { gte: WEEK_START, lt: WEEK_END },
      },
    });
  });

  it("完了数が 0 でも goal があれば返す（達成率 0% のケース）", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.user.findUnique.mockResolvedValue({ weeklyPomodoroGoal: 10 });
    mockPrisma.timeEntry.count.mockResolvedValue(0);

    const result = await fetchWeeklyProgress(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result).toEqual({ completed: 0, goal: 10 });
  });
});
