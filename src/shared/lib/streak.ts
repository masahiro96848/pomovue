/** Date → "YYYY-MM-DD"（UTC 文字列。JST 日付として扱う前提） */
const toUtcDateStr = (d: Date): string => d.toISOString().slice(0, 10);

export type StreakResult = {
  currentStreak: number;
  longestStreak: number;
};

/**
 * JST 日付文字列の配列から currentStreak と longestStreak を計算する。
 *
 * @param activeDays 重複なしの "YYYY-MM-DD" (JST) 配列
 * @param todayJSTStr JST の今日の "YYYY-MM-DD"
 */
export const calculateStreaks = (activeDays: string[], todayJSTStr: string): StreakResult => {
  if (activeDays.length === 0) return { currentStreak: 0, longestStreak: 0 };

  const daySet = new Set(activeDays);

  // currentStreak: 今日から遡って連続実施日数（今日がなければ昨日から）
  let currentStreak = 0;
  const check = new Date(todayJSTStr);
  if (!daySet.has(toUtcDateStr(check))) {
    check.setUTCDate(check.getUTCDate() - 1);
  }
  while (daySet.has(toUtcDateStr(check))) {
    currentStreak += 1;
    check.setUTCDate(check.getUTCDate() - 1);
  }

  // longestStreak: 連続日数の最大
  const sorted = [...activeDays].sort();
  let streak = 1;
  let longestStreak = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = new Date(sorted[i - 1]!);
    const curr = new Date(sorted[i]!);
    if (curr.getTime() - prev.getTime() === 86400000) {
      streak += 1;
    } else {
      if (streak > longestStreak) longestStreak = streak;
      streak = 1;
    }
  }
  if (streak > longestStreak) longestStreak = streak;

  return { currentStreak, longestStreak };
};
