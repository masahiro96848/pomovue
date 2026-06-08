import { describe, expect, it } from "vitest";

import { buildMovedSchedule, buildResizedEndTime, buildScheduleFromInbox } from "./schedule-drag";

import type { CalendarTask } from "../types";

const DATE = "2026-06-03";

// サーバの v.isoTimestamp() が要求する TZ 付き ISO（Z または ±hh:mm）であることのガード。
const TZ_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/;

const pad = (n: number): string => n.toString().padStart(2, "0");
// TZ 非依存にするため、ISO をローカル壁時計の値へ戻して検証する。
const localHM = (iso: string | null): string => {
  const d = new Date(iso ?? "");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const localDate = (iso: string | null): string => {
  const d = new Date(iso ?? "");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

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

describe("buildMovedSchedule", () => {
  it("ドロップ先の日付・開始へ移し、長さ（90 分）を維持する", () => {
    const result = buildMovedSchedule(makeTask(), DATE, "09:15");
    expect(localDate(result.scheduledStartTime)).toBe(DATE);
    expect(localHM(result.scheduledStartTime)).toBe("09:15");
    expect(localHM(result.scheduledEndTime)).toBe("10:45");
  });

  it("別日カラムへの移動で日付ごと変わる", () => {
    const result = buildMovedSchedule(makeTask(), "2026-06-05", "08:00");
    expect(result.scheduledDate).toBe("2026-06-05");
    expect(localDate(result.scheduledStartTime)).toBe("2026-06-05");
    expect(localHM(result.scheduledStartTime)).toBe("08:00");
    expect(localHM(result.scheduledEndTime)).toBe("09:30");
  });

  it("終了が無いタスクは既定長（30 分）を充てる", () => {
    const result = buildMovedSchedule(makeTask({ scheduledEndTime: null }), DATE, "09:15");
    expect(localHM(result.scheduledStartTime)).toBe("09:15");
    expect(localHM(result.scheduledEndTime)).toBe("09:45");
  });

  it("出力は TZ 付き ISO（naive 文字列を出さない）", () => {
    const result = buildMovedSchedule(makeTask(), DATE, "09:15");
    expect(result.scheduledStartTime).toMatch(TZ_ISO);
    expect(result.scheduledEndTime).toMatch(TZ_ISO);
  });
});

describe("buildResizedEndTime", () => {
  it("終了時刻を指定値へ変える", () => {
    expect(localHM(buildResizedEndTime(makeTask(), "11:00"))).toBe("11:00");
  });

  it("最小 30 分の長さを確保する", () => {
    expect(localHM(buildResizedEndTime(makeTask(), "09:10"))).toBe("09:30");
  });

  it("開始 / 日付が無いタスクは変更しない", () => {
    expect(
      buildResizedEndTime(makeTask({ scheduledStartTime: null, scheduledDate: null }), "11:00"),
    ).toBe(`${DATE}T10:30:00`);
  });

  it("出力は TZ 付き ISO", () => {
    expect(buildResizedEndTime(makeTask(), "11:00")).toMatch(TZ_ISO);
  });
});

describe("buildScheduleFromInbox", () => {
  it("推定ポモ数から長さを算出する（2 pomo = 60 分）", () => {
    const result = buildScheduleFromInbox(DATE, "09:00", 2);
    expect(result.scheduledDate).toBe(DATE);
    expect(localHM(result.scheduledStartTime)).toBe("09:00");
    expect(localHM(result.scheduledEndTime)).toBe("10:00");
  });

  it("推定が無ければ 30 分を充てる", () => {
    const result = buildScheduleFromInbox(DATE, "09:00", null);
    expect(localHM(result.scheduledEndTime)).toBe("09:30");
  });

  it("出力は TZ 付き ISO", () => {
    const result = buildScheduleFromInbox(DATE, "09:00", 2);
    expect(result.scheduledStartTime).toMatch(TZ_ISO);
    expect(result.scheduledEndTime).toMatch(TZ_ISO);
  });
});
