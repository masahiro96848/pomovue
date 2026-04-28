"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

import type { DashboardTask } from "../../types/dashboard";

export async function fetchDashboardTasks(
  weekStart: string,
  weekEnd: string,
  today: string,
): Promise<DashboardTask[]> {
  const params = new URLSearchParams({ weekStart, weekEnd, today });
  const response = await fetch(`${API_ROUTES.dashboard.tasks}?${params}`);

  if (!response.ok) {
    await throwApiError(response, "ダッシュボードタスクの取得に失敗しました");
  }

  const json = (await response.json()) as { data: DashboardTask[] };
  return json.data;
}

export function useGetDashboardTasks(weekStart: string, weekEnd: string, today: string) {
  const fetcher = useCallback(async (): Promise<DashboardTask[]> => {
    return fetchDashboardTasks(weekStart, weekEnd, today);
  }, [weekStart, weekEnd, today]);

  return useQuery<DashboardTask[]>({
    fetcher,
    initialData: [],
    deps: [weekStart, weekEnd, today],
  });
}
