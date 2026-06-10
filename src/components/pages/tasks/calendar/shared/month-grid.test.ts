import { describe, expect, it } from "vitest";

import {
  addMonths,
  buildMonthGrid,
  formatMonthLabel,
  getMonthAnchor,
  isSameMonth,
} from "./month-grid";

describe("getMonthAnchor", () => {
  it("月の途中の日付からその月の 1 日を返す", () => {
    expect(getMonthAnchor(new Date("2026-06-17T10:00:00"))).toBe("2026-06-01");
  });
});

describe("addMonths", () => {
  it("翌月へ繰り上がる", () => {
    expect(addMonths("2026-06-01", 1)).toBe("2026-07-01");
  });

  it("12 月から翌年 1 月へ繰り上がる", () => {
    expect(addMonths("2026-12-01", 1)).toBe("2027-01-01");
  });

  it("1 月から前年 12 月へ繰り下がる", () => {
    expect(addMonths("2026-01-01", -1)).toBe("2025-12-01");
  });
});

describe("buildMonthGrid", () => {
  it("日曜始まりで 42 日を返す（2026-06 は 6/1 が月曜 → 前月 5/31 から開始）", () => {
    const grid = buildMonthGrid("2026-06-01");
    expect(grid).toHaveLength(42);
    expect(grid[0]).toBe("2026-05-31"); // 直前の日曜
    expect(grid[1]).toBe("2026-06-01");
    expect(grid[41]).toBe("2026-07-11");
  });

  it("月初が日曜ならその日から始まる（2026-03-01 は日曜）", () => {
    const grid = buildMonthGrid("2026-03-01");
    expect(grid[0]).toBe("2026-03-01");
  });
});

describe("formatMonthLabel", () => {
  it("YYYY年 M月 形式", () => {
    expect(formatMonthLabel("2026-06-01")).toBe("2026年 6月");
  });
});

describe("isSameMonth", () => {
  it("同じ月なら true", () => {
    expect(isSameMonth("2026-06-30", "2026-06-01")).toBe(true);
  });

  it("前後の月なら false", () => {
    expect(isSameMonth("2026-05-31", "2026-06-01")).toBe(false);
    expect(isSameMonth("2026-07-01", "2026-06-01")).toBe(false);
  });
});
