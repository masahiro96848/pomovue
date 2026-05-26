import type { DurationKey } from "@external/dto/onboarding/onboarding.dto";

const DURATION_MONTHS: Record<Exclude<DurationKey, "none">, number> = {
  "1m": 1,
  "3m": 3,
  "6m": 6,
  "1y": 12,
};

/**
 * 期間キーから Goal.endDate を計算する。
 * "none" or null/undefined の場合は null を返す（Goal.endDate は nullable）。
 */
export const computeEndDate = (
  startDate: Date,
  duration: DurationKey | null | undefined,
): Date | null => {
  if (!duration || duration === "none") return null;
  const months = DURATION_MONTHS[duration];
  const end = new Date(startDate);
  end.setMonth(end.getMonth() + months);
  return end;
};
