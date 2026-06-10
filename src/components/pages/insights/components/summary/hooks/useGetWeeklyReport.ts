import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { insightKeys } from "@/components/pages/insights/shared/queryKeys";

import { fetchWeeklyReport } from "../api/insights";

// 週次バケット集計は範囲が広いと重い。期間切替の度の再集計を避けるため 5 分キャッシュ。
const WEEKLY_REPORT_STALE_TIME_MS = 5 * 60_000;

export const useGetWeeklyReport = (range: { from: string; to: string }) =>
  useQuery({
    queryKey: insightKeys.weeklyReport(range),
    queryFn: () => fetchWeeklyReport(range.from, range.to),
    staleTime: WEEKLY_REPORT_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });
