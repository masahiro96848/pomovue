import { describe, expect, it } from "vitest";

import { addDaysUTC, getSundayUTC, getWeekEndUTC, toDateStringUTC } from "./time-window";

describe("re-exports from @shared/lib/date", () => {
  it("getSundayUTC を export している", () => {
    // 2026-05-27（水）→ 2026-05-24（日）に正規化される
    const sunday = getSundayUTC(new Date("2026-05-27T10:00:00.000Z"));
    expect(sunday.toISOString()).toBe("2026-05-24T00:00:00.000Z");
  });

  it("toDateStringUTC を export している", () => {
    expect(toDateStringUTC(new Date("2026-05-27T10:00:00.000Z"))).toBe("2026-05-27");
  });
});

describe("getWeekEndUTC", () => {
  it("日曜 00:00 → 土曜 23:59:59.999", () => {
    const sunday = new Date("2026-05-24T00:00:00.000Z");
    const saturday = getWeekEndUTC(sunday);
    expect(saturday.toISOString()).toBe("2026-05-30T23:59:59.999Z");
  });

  it("元の Date オブジェクトを変更しない", () => {
    const sunday = new Date("2026-05-24T00:00:00.000Z");
    const original = sunday.toISOString();
    getWeekEndUTC(sunday);
    expect(sunday.toISOString()).toBe(original);
  });

  it("年末をまたぐケース", () => {
    // 2026-12-27（日）→ 2027-01-02（土 23:59:59.999）
    const sunday = new Date("2026-12-27T00:00:00.000Z");
    expect(getWeekEndUTC(sunday).toISOString()).toBe("2027-01-02T23:59:59.999Z");
  });
});

describe("addDaysUTC", () => {
  it("正の日数を加算", () => {
    const base = new Date("2026-05-27T10:30:00.000Z");
    expect(addDaysUTC(base, 7).toISOString()).toBe("2026-06-03T10:30:00.000Z");
  });

  it("負の日数で遡る", () => {
    const base = new Date("2026-05-27T10:30:00.000Z");
    expect(addDaysUTC(base, -7).toISOString()).toBe("2026-05-20T10:30:00.000Z");
  });

  it("0 日加算は同じ日時を返す", () => {
    const base = new Date("2026-05-27T10:30:00.000Z");
    expect(addDaysUTC(base, 0).toISOString()).toBe("2026-05-27T10:30:00.000Z");
  });

  it("月をまたぐケース", () => {
    const base = new Date("2026-05-28T00:00:00.000Z");
    expect(addDaysUTC(base, 5).toISOString()).toBe("2026-06-02T00:00:00.000Z");
  });

  it("元の Date オブジェクトを変更しない", () => {
    const base = new Date("2026-05-27T10:30:00.000Z");
    const original = base.toISOString();
    addDaysUTC(base, 7);
    expect(base.toISOString()).toBe(original);
  });

  it("時刻成分を保持する", () => {
    const base = new Date("2026-05-27T15:45:30.500Z");
    const result = addDaysUTC(base, 1);
    expect(result.getUTCHours()).toBe(15);
    expect(result.getUTCMinutes()).toBe(45);
    expect(result.getUTCSeconds()).toBe(30);
    expect(result.getUTCMilliseconds()).toBe(500);
  });
});
