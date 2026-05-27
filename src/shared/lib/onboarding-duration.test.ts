import { describe, expect, it } from "vitest";

import { computeEndDate } from "./onboarding-duration";

describe("computeEndDate", () => {
  const startDate = new Date("2026-05-26T00:00:00.000Z");

  it("1m を指定すると 1 ヶ月後を返す", () => {
    const end = computeEndDate(startDate, "1m");
    expect(end?.toISOString().slice(0, 10)).toBe("2026-06-26");
  });

  it("3m を指定すると 3 ヶ月後を返す", () => {
    const end = computeEndDate(startDate, "3m");
    expect(end?.toISOString().slice(0, 10)).toBe("2026-08-26");
  });

  it("6m を指定すると 6 ヶ月後を返す", () => {
    const end = computeEndDate(startDate, "6m");
    expect(end?.toISOString().slice(0, 10)).toBe("2026-11-26");
  });

  it("1y を指定すると 12 ヶ月後を返す", () => {
    const end = computeEndDate(startDate, "1y");
    expect(end?.toISOString().slice(0, 10)).toBe("2027-05-26");
  });

  it("none を指定すると null を返す", () => {
    expect(computeEndDate(startDate, "none")).toBeNull();
  });

  it("undefined を指定すると null を返す", () => {
    expect(computeEndDate(startDate, undefined)).toBeNull();
  });

  it("null を指定すると null を返す", () => {
    expect(computeEndDate(startDate, null)).toBeNull();
  });

  it("startDate を変更しない（純粋関数）", () => {
    const original = new Date("2026-05-26T00:00:00.000Z");
    const snapshot = original.getTime();
    computeEndDate(original, "3m");
    expect(original.getTime()).toBe(snapshot);
  });
});
