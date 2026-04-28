"use client";

import { useCallback, useEffect, useState } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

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
  const [data, setData] = useState<DashboardTask[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [version, setVersion] = useState<number>(0);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const tasks = await fetchDashboardTasks(weekStart, weekEnd, today);
        if (!cancelled) setData(tasks);
      } catch {
        if (!cancelled) setData([]);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [version, weekStart, weekEnd, today]);

  return { data, isLoading, refetch };
}
