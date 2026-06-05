import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type PomodoroScheduleCreate = components["schemas"]["PomodoroScheduleCreate"];

// ポモ開始時にバックグラウンド Push 用の通知スケジュールを作成する。
// サーバ側は未通知スケジュールを置き換える（1 ユーザー 1 件）。
export const createPomodoroSchedule = async (input: PomodoroScheduleCreate): Promise<void> => {
  const { error } = await apiClient.POST("/api/pomodoro-schedules", { body: input });
  if (error) throwApiError(error, "ポモドーロ通知スケジュールの作成に失敗しました");
};

// 中断・リセット時に本人の未通知スケジュールを全削除する（存在しなくても成功）。
export const deletePomodoroSchedules = async (): Promise<void> => {
  const { error } = await apiClient.DELETE("/api/pomodoro-schedules");
  if (error) throwApiError(error, "ポモドーロ通知スケジュールの削除に失敗しました");
};
