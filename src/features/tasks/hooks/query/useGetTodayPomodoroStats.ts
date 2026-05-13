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

export type TodayPomodoroStats = {
  completedCount: number;
  totalMinutes: number;
};

const INITIAL_STATS: TodayPomodoroStats = { completedCount: 0, totalMinutes: 0 };

export const fetchTodayPomodoroStats = async (today: string): Promise<TodayPomodoroStats> => {
  const params = new URLSearchParams({
    date: today,
    sessionType: "pomodoro",
    tzOffset: String(new Date().getTimezoneOffset()),
  });
  const response = await fetch(`${API_ROUTES.timeEntries.list}?${params}`);

  if (!response.ok) {
    await throwApiError(response, "ポモドーロ統計の取得に失敗しました");
  }

  const json = (await response.json()) as { data: { items: TimeEntry[] } };
  const entries = json.data.items;

  return {
    completedCount: entries.filter((e) => e.completed).length,
    totalMinutes: entries.reduce((sum, e) => sum + e.durationMinutes, 0),
  };
};

export const useGetTodayPomodoroStats = (today: string) => {
  const fetcher = useCallback(async (): Promise<TodayPomodoroStats> => {
    return fetchTodayPomodoroStats(today);
  }, [today]);

  return useQuery<TodayPomodoroStats>({ fetcher, initialData: INITIAL_STATS, deps: [today] });
};
