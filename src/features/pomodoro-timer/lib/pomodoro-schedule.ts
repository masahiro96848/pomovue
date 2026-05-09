import { API_ROUTES } from "@constants/api-routes";

// ────────────────────────────────────────
// Pomodoro Schedule API ヘルパー
//
// タイマー開始時にサーバーへ通知予約を登録し、
// 停止時にキャンセルする。
// pg_cron が notifyAt を過ぎたレコードを検出して
// Push 通知を送信する。
// ────────────────────────────────────────

/**
 * サーバーに通知スケジュールを登録する。
 */
export const createPomodoroSchedule = async (
  taskId: string,
  notifyAt: string,
): Promise<boolean> => {
  try {
    const response = await fetch(API_ROUTES.pomodoroSchedules.root, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId, notifyAt }),
    });
    return response.ok;
  } catch {
    return false;
  }
};

/**
 * サーバーの未通知スケジュールを削除する。
 */
export const deletePomodoroSchedule = async (): Promise<boolean> => {
  try {
    const response = await fetch(API_ROUTES.pomodoroSchedules.root, {
      method: "DELETE",
    });
    return response.ok;
  } catch {
    return false;
  }
};
