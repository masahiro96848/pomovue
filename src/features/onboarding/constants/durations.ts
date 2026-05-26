/** オンボーディング Step 3 のゴール期間プリセットキー */
export const DURATION_KEYS = ["1m", "3m", "6m", "1y", "none"] as const;

export type DurationKey = (typeof DURATION_KEYS)[number];

export type DurationOption = {
  key: DurationKey;
  label: string;
  months: number | null;
};

/** Step 3 の期間チップ一覧（表示順）*/
export const DURATION_OPTIONS: readonly DurationOption[] = [
  { key: "1m", label: "1ヶ月", months: 1 },
  { key: "3m", label: "3ヶ月", months: 3 },
  { key: "6m", label: "半年", months: 6 },
  { key: "1y", label: "1年", months: 12 },
  { key: "none", label: "決めない", months: null },
] as const;

/**
 * 期間キーから Goal.endDate を計算する。
 * "none" or null/undefined の場合は null を返す（Goal.endDate は nullable）。
 */
export const computeEndDate = (
  startDate: Date,
  duration: DurationKey | null | undefined,
): Date | null => {
  if (!duration || duration === "none") return null;
  const option = DURATION_OPTIONS.find((opt) => opt.key === duration);
  if (!option?.months) return null;
  const end = new Date(startDate);
  end.setMonth(end.getMonth() + option.months);
  return end;
};
