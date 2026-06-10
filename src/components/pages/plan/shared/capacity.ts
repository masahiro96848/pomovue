import { addDaysToDateString } from "./date";

// 1 日に充てられる pomo 予算（容量）。v1 は固定値（平日 4 / 週末 6）。
// 表示と過積載警告にのみ使い、配置はブロックしない（自己判断の補助）。
const WEEKDAY_CAPACITY = 4;
const WEEKEND_CAPACITY = 6;

/** "YYYY-MM-DD" の容量（平日 4 / 週末 6） */
export const getDayCapacity = (dateStr: string): number => {
  const day = new Date(`${dateStr}T00:00:00`).getDay();
  return day === 0 || day === 6 ? WEEKEND_CAPACITY : WEEKDAY_CAPACITY;
};

/** 月曜の "YYYY-MM-DD" から、その週の 7 日（月〜日）を返す */
export const getWeekDates = (mondayStr: string): string[] =>
  Array.from({ length: 7 }, (_, i) => addDaysToDateString(mondayStr, i));
