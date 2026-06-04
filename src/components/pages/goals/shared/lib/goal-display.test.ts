import { describe, expect, it } from "vitest";

import { toDateString } from "@shared/lib/date";

import { getEndDateUrgency } from "./goal-display";

const dateAfter = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toDateString(d);
};

describe("getEndDateUrgency", () => {
  it("過去日は overdue", () => {
    expect(getEndDateUrgency(dateAfter(-1))).toBe("overdue");
  });

  it("今日は soon", () => {
    expect(getEndDateUrgency(dateAfter(0))).toBe("soon");
  });

  it("7日以内は soon", () => {
    expect(getEndDateUrgency(dateAfter(7))).toBe("soon");
  });

  it("8日以降は normal", () => {
    expect(getEndDateUrgency(dateAfter(8))).toBe("normal");
  });
});
