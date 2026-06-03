import { describe, expect, it } from "vitest";

import { getMovedSchedule, getResizedEndTime } from "./schedule-drag";

import type { CalendarTask } from "../types";

const DATE = "2026-06-03";

const makeTask = (overrides: Partial<CalendarTask> = {}): CalendarTask => ({
  id: "task-1",
  title: "テストタスク",
  description: null,
  status: "todo",
  priority: null,
  goalId: null,
  scheduledDate: DATE,
  scheduledStartTime: `${DATE}T09:00:00`,
  scheduledEndTime: `${DATE}T10:30:00`,
  estimatedPomodoros: null,
  addedToTodayAt: null,
  goal: null,
  pomodoroCount: 0,
  totalMinutes: 0,
  ...overrides,
});

describe("getMovedSchedule", () => {
  it("ドラッグ量を SNAP 単位にスナップして開始/終了をずらす（長さ維持）", () => {
    // 1 スナップ（12px = 15 分）下へ
    expect(getMovedSchedule(makeTask(), 12)).toEqual({
      startTime: `${DATE}T09:15:00`,
      endTime: `${DATE}T10:45:00`,
    });
    // 1 スロット（24px = 30 分）下へ
    expect(getMovedSchedule(makeTask(), 24)).toEqual({
      startTime: `${DATE}T09:30:00`,
      endTime: `${DATE}T11:00:00`,
    });
  });

  it("上方向に振り切れても START_HOUR より上に出ない", () => {
    expect(getMovedSchedule(makeTask(), -100000)).toEqual({
      startTime: `${DATE}T04:00:00`,
      endTime: `${DATE}T05:30:00`,
    });
  });

  it("下方向に振り切れてもブロック全体が END_HOUR 内に収まる", () => {
    expect(getMovedSchedule(makeTask(), 100000)).toEqual({
      startTime: `${DATE}T22:30:00`,
      endTime: `${DATE}T23:59:00`,
    });
  });

  it("終了時刻が無いタスクは開始のみ移動し終了は null のまま", () => {
    expect(getMovedSchedule(makeTask({ scheduledEndTime: null }), 12)).toEqual({
      startTime: `${DATE}T09:15:00`,
      endTime: null,
    });
  });

  it("開始時刻が無いタスクは変更しない", () => {
    expect(
      getMovedSchedule(makeTask({ scheduledStartTime: null, scheduledEndTime: null }), 24),
    ).toEqual({ startTime: null, endTime: null });
  });
});

describe("getResizedEndTime", () => {
  it("ドラッグ量を SNAP 単位にスナップして終了時刻を変える", () => {
    expect(getResizedEndTime(makeTask(), 12)).toBe(`${DATE}T10:45:00`);
  });

  it("縮め切っても最小 SNAP_MINUTES の長さを保つ", () => {
    expect(getResizedEndTime(makeTask(), -100000)).toBe(`${DATE}T09:15:00`);
  });

  it("伸ばし切っても END_HOUR を超えない", () => {
    expect(getResizedEndTime(makeTask(), 100000)).toBe(`${DATE}T23:59:00`);
  });

  it("終了時刻が無いタスクは変更しない", () => {
    expect(getResizedEndTime(makeTask({ scheduledEndTime: null }), 12)).toBeNull();
  });
});
