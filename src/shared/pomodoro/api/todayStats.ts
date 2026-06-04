import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

export type TodayPomodoroStats = {
  completedCount: number;
  totalMinutes: number;
};

// その日のローカル 0:00〜23:59:59.999 を ISO 文字列の範囲として返す。
const localDayRange = (base: Date): { from: string; to: string } => {
  const start = new Date(base);
  start.setHours(0, 0, 0, 0);
  const end = new Date(base);
  end.setHours(23, 59, 59, 999);
  return { from: start.toISOString(), to: end.toISOString() };
};

// 今日の pomodoro エントリから完了数・合計時間を集計する。
export const fetchTodayPomodoroStats = async (): Promise<TodayPomodoroStats> => {
  const { from, to } = localDayRange(new Date());
  const { data, error } = await apiClient.GET("/api/time-entries", {
    params: { query: { sessionType: "pomodoro", from, to } },
  });
  if (error) throwApiError(error, "ポモドーロ統計の取得に失敗しました");
  if (!data) throw new Error("ポモドーロ統計の取得に失敗しました");

  const entries = data.data;
  return {
    completedCount: entries.filter((e) => e.completed).length,
    totalMinutes: entries.reduce((sum, e) => sum + e.durationMinutes, 0),
  };
};
