import * as Sentry from "@sentry/nextjs";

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
 * @param taskId
 * @param notifyAt
 * @param sessionStart セッション開始時刻（ISO 8601）
 * @param fcmTokenId 通知先デバイスの FCM トークン ID（null の場合は全デバイスに送信）
 */
export const createPomodoroSchedule = async (
  taskId: string,
  notifyAt: string,
  sessionStart: string,
  fcmTokenId: string | null = null,
): Promise<boolean> => {
  try {
    const response = await fetch(API_ROUTES.pomodoroSchedules.root, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId, notifyAt, sessionStart, fcmTokenId }),
    });
    return response.ok;
  } catch (error) {
    Sentry.captureException(error);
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
  } catch (error) {
    Sentry.captureException(error);
    return false;
  }
};
