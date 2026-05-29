import { addDaysUTC, toDateStringUTC } from "@lib/time-window";

export type Navigation = {
  prevWeekStart: string | null;
  nextWeekStart: string | null;
};

type BuildNavigationParams = {
  /** ユーザーの最古ポモドーロが属する週の開始日（Sunday UTC） */
  oldestWeekStart: Date;
  /** 今週の開始日（Sunday UTC） */
  currentWeekStart: Date;
  /** 表示対象の週開始日（Sunday UTC） */
  targetWeekStart: Date;
};

/**
 * 週次レビューのナビゲーション（前週 / 次週リンク）を計算する純粋関数。
 *
 * - 前週: oldestWeekStart 以前には遡れない
 * - 次週: 今週は未完結なので、今週を含む / 未来は除外
 */
export const buildNavigation = (params: BuildNavigationParams): Navigation => {
  const { oldestWeekStart, currentWeekStart, targetWeekStart } = params;
  const prevWeekStart = addDaysUTC(targetWeekStart, -7);
  const nextWeekStart = addDaysUTC(targetWeekStart, 7);

  const hasPrev = prevWeekStart.getTime() >= oldestWeekStart.getTime();
  const hasNext = nextWeekStart.getTime() < currentWeekStart.getTime();

  return {
    prevWeekStart: hasPrev ? toDateStringUTC(prevWeekStart) : null,
    nextWeekStart: hasNext ? toDateStringUTC(nextWeekStart) : null,
  };
};
