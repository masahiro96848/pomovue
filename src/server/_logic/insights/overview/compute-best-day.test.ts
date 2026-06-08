import { describe, expect, it } from "vitest";

import { computeBestDay } from "./compute-best-day";

describe("computeBestDay", () => {
  it("入力が空のとき null", () => {
    expect(computeBestDay([])).toBeNull();
  });

  it("単一要素の場合はそれを返す", () => {
    expect(computeBestDay([{ day: "2026-05-29", count: 5 }])).toEqual({
      date: "2026-05-29",
      count: 5,
    });
  });

  it("最大カウントの日を返す", () => {
    const result = computeBestDay([
      { day: "2026-05-27", count: 3 },
      { day: "2026-05-29", count: 8 },
      { day: "2026-05-28", count: 5 },
    ]);
    expect(result).toEqual({ date: "2026-05-29", count: 8 });
  });

  it("同点のときは入力順で最初の日を採用する", () => {
    const result = computeBestDay([
      { day: "2026-05-27", count: 5 },
      { day: "2026-05-29", count: 5 },
    ]);
    expect(result).toEqual({ date: "2026-05-27", count: 5 });
  });
});
