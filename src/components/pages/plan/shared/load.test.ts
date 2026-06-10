import { describe, expect, it } from "vitest";

import { computeWeekProgress, getTaskEstimate } from "./load";

import type { PlanTask } from "./task";

const makeTask = (overrides: Partial<PlanTask>): PlanTask => ({
  id: "t",
  title: "task",
  status: "todo",
  priority: null,
  goalId: null,
  scheduledDate: "2026-06-10",
  estimatedPomodoros: null,
  pomodoroCount: 0,
  goal: null,
  isTimeBlocked: false,
  ...overrides,
});

describe("getTaskEstimate", () => {
  it("見積があればその値", () => {
    expect(getTaskEstimate(makeTask({ estimatedPomodoros: 3 }))).toBe(3);
  });

  it("見積が null なら 1（最低 1 枠）", () => {
    expect(getTaskEstimate(makeTask({ estimatedPomodoros: null }))).toBe(1);
  });
});

describe("computeWeekProgress", () => {
  it("計画数 / 完了数 / 見積 / 実績 / 手つかずを集計する", () => {
    const tasks: PlanTask[] = [
      makeTask({ id: "a", status: "done", estimatedPomodoros: 2, pomodoroCount: 2 }),
      makeTask({ id: "b", status: "todo", estimatedPomodoros: 4, pomodoroCount: 1 }),
      makeTask({ id: "c", status: "todo", estimatedPomodoros: null, pomodoroCount: 0 }),
    ];

    const result = computeWeekProgress(tasks);

    expect(result.plannedCount).toBe(3);
    expect(result.doneCount).toBe(1);
    expect(result.plannedPomodoros).toBe(7); // 2 + 4 + 1(default)
    expect(result.actualPomodoros).toBe(3); // 2 + 1 + 0
    expect(result.untouchedCount).toBe(1); // c のみ（未完 & 実績 0）
  });

  it("空配列はすべて 0", () => {
    expect(computeWeekProgress([])).toEqual({
      plannedCount: 0,
      doneCount: 0,
      plannedPomodoros: 0,
      actualPomodoros: 0,
      untouchedCount: 0,
    });
  });
});
