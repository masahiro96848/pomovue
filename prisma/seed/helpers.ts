/** 指定日の JST 00:00 を返す */
export function jstDate(y: number, m: number, d: number): Date {
  return new Date(
    `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}T00:00:00+09:00`,
  );
}

/** 指定日時の JST を返す */
export function jst(y: number, m: number, d: number, h: number, min = 0): Date {
  return new Date(
    `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}T${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}:00+09:00`,
  );
}

/** min〜max のランダム整数 */
export function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** 配列からランダムに1つ選ぶ */
export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

/** 今日の JST 日付文字列 (YYYY-MM-DD) */
export function todayStr(): string {
  const now = new Date();
  const jstNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return jstNow.toISOString().slice(0, 10);
}

/** N日前の日付を返す */
export function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

/** 今日の JST 日付を取得 */
export function todayJST(): Date {
  const now = new Date();
  const jstNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  jstNow.setUTCHours(0, 0, 0, 0);
  return jstNow;
}

/** 指定日を含む週の日曜日（UTC 00:00）を返す */
export function getSundayOfWeek(date: Date): Date {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/** N週前の日曜日を返す */
export function weeksAgoSunday(n: number): Date {
  const today = todayJST();
  const sunday = getSundayOfWeek(today);
  sunday.setUTCDate(sunday.getUTCDate() - n * 7);
  return sunday;
}

/** Date に指定時間を加えた JST の Date を返す */
export function addHours(date: Date, hours: number, minutes = 0): Date {
  return new Date(date.getTime() + (hours + 9) * 60 * 60 * 1000 + minutes * 60 * 1000);
}

/** 今日 (JST) + offset 日の年月日を返す */
export function dateOffsetFromTodayJST(offset: number): {
  year: number;
  month: number;
  day: number;
} {
  const today = todayJST();
  today.setUTCDate(today.getUTCDate() + offset);
  return {
    year: today.getUTCFullYear(),
    month: today.getUTCMonth() + 1,
    day: today.getUTCDate(),
  };
}

/** ScheduleHint から scheduledDate / scheduledStartTime / scheduledEndTime / estimatedPomodoros を組み立てる */
export function buildScheduledFields(hint: {
  dayOffset: number;
  startHour: number;
  startMin?: number;
  durationMinutes: number;
}): {
  scheduledDate: Date;
  scheduledStartTime: Date;
  scheduledEndTime: Date;
  estimatedPomodoros: number;
} {
  const { year, month, day } = dateOffsetFromTodayJST(hint.dayOffset);
  const startMin = hint.startMin ?? 0;
  const start = jst(year, month, day, hint.startHour, startMin);
  const end = new Date(start.getTime() + hint.durationMinutes * 60 * 1000);
  return {
    scheduledDate: jstDate(year, month, day),
    scheduledStartTime: start,
    scheduledEndTime: end,
    estimatedPomodoros: Math.max(1, Math.ceil(hint.durationMinutes / 30)),
  };
}
