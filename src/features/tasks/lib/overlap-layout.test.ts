import { describe, expect, it } from "vitest";

import { assignTaskColumns } from "./overlap-layout";

import type { KanbanTask } from "@features/tasks/types/kanban";

const buildTask = (id: string, start: string, end: string): KanbanTask =>
  ({
    id,
    title: id,
    scheduledStartTime: `2026-05-27T${start}:00.000Z`,
    scheduledEndTime: `2026-05-27T${end}:00.000Z`,
    status: "todo",
    priority: null,
    goalId: null,
    goal: null,
    pomodoroCount: 0,
    totalMinutes: 0,
    estimatedPomodoros: null,
    scheduledDate: null,
    addedToTodayAt: null,
    completedAt: null,
    description: null,
    createdAt: "",
    updatedAt: "",
  }) as KanbanTask;

describe("assignTaskColumns", () => {
  it("空配列はそのまま空を返す", () => {
    expect(assignTaskColumns([])).toEqual([]);
  });

  it("単一タスクは col=0 / cols=1", () => {
    const result = assignTaskColumns([buildTask("a", "09:00", "10:00")]);
    expect(result).toEqual([
      expect.objectContaining({ task: expect.objectContaining({ id: "a" }), col: 0, cols: 1 }),
    ]);
  });

  it("時間が連続するだけのタスクは同じグループに含めない", () => {
    const result = assignTaskColumns([
      buildTask("a", "09:00", "10:00"),
      buildTask("b", "10:00", "11:00"),
    ]);
    expect(result.map((r) => ({ id: r.task.id, col: r.col, cols: r.cols }))).toEqual([
      { id: "a", col: 0, cols: 1 },
      { id: "b", col: 0, cols: 1 },
    ]);
  });

  it("2 タスクが重なる場合は横並び（cols=2）", () => {
    const result = assignTaskColumns([
      buildTask("a", "09:00", "10:00"),
      buildTask("b", "09:30", "10:30"),
    ]);
    expect(result.map((r) => ({ id: r.task.id, col: r.col, cols: r.cols }))).toEqual([
      { id: "a", col: 0, cols: 2 },
      { id: "b", col: 1, cols: 2 },
    ]);
  });

  it("3 タスクが同時刻に重なる場合は cols=3", () => {
    const result = assignTaskColumns([
      buildTask("a", "09:00", "10:00"),
      buildTask("b", "09:30", "10:30"),
      buildTask("c", "09:45", "10:15"),
    ]);
    expect(result.map((r) => ({ id: r.task.id, col: r.col, cols: r.cols }))).toEqual([
      { id: "a", col: 0, cols: 3 },
      { id: "b", col: 1, cols: 3 },
      { id: "c", col: 2, cols: 3 },
    ]);
  });

  it("空いた列を再利用する", () => {
    const result = assignTaskColumns([
      buildTask("a", "09:00", "10:00"),
      buildTask("b", "09:30", "10:30"),
      buildTask("c", "10:00", "11:00"),
    ]);
    const map = new Map(result.map((r) => [r.task.id, r]));
    expect(map.get("a")?.col).toBe(0);
    expect(map.get("b")?.col).toBe(1);
    expect(map.get("c")?.col).toBe(0);
    expect(result.every((r) => r.cols === 2)).toBe(true);
  });

  it("グループが分かれる場合はそれぞれの cols が独立", () => {
    const result = assignTaskColumns([
      buildTask("a", "09:00", "10:00"),
      buildTask("b", "09:30", "10:30"),
      buildTask("c", "12:00", "13:00"),
      buildTask("d", "12:30", "13:30"),
    ]);
    const map = new Map(result.map((r) => [r.task.id, r]));
    expect(map.get("a")?.cols).toBe(2);
    expect(map.get("b")?.cols).toBe(2);
    expect(map.get("c")?.cols).toBe(2);
    expect(map.get("d")?.cols).toBe(2);
    expect(map.get("c")?.col).toBe(0);
    expect(map.get("d")?.col).toBe(1);
  });
});
