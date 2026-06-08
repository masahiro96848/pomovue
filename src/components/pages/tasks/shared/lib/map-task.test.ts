import { describe, expect, it } from "vitest";

import { buildGoalsById, mapTaskToCalendarTask } from "./map-task";

import type { components } from "@external/api-client/generated/types";

type TaskWithStats = components["schemas"]["TaskWithStats"];
type Goal = components["schemas"]["Goal"];

const baseGoal = (over: Partial<Goal> = {}): Goal => ({
  id: "g1",
  userId: "u1",
  name: "仕事",
  status: "active",
  createdAt: "2026-06-01T00:00:00.000Z",
  updatedAt: "2026-06-01T00:00:00.000Z",
  ...over,
});

const baseTask = (over: Partial<TaskWithStats> = {}): TaskWithStats => ({
  id: "t1",
  userId: "u1",
  title: "設計レビュー",
  status: "todo",
  createdAt: "2026-06-01T00:00:00.000Z",
  updatedAt: "2026-06-01T00:00:00.000Z",
  pomodoroCount: 0,
  totalMinutes: 0,
  ...over,
});

describe("buildGoalsById", () => {
  it("id 引きの TaskGoal マップを作る（color 未指定は null）", () => {
    const map = buildGoalsById([
      baseGoal({ id: "g1", name: "仕事", color: "#3b82f6" }),
      baseGoal({ id: "g2", name: "健康", color: null }),
    ]);

    expect(map).toEqual({
      g1: { id: "g1", name: "仕事", color: "#3b82f6" },
      g2: { id: "g2", name: "健康", color: null },
    });
  });

  it("空配列は空オブジェクト", () => {
    expect(buildGoalsById([])).toEqual({});
  });
});

describe("mapTaskToCalendarTask", () => {
  it("goalId からゴールを結合し、pomo 集計は API の値を引き継ぐ", () => {
    const goalsById = buildGoalsById([baseGoal({ id: "g1", name: "仕事", color: "#3b82f6" })]);
    const result = mapTaskToCalendarTask(
      baseTask({
        id: "t1",
        goalId: "g1",
        priority: "high",
        scheduledDate: "2026-06-04",
        scheduledStartTime: "2026-06-04T09:00:00",
        scheduledEndTime: "2026-06-04T10:00:00",
        estimatedPomodoros: 2,
        pomodoroCount: 3,
        totalMinutes: 90,
      }),
      goalsById,
    );

    expect(result.goal).toEqual({ id: "g1", name: "仕事", color: "#3b82f6" });
    expect(result.priority).toBe("high");
    expect(result.scheduledStartTime).toBe("2026-06-04T09:00:00");
    expect(result.pomodoroCount).toBe(3);
    expect(result.totalMinutes).toBe(90);
  });

  it("goalId が null の場合は goal も null", () => {
    const result = mapTaskToCalendarTask(baseTask({ goalId: null }), {});
    expect(result.goal).toBeNull();
    expect(result.goalId).toBeNull();
  });

  it("存在しない goalId は goal を null にフォールバック", () => {
    const result = mapTaskToCalendarTask(baseTask({ goalId: "missing" }), {});
    expect(result.goal).toBeNull();
    expect(result.goalId).toBe("missing");
  });

  it("未指定の任意フィールドは null へ正規化", () => {
    const result = mapTaskToCalendarTask(baseTask(), {});
    expect(result.description).toBeNull();
    expect(result.priority).toBeNull();
    expect(result.scheduledDate).toBeNull();
    expect(result.scheduledStartTime).toBeNull();
    expect(result.estimatedPomodoros).toBeNull();
    expect(result.addedToTodayAt).toBeNull();
  });
});
