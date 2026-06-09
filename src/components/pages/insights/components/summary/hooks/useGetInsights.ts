import { useQuery } from "@tanstack/react-query";

import { insightKeys } from "@/components/pages/insights/shared/queryKeys";

import { fetchInsights } from "../api/insights";

// Insights サマリーは日次粒度の履歴集計（全期間フルスキャン）で、分単位の鮮度は不要。
// 既定の 60 秒 staleTime だとタブ復帰のたびに重い再集計が走るため 5 分に延ばし、DB 読み取りを抑える。
const INSIGHTS_STALE_TIME_MS = 5 * 60_000;

export const useGetInsights = () =>
  useQuery({
    queryKey: insightKeys.summary(),
    queryFn: fetchInsights,
    staleTime: INSIGHTS_STALE_TIME_MS,
  });
