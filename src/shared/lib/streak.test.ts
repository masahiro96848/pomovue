import { describe, expect, it } from "vitest";

import { calculateStreaks } from "./streak";

describe("calculateStreaks", () => {
  it("空配列なら 0 を返す", () => {
    expect(calculateStreaks([], "2026-05-30")).toEqual({ currentStreak: 0, longestStreak: 0 });
  });

  it("今日含む連続日を current/longest に反映", () => {
    const days = ["2026-05-28", "2026-05-29", "2026-05-30"];
    expect(calculateStreaks(days, "2026-05-30")).toEqual({ currentStreak: 3, longestStreak: 3 });
  });

  it("今日に活動がなければ昨日から遡る", () => {
    const days = ["2026-05-28", "2026-05-29"];
    expect(calculateStreaks(days, "2026-05-30")).toEqual({ currentStreak: 2, longestStreak: 2 });
  });

  it("間が空いていれば currentStreak は 0、longestStreak は過去最長", () => {
    const days = ["2026-05-20", "2026-05-21", "2026-05-22"];
    expect(calculateStreaks(days, "2026-05-30")).toEqual({ currentStreak: 0, longestStreak: 3 });
  });

  it("複数の連続グループの最長を返す", () => {
    const days = [
      "2026-05-10",
      "2026-05-11",
      "2026-05-15",
      "2026-05-16",
      "2026-05-17",
      "2026-05-18",
    ];
    expect(calculateStreaks(days, "2026-05-30")).toEqual({ currentStreak: 0, longestStreak: 4 });
  });

  it("1日だけなら 1", () => {
    expect(calculateStreaks(["2026-05-30"], "2026-05-30")).toEqual({
      currentStreak: 1,
      longestStreak: 1,
    });
  });
});
