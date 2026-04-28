"use client";

import { useCallback, useEffect, useState } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

type TimeEntry = {
  id: string;
  durationMinutes: number;
  completed: boolean;
  sessionType: string;
};

export type TodayPomodoroStats = {
  completedCount: number;
  totalMinutes: number;
};

async function fetchTodayPomodoroStats(today: string): Promise<TodayPomodoroStats> {
  const params = new URLSearchParams({
    date: today,
    completed: "true",
    sessionType: "pomodoro",
  });
  const response = await fetch(`${API_ROUTES.timeEntries.list}?${params}`);

  if (!response.ok) {
    await throwApiError(response, "ポモドーロ統計の取得に失敗しました");
  }

  const json = (await response.json()) as { data: { items: TimeEntry[] } };
  const entries = json.data.items;

  return {
    completedCount: entries.length,
    totalMinutes: entries.reduce((sum, e) => sum + e.durationMinutes, 0),
  };
}

export function useGetTodayPomodoroStats(today: string) {
  const [data, setData] = useState<TodayPomodoroStats>({ completedCount: 0, totalMinutes: 0 });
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
        const stats = await fetchTodayPomodoroStats(today);
        if (!cancelled) setData(stats);
      } catch {
        if (!cancelled) setData({ completedCount: 0, totalMinutes: 0 });
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [version, today]);

  return { data, isLoading, refetch };
}
