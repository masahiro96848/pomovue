import { toDateString } from "@shared/lib/date";

export type ReportPeriod = "4w" | "3m" | "year" | "all";

export const REPORT_PERIODS: { value: ReportPeriod; label: string }[] = [
  { value: "4w", label: "直近4週" },
  { value: "3m", label: "3ヶ月" },
  { value: "year", label: "今年" },
  { value: "all", label: "全期間" },
];

// 「全期間」の遡及上限（API の最大 106 週ガードに収まる 104 週 = 728 日）
const ALL_PERIOD_LOOKBACK_DAYS = 727;

const DAY_MS = 86_400_000;

const daysAgo = (today: Date, days: number): string =>
  toDateString(new Date(today.getTime() - days * DAY_MS));

/** 期間フィルタ値を weekly-report API の from/to（ローカル日付文字列）へ変換する */
export const getPeriodRange = (period: ReportPeriod, today: Date): { from: string; to: string } => {
  const to = toDateString(today);
  if (period === "4w") return { from: daysAgo(today, 27), to };
  if (period === "3m") return { from: daysAgo(today, 90), to };
  if (period === "year") return { from: `${to.slice(0, 4)}-01-01`, to };
  return { from: daysAgo(today, ALL_PERIOD_LOOKBACK_DAYS), to };
};
