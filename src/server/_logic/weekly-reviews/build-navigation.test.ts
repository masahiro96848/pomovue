import { describe, expect, it } from "vitest";

import { buildNavigation } from "./build-navigation";

// 2026-05-24 (Sun) を「今週」とする
const CURRENT_WEEK = new Date("2026-05-24T00:00:00.000Z");

describe("buildNavigation", () => {
  it("中間の週: prev も next も存在する", () => {
    const result = buildNavigation({
      oldestWeekStart: new Date("2026-04-26T00:00:00.000Z"),
      currentWeekStart: CURRENT_WEEK,
      targetWeekStart: new Date("2026-05-10T00:00:00.000Z"),
    });

    expect(result).toEqual({
      prevWeekStart: "2026-05-03",
      nextWeekStart: "2026-05-17",
    });
  });

  it("最古の週が target のとき prev は null", () => {
    const oldest = new Date("2026-04-26T00:00:00.000Z");
    const result = buildNavigation({
      oldestWeekStart: oldest,
      currentWeekStart: CURRENT_WEEK,
      targetWeekStart: oldest,
    });

    expect(result.prevWeekStart).toBeNull();
    expect(result.nextWeekStart).toBe("2026-05-03");
  });

  it("前週（current の 1 つ前）が target のとき next は null（今週は除外）", () => {
    const result = buildNavigation({
      oldestWeekStart: new Date("2026-04-26T00:00:00.000Z"),
      currentWeekStart: CURRENT_WEEK,
      targetWeekStart: new Date("2026-05-17T00:00:00.000Z"),
    });

    expect(result.prevWeekStart).toBe("2026-05-10");
    expect(result.nextWeekStart).toBeNull();
  });

  it("最古の 1 つ後の週が target のとき prev は oldestWeekStart 自身", () => {
    const oldest = new Date("2026-04-26T00:00:00.000Z");
    const result = buildNavigation({
      oldestWeekStart: oldest,
      currentWeekStart: CURRENT_WEEK,
      targetWeekStart: new Date("2026-05-03T00:00:00.000Z"),
    });

    expect(result.prevWeekStart).toBe("2026-04-26");
    expect(result.nextWeekStart).toBe("2026-05-10");
  });
});
