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

  it("30 分刻みで 0:00〜23:30 の 48 枠 + 未設定 = 49 件", () => {
    expect(TIME_OPTIONS).toHaveLength(49);
    expect(TIME_OPTIONS[1]).toEqual({ value: "00:00", label: "00:00" });
    expect(TIME_OPTIONS.at(-1)).toEqual({ value: "23:30", label: "23:30" });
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
  it("UTC 変換せずローカル ISO を組み立てる", () => {
    expect(buildLocalIso("2026-06-03", "09:00")).toBe("2026-06-03T09:00:00");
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
