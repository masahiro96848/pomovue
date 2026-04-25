import { API_ROUTES } from "@constants/api-routes";

type TimeEntry = {
  id: string;
  durationMinutes: number;
  completed: boolean;
  sessionType: string;
};

type ApiErrorResponse = {
  error: { code: string; message: string };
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
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
  }

  const json = (await response.json()) as { data: TimeEntry[] };
  const entries = json.data;

  return {
    completedCount: entries.length,
    totalMinutes: entries.reduce((sum, e) => sum + e.durationMinutes, 0),
  };
}
