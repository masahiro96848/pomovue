"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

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

const INITIAL_STATS: WeeklyPomodoroStats = { completedCount: 0, totalMinutes: 0 };

const fetchWeeklyPomodoroStats = async (
  startDate: string,
  endDate: string,
): Promise<WeeklyPomodoroStats> => {
  const params = new URLSearchParams({
    startDate,
    endDate,
    completed: "true",
    sessionType: "pomodoro",
    tzOffset: String(new Date().getTimezoneOffset()),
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
};

export const useGetWeeklyPomodoroStats = (startDate: string, endDate: string) => {
  const fetcher = useCallback(async (): Promise<WeeklyPomodoroStats> => {
    return fetchWeeklyPomodoroStats(startDate, endDate);
  }, [startDate, endDate]);

  return useQuery<WeeklyPomodoroStats>({
    fetcher,
    initialData: INITIAL_STATS,
    deps: [startDate, endDate],
  });
};
