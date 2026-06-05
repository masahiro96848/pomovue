import { describe, expect, it } from "vitest";

import {
  TIME_OPTIONS,
  addMinutesToHourMinute,
  buildLocalIso,
  computeEstimatedPomodoros,
  extractHourMinute,
} from "./time-options";

describe("TIME_OPTIONS", () => {
  it("先頭は未設定（空 + ダッシュ）", () => {
    expect(TIME_OPTIONS[0]).toEqual({ value: "", label: "—" });
  });

  it("15 分刻みで 0:00〜23:45 の 96 枠 + 未設定 = 97 件", () => {
    expect(TIME_OPTIONS).toHaveLength(97);
    expect(TIME_OPTIONS[1]).toEqual({ value: "00:00", label: "00:00" });
    expect(TIME_OPTIONS.at(-1)).toEqual({ value: "23:45", label: "23:45" });
  });
});

describe("extractHourMinute", () => {
  it("ローカル ISO から HH:MM を取り出す", () => {
    expect(extractHourMinute("2026-06-03T09:05:00")).toBe("09:05");
  });

  it("null / 不正値は空文字", () => {
    expect(extractHourMinute(null)).toBe("");
    expect(extractHourMinute("not-a-date")).toBe("");
  });
});

describe("addMinutesToHourMinute", () => {
  it("分を加算する", () => {
    expect(addMinutesToHourMinute("09:00", 30)).toBe("09:30");
    expect(addMinutesToHourMinute("09:45", 30)).toBe("10:15");
  });

  it("24 時間で剰余を取る", () => {
    expect(addMinutesToHourMinute("23:45", 30)).toBe("00:15");
  });
});

describe("buildLocalIso", () => {
  it("ローカル時刻を TZ 付き ISO タイムスタンプへ変換し往復でズレない", () => {
    const iso = buildLocalIso("2026-06-03", "09:00");
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/);
    const d = new Date(iso ?? "");
    expect(d.getHours()).toBe(9);
    expect(d.getMinutes()).toBe(0);
  });

  it("入力が欠けると null", () => {
    expect(buildLocalIso("", "09:00")).toBeNull();
    expect(buildLocalIso("2026-06-03", "")).toBeNull();
  });
});

describe("computeEstimatedPomodoros", () => {
  it("30 分 = 1 pomo で切り上げる", () => {
    expect(computeEstimatedPomodoros("09:00", "10:30")).toBe(3);
    expect(computeEstimatedPomodoros("09:00", "09:20")).toBe(1);
  });

  it("範囲が無効・未設定なら null", () => {
    expect(computeEstimatedPomodoros("", "")).toBeNull();
    expect(computeEstimatedPomodoros("10:00", "09:00")).toBeNull();
    expect(computeEstimatedPomodoros("09:00", "09:00")).toBeNull();
  });
});
