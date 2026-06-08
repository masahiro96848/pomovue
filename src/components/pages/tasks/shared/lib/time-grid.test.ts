import { describe, expect, it } from "vitest";

import { CALENDAR_VIEW_MODE, HOUR_HEIGHT_PX, TIME_GRID } from "../constants/time-grid";

import {
  addDaysToDateString,
  buildRangeLabel,
  formatHourMinute,
  formatShortDayLabel,
  getHeightPxFromRange,
  getInitialScrollTopPx,
  getNavStepDays,
  getTopPxFromStartTime,
  getVisibleDates,
  getWeekRange,
  isNowVisible,
} from "./time-grid";

describe("getTopPxFromStartTime", () => {
  it("START_HOUR(0:00) は top=0", () => {
    expect(getTopPxFromStartTime(new Date(2026, 4, 27, TIME_GRID.START_HOUR, 0))).toBe(0);
  });

  it("1 時間ぶん下は HOUR_HEIGHT_PX", () => {
    expect(getTopPxFromStartTime(new Date(2026, 4, 27, TIME_GRID.START_HOUR + 1, 0))).toBe(
      HOUR_HEIGHT_PX,
    );
  });
});

describe("getHeightPxFromRange", () => {
  it("1 時間は HOUR_HEIGHT_PX", () => {
    expect(getHeightPxFromRange(new Date(2026, 4, 27, 9, 0), new Date(2026, 4, 27, 10, 0))).toBe(
      HOUR_HEIGHT_PX,
    );
  });

  it("終了なしは 1 スロット分（TIME_GRID.SLOT_HEIGHT_PX）", () => {
    expect(getHeightPxFromRange(new Date(2026, 4, 27, 9, 0), null)).toBe(TIME_GRID.SLOT_HEIGHT_PX);
  });

  it("最小でも 1 スロット分を確保する", () => {
    expect(getHeightPxFromRange(new Date(2026, 4, 27, 9, 0), new Date(2026, 4, 27, 9, 0))).toBe(
      TIME_GRID.SLOT_HEIGHT_PX,
    );
  });
});

describe("formatHourMinute", () => {
  it("ゼロ埋めした HH:MM を返す", () => {
    expect(formatHourMinute(new Date(2026, 4, 27, 9, 5))).toBe("09:05");
  });
});

describe("isNowVisible", () => {
  it("24 時間表示なので 0:00〜23:59 は常に true", () => {
    expect(isNowVisible(new Date(2026, 4, 27, 0, 0))).toBe(true);
    expect(isNowVisible(new Date(2026, 4, 27, 12, 0))).toBe(true);
    expect(isNowVisible(new Date(2026, 4, 27, 23, 59))).toBe(true);
  });
});

describe("getInitialScrollTopPx", () => {
  it("現在時刻から 4 スロット分上にオフセットする", () => {
    expect(getInitialScrollTopPx(new Date(2026, 4, 27, 9, 0))).toBe(
      getTopPxFromStartTime(new Date(2026, 4, 27, 9, 0)) - TIME_GRID.SLOT_HEIGHT_PX * 4,
    );
  });

  it("オフセットがマイナスになる場合は 0", () => {
    expect(getInitialScrollTopPx(new Date(2026, 4, 27, TIME_GRID.START_HOUR, 0))).toBe(0);
  });
});

describe("addDaysToDateString", () => {
  it("日付を加算する", () => {
    expect(addDaysToDateString("2026-05-27", 3)).toBe("2026-05-30");
  });

  it("月をまたぐ", () => {
    expect(addDaysToDateString("2026-05-30", 3)).toBe("2026-06-02");
  });

  it("負の加算も可能", () => {
    expect(addDaysToDateString("2026-06-02", -3)).toBe("2026-05-30");
  });
});

describe("getWeekRange", () => {
  it("月曜始まり・日曜終わりの 7 日範囲を返す", () => {
    const { weekStart, weekEnd } = getWeekRange(new Date(2026, 4, 27));
    expect(new Date(`${weekStart}T00:00:00`).getDay()).toBe(1); // 月
    expect(new Date(`${weekEnd}T00:00:00`).getDay()).toBe(0); // 日
    expect(addDaysToDateString(weekStart, 6)).toBe(weekEnd);
  });

  it("日曜は同じ週として扱う", () => {
    const { weekStart, weekEnd } = getWeekRange(new Date(2026, 4, 31)); // 日曜想定
    expect(addDaysToDateString(weekStart, 6)).toBe(weekEnd);
  });
});

describe("formatShortDayLabel", () => {
  it("M/D（曜）形式を返す", () => {
    expect(formatShortDayLabel("2026-05-27")).toMatch(/^5\/27（.）$/);
  });
});

describe("getVisibleDates", () => {
  it("Today は起点日 1 日だけ", () => {
    expect(getVisibleDates(CALENDAR_VIEW_MODE.TODAY, "2026-05-27")).toEqual(["2026-05-27"]);
  });

  it("FEW_DAYS は連続 3 日", () => {
    expect(getVisibleDates(CALENDAR_VIEW_MODE.FEW_DAYS, "2026-05-30")).toEqual([
      "2026-05-30",
      "2026-05-31",
      "2026-06-01",
    ]);
  });
});

describe("getNavStepDays", () => {
  it("Today は 1 日ずつ", () => {
    expect(getNavStepDays(CALENDAR_VIEW_MODE.TODAY)).toBe(1);
  });

  it("FEW_DAYS は 3 日まとめて", () => {
    expect(getNavStepDays(CALENDAR_VIEW_MODE.FEW_DAYS)).toBe(3);
  });
});

describe("buildRangeLabel", () => {
  it("Today は単一日ラベル", () => {
    expect(buildRangeLabel(CALENDAR_VIEW_MODE.TODAY, ["2026-05-27"])).toBe(
      formatShortDayLabel("2026-05-27"),
    );
  });

  it("FEW_DAYS は範囲ラベル", () => {
    const label = buildRangeLabel(CALENDAR_VIEW_MODE.FEW_DAYS, ["2026-05-27", "2026-05-29"]);
    expect(label).toContain("–");
    expect(label).toContain("5/27");
    expect(label).toContain("5/29");
  });
});
