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

export async function fetchWeeklyPomodoroStats(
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

  const json = (await response.json()) as { data: TimeEntry[] };
  const entries = json.data;

  return {
    completedCount: entries.length,
    totalMinutes: entries.reduce((sum, e) => sum + e.durationMinutes, 0),
  };
}
