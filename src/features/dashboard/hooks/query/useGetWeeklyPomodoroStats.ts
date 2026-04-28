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

export type WeeklyPomodoroStats = {
  completedCount: number;
  totalMinutes: number;
};

async function fetchWeeklyPomodoroStats(
  startDate: string,
  endDate: string,
): Promise<WeeklyPomodoroStats> {
  const params = new URLSearchParams({
    startDate,
    endDate,
    completed: "true",
    sessionType: "pomodoro",
  });
  const response = await fetch(`${API_ROUTES.timeEntries.list}?${params}`);

  if (!response.ok) {
    await throwApiError(response, "週間ポモドーロ統計の取得に失敗しました");
  }

  const json = (await response.json()) as { data: { items: TimeEntry[] } };
  const entries = json.data.items;

  return {
    completedCount: entries.length,
    totalMinutes: entries.reduce((sum, e) => sum + e.durationMinutes, 0),
  };
}

export function useGetWeeklyPomodoroStats(startDate: string, endDate: string) {
  const [data, setData] = useState<WeeklyPomodoroStats>({ completedCount: 0, totalMinutes: 0 });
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
        const stats = await fetchWeeklyPomodoroStats(startDate, endDate);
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
  }, [version, startDate, endDate]);

  return { data, isLoading, refetch };
}
