/**
 * API 側で使う週・日付計算ヘルパー。
 *
 * 既存の汎用関数（`getSundayUTC`, `toDateStringUTC`）は `@shared/lib/date` から
 * 再 export して単一の import 元にする。API 固有の派生関数のみここで提供する。
 */

export { getSundayUTC, toDateStringUTC } from "@shared/lib/date";

/**
 * 週の終了境界を返す。
 * 週の開始日（Sunday UTC）から土曜 23:59:59.999 UTC を返す。
 * DB クエリの BETWEEN 条件に使う。
 */
export const getWeekEndUTC = (weekStart: Date): Date => {
  const end = new Date(weekStart);
  end.setUTCDate(end.getUTCDate() + 6);
  end.setUTCHours(23, 59, 59, 999);
  return end;
};

/**
 * 指定日数を加算した Date を返す（UTC、時刻成分は保持）。
 * 負の値で過去にも遡れる。
 */
export const addDaysUTC = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
};
