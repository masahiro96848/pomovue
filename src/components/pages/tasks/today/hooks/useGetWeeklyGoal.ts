import { useQuery } from "@tanstack/react-query";

import { insightKeys } from "@/components/pages/insights/shared/queryKeys";

import { fetchWeeklyGoal } from "../api/weeklyGoal";

// queryKey は insights 画面の insightKeys を共有し、キャッシュを一本化する（queryKey 定数は画面間 import の例外）。
export const useGetWeeklyGoal = () =>
  useQuery({ queryKey: insightKeys.weeklyGoal(), queryFn: fetchWeeklyGoal });
