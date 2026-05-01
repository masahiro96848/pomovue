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
