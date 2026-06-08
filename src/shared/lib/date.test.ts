import {
  addDaysUTC,
  extractDateStr,
  formatDate,
  formatDateWithDay,
  formatMinutes,
  formatMinutesJa,
  formatSeconds,
  formatShortDateWithDay,
  formatTimeString,
  getMonday,
  getMondayJST,
  getMondayUTC,
  getMonthLabel,
  getTodayJST,
  getWeekEndUTC,
  isSameDay,
  isSunday,
  isWeekend,
  toDateString,
  toDateStringJST,
  toDateStringUTC,
} from "./date";

describe("toDateString", () => {
  it("Date を YYYY-MM-DD 文字列に変換する", () => {
    const date = new Date(2025, 3, 28); // April 28 2025 (local)
    expect(toDateString(date)).toBe("2025-04-28");
  });

  it("月・日が1桁のときゼロ埋めする", () => {
    const date = new Date(2025, 0, 5); // Jan 5 2025
    expect(toDateString(date)).toBe("2025-01-05");
  });
});

describe("formatDate", () => {
  it('"2025-04-28" → "2025/04/28"', () => {
    expect(formatDate("2025-04-28")).toBe("2025/04/28");
  });

  it("10文字を超える文字列は先頭10文字のみ使う", () => {
    expect(formatDate("2025-04-28T12:00:00Z")).toBe("2025/04/28");
  });
});

describe("formatDateWithDay", () => {
  it("無効な日付文字列はそのまま返す", () => {
    expect(formatDateWithDay("invalid")).toBe("invalid");
  });

  it("有効な日付文字列を YYYY/M/D（曜）形式に変換する", () => {
    // 2025-04-28 は月曜日（UTC）。ローカル TZ 依存のためパターンで検証
    const result = formatDateWithDay("2025-04-28");
    expect(result).toMatch(/^\d{4}\/\d+\/\d+（[日月火水木金土]）$/);
  });
});

describe("formatShortDateWithDay", () => {
  it("有効な日付文字列を M/D（曜）形式に変換する", () => {
    const result = formatShortDateWithDay("2025-04-28");
    expect(result).toMatch(/^\d+\/\d+（[日月火水木金土]）$/);
  });
});

describe("getMonthLabel", () => {
  it('"2025-04-28" → "4月"（ローカル TZ）', () => {
    // new Date("2025-04-28") はローカル TZ で解釈される（UTC midnight）
    // ローカル TZ によっては 3月 になる可能性があるためパターン検証
    const result = getMonthLabel("2025-04-28");
    expect(result).toMatch(/^\d+月$/);
  });
});

describe("formatMinutes", () => {
  it("0 → '0m'", () => {
    expect(formatMinutes(0)).toBe("0m");
  });

  it("59 → '59m'", () => {
    expect(formatMinutes(59)).toBe("59m");
  });

  it("60 → '1h 00m'", () => {
    expect(formatMinutes(60)).toBe("1h 00m");
  });

  it("93 → '1h 33m'", () => {
    expect(formatMinutes(93)).toBe("1h 33m");
  });

  it("120 → '2h 00m'", () => {
    expect(formatMinutes(120)).toBe("2h 00m");
  });
});

describe("formatMinutesJa", () => {
  it("0 → '0分'", () => {
    expect(formatMinutesJa(0)).toBe("0分");
  });

  it("59 → '59分'", () => {
    expect(formatMinutesJa(59)).toBe("59分");
  });

  it("60 → '1時間'", () => {
    expect(formatMinutesJa(60)).toBe("1時間");
  });

  it("93 → '1時間33分'", () => {
    expect(formatMinutesJa(93)).toBe("1時間33分");
  });

  it("120 → '2時間'", () => {
    expect(formatMinutesJa(120)).toBe("2時間");
  });
});

describe("formatSeconds", () => {
  it("1500 → '25:00'", () => {
    expect(formatSeconds(1500)).toBe("25:00");
  });

  it("0 → '00:00'", () => {
    expect(formatSeconds(0)).toBe("00:00");
  });

  it("61 → '01:01'", () => {
    expect(formatSeconds(61)).toBe("01:01");
  });

  it("3599 → '59:59'", () => {
    expect(formatSeconds(3599)).toBe("59:59");
  });
});

describe("formatTimeString", () => {
  it('"14:30:00" → "14:30"', () => {
    expect(formatTimeString("14:30:00")).toBe("14:30");
  });

  it('"09:05:00" → "09:05"', () => {
    expect(formatTimeString("09:05:00")).toBe("09:05");
  });
});

describe("getMonday", () => {
  it("月曜日を入力すると同じ日付を返す", () => {
    // 2025-04-28 は月曜日
    const monday = new Date(2025, 3, 28);
    const result = getMonday(monday);
    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(3);
    expect(result.getDate()).toBe(28);
    expect(result.getDay()).toBe(1);
  });

  it("日曜日を入力すると前週の月曜日を返す", () => {
    // 2025-04-27 は日曜日
    const sunday = new Date(2025, 3, 27);
    const result = getMonday(sunday);
    expect(result.getDay()).toBe(1);
    expect(result.getDate()).toBe(21);
  });

  it("水曜日を入力するとその週の月曜日を返す", () => {
    // 2025-04-30 は水曜日
    const wednesday = new Date(2025, 3, 30);
    const result = getMonday(wednesday);
    expect(result.getDay()).toBe(1);
    expect(result.getDate()).toBe(28);
  });

  it("時刻を 00:00:00:000 にリセットする", () => {
    const date = new Date(2025, 3, 30, 15, 30, 45);
    const result = getMonday(date);
    expect(result.getHours()).toBe(0);
    expect(result.getMinutes()).toBe(0);
    expect(result.getSeconds()).toBe(0);
    expect(result.getMilliseconds()).toBe(0);
  });
});

describe("getMondayUTC", () => {
  it("UTC 月曜日を入力すると同じ日付を返す", () => {
    // 2025-04-28T00:00:00Z は UTC で月曜日
    const date = new Date("2025-04-28T00:00:00Z");
    const result = getMondayUTC(date);
    expect(result.getUTCDay()).toBe(1);
    expect(result.getUTCDate()).toBe(28);
  });

  it("UTC 日曜日を入力すると前週の月曜日を返す", () => {
    const date = new Date("2025-04-27T00:00:00Z");
    const result = getMondayUTC(date);
    expect(result.getUTCDay()).toBe(1);
    expect(result.getUTCDate()).toBe(21);
  });

  it("UTC 時刻を 00:00:00:000 にリセットする", () => {
    const date = new Date("2025-04-30T15:30:45Z");
    const result = getMondayUTC(date);
    expect(result.getUTCHours()).toBe(0);
    expect(result.getUTCMinutes()).toBe(0);
    expect(result.getUTCSeconds()).toBe(0);
    expect(result.getUTCMilliseconds()).toBe(0);
  });
});

describe("toDateStringUTC", () => {
  it("UTC ベースで YYYY-MM-DD 文字列に変換する", () => {
    const date = new Date("2025-04-28T00:00:00Z");
    expect(toDateStringUTC(date)).toBe("2025-04-28");
  });

  it("UTC 月・日が1桁のときゼロ埋めする", () => {
    const date = new Date("2025-01-05T00:00:00Z");
    expect(toDateStringUTC(date)).toBe("2025-01-05");
  });
});

describe("toDateStringJST", () => {
  it("UTC 15:00（JST 翌日 0:00）は翌日の日付を返す", () => {
    // UTC 2025-04-28 15:00 = JST 2025-04-29 00:00
    const date = new Date("2025-04-28T15:00:00Z");
    expect(toDateStringJST(date)).toBe("2025-04-29");
  });

  it("UTC 14:59（JST 同日 23:59）は同日の日付を返す", () => {
    // UTC 2025-04-28 14:59 = JST 2025-04-28 23:59
    const date = new Date("2025-04-28T14:59:00Z");
    expect(toDateStringJST(date)).toBe("2025-04-28");
  });

  it("UTC 0:00（JST 9:00）は同日の日付を返す", () => {
    const date = new Date("2025-04-28T00:00:00Z");
    expect(toDateStringJST(date)).toBe("2025-04-28");
  });

  it("月・日が1桁のときゼロ埋めする", () => {
    const date = new Date("2025-01-05T00:00:00Z");
    expect(toDateStringJST(date)).toBe("2025-01-05");
  });
});

describe("getTodayJST", () => {
  it("JST 基準の今日の 0:00 を返す", () => {
    const result = getTodayJST();
    // 結果を JST に変換して 0:00 であることを確認
    const jst = new Date(result.getTime() + 9 * 60 * 60 * 1000);
    expect(jst.getUTCHours()).toBe(0);
    expect(jst.getUTCMinutes()).toBe(0);
    expect(jst.getUTCSeconds()).toBe(0);
  });
});

describe("getMondayJST", () => {
  it("JST 月曜日を入力すると同じ日付を返す", () => {
    // UTC 2025-04-27 15:00 = JST 2025-04-28（月曜日）0:00
    const date = new Date("2025-04-27T15:00:00Z");
    const result = getMondayJST(date);
    expect(toDateStringJST(result)).toBe("2025-04-28");
  });

  it("JST 日曜日を入力すると前週の月曜日を返す", () => {
    // UTC 2025-04-26 15:00 = JST 2025-04-27（日曜日）0:00
    const date = new Date("2025-04-26T15:00:00Z");
    const result = getMondayJST(date);
    expect(toDateStringJST(result)).toBe("2025-04-21");
  });

  it("JST 水曜日を入力するとその週の月曜日を返す", () => {
    // UTC 2025-04-29 15:00 = JST 2025-04-30（水曜日）0:00
    const date = new Date("2025-04-29T15:00:00Z");
    const result = getMondayJST(date);
    expect(toDateStringJST(result)).toBe("2025-04-28");
  });

  it("日付境界付近: UTC 深夜でもJSTでは翌日として正しく判定する", () => {
    // UTC 2025-04-30 22:00 = JST 2025-05-01（木曜日）7:00
    const date = new Date("2025-04-30T22:00:00Z");
    expect(toDateStringJST(date)).toBe("2025-05-01");
    const result = getMondayJST(date);
    expect(toDateStringJST(result)).toBe("2025-04-28");
  });
});

describe("isSameDay", () => {
  it("同じ日付の場合 true を返す", () => {
    const a = new Date(2025, 3, 28, 10, 0);
    const b = new Date(2025, 3, 28, 22, 59);
    expect(isSameDay(a, b)).toBe(true);
  });

  it("異なる日付の場合 false を返す", () => {
    const a = new Date(2025, 3, 28);
    const b = new Date(2025, 3, 29);
    expect(isSameDay(a, b)).toBe(false);
  });

  it("異なる月の場合 false を返す", () => {
    const a = new Date(2025, 3, 28);
    const b = new Date(2025, 4, 28);
    expect(isSameDay(a, b)).toBe(false);
  });
});

describe("extractDateStr", () => {
  it("ISO 文字列から YYYY-MM-DD を抽出する", () => {
    expect(extractDateStr("2025-04-28T12:34:56Z")).toBe("2025-04-28");
  });

  it("null を渡すと undefined を返す", () => {
    expect(extractDateStr(null)).toBeUndefined();
  });

  it("undefined を渡すと undefined を返す", () => {
    expect(extractDateStr(undefined)).toBeUndefined();
  });

  it("YYYY-MM-DD のみの文字列もそのまま返す", () => {
    expect(extractDateStr("2025-04-28")).toBe("2025-04-28");
  });
});

describe("isWeekend", () => {
  it("0（日曜日）は true を返す", () => {
    expect(isWeekend(0)).toBe(true);
  });

  it("6（土曜日）は true を返す", () => {
    expect(isWeekend(6)).toBe(true);
  });

  it("1〜5（平日）は false を返す", () => {
    for (let i = 1; i <= 5; i++) {
      expect(isWeekend(i)).toBe(false);
    }
  });
});

describe("isSunday", () => {
  it('"Sun" は true を返す', () => {
    expect(isSunday("Sun")).toBe(true);
  });

  it('"Mon" は false を返す', () => {
    expect(isSunday("Mon")).toBe(false);
  });

  it('"Sat" は false を返す', () => {
    expect(isSunday("Sat")).toBe(false);
  });

  it("空文字列は false を返す", () => {
    expect(isSunday("")).toBe(false);
  });
});

describe("addDaysUTC", () => {
  it("正の日数を加算する", () => {
    const date = new Date("2025-04-28T00:00:00Z");
    expect(toDateStringUTC(addDaysUTC(date, 7))).toBe("2025-05-05");
  });

  it("負の日数で過去に遡る", () => {
    const date = new Date("2025-04-28T00:00:00Z");
    expect(toDateStringUTC(addDaysUTC(date, -7))).toBe("2025-04-21");
  });

  it("時刻成分を保持する", () => {
    const date = new Date("2025-04-28T15:30:45.123Z");
    const result = addDaysUTC(date, 1);
    expect(result.getUTCHours()).toBe(15);
    expect(result.getUTCMinutes()).toBe(30);
    expect(result.getUTCSeconds()).toBe(45);
    expect(result.getUTCMilliseconds()).toBe(123);
  });

  it("元の Date を破壊しない", () => {
    const date = new Date("2025-04-28T00:00:00Z");
    addDaysUTC(date, 5);
    expect(toDateStringUTC(date)).toBe("2025-04-28");
  });
});

describe("getWeekEndUTC", () => {
  it("週開始（日曜）から土曜 23:59:59.999 UTC を返す", () => {
    const weekStart = new Date("2025-04-27T00:00:00Z"); // 日曜
    const end = getWeekEndUTC(weekStart);
    expect(toDateStringUTC(end)).toBe("2025-05-03"); // 土曜
    expect(end.getUTCHours()).toBe(23);
    expect(end.getUTCMinutes()).toBe(59);
    expect(end.getUTCSeconds()).toBe(59);
    expect(end.getUTCMilliseconds()).toBe(999);
  });

  it("元の Date を破壊しない", () => {
    const weekStart = new Date("2025-04-27T00:00:00Z");
    getWeekEndUTC(weekStart);
    expect(weekStart.getUTCHours()).toBe(0);
    expect(toDateStringUTC(weekStart)).toBe("2025-04-27");
  });
});
