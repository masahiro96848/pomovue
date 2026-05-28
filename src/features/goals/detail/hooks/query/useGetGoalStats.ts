"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

import type { GoalDetailStats } from "../../types/goal-stats";

const INITIAL: GoalDetailStats = {
  cumulativePomodoroCount: 0,
  cumulativeWorkMinutes: 0,
  weeklyPomodoroCount: 0,
  todoTaskCount: 0,
  doneTaskCount: 0,
  weeklyTrend: [],
};

export const useGetGoalStats = (id: string) => {
  const fetcher = useCallback(async (): Promise<GoalDetailStats> => {
    const response = await fetch(API_ROUTES.goals.stats(id));
    if (!response.ok) await throwApiError(response, "ゴール統計の取得に失敗しました");
    const json = (await response.json()) as { data: GoalDetailStats };
    return json.data;
  }, [id]);

  return useQuery<GoalDetailStats>({ fetcher, initialData: INITIAL, deps: [id] });
};
