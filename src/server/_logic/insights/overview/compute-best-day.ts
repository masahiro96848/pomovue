import type { DayCount } from "./fetch-daily-pomodoro-stats";

export type BestDay = {
  date: string; // "YYYY-MM-DD" (JST)
  count: number;
};

/**
 * 日別カウントから「最も多くポモドーロを完了した日」を返す。
 *
 * - 同点の場合、入力順で最初に見つかった日を採用
 * - 入力が空の場合は null
 */
export const computeBestDay = (dayCounts: DayCount[]): BestDay | null => {
  let best: BestDay | null = null;
  for (const dc of dayCounts) {
    if (!best || dc.count > best.count) {
      best = { date: dc.day, count: dc.count };
    }
  }
  return best;
};
