import { describe, expect, it } from "vitest";

import { getDayCapacity, getWeekDates } from "./capacity";

describe("getDayCapacity", () => {
  it("平日は 4 を返す（2026-06-10 は水曜）", () => {
    expect(getDayCapacity("2026-06-10")).toBe(4);
  });

  it("土曜は 6 を返す（2026-06-13 は土曜）", () => {
    expect(getDayCapacity("2026-06-13")).toBe(6);
  });

  it("日曜は 6 を返す（2026-06-14 は日曜）", () => {
    expect(getDayCapacity("2026-06-14")).toBe(6);
  });
});

describe("getWeekDates", () => {
  it("月曜から月〜日の 7 日を返す", () => {
    expect(getWeekDates("2026-06-08")).toEqual([
      "2026-06-08",
      "2026-06-09",
      "2026-06-10",
      "2026-06-11",
      "2026-06-12",
      "2026-06-13",
      "2026-06-14",
    ]);
  });
});
