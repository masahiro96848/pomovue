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

export async function fetchTodayPomodoroStats(today: string): Promise<TodayPomodoroStats> {
  const params = new URLSearchParams({
    date: today,
    completed: "true",
    sessionType: "pomodoro",
  });
  const response = await fetch(`${API_ROUTES.timeEntries.list}?${params}`);

  if (!response.ok) {
    await throwApiError(response, "ポモドーロ統計の取得に失敗しました");
  }

  const json = (await response.json()) as { data: TimeEntry[] };
  const entries = json.data;

  return {
    completedCount: entries.length,
    totalMinutes: entries.reduce((sum, e) => sum + e.durationMinutes, 0),
  };
}
