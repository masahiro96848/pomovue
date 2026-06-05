import { useCallback } from "react";

import { registerPushSubscription } from "@shared/lib/push-subscription";

import { createPomodoroSchedule, deletePomodoroSchedules } from "../../api/pomodoroSchedules";
import { useNotificationSettings } from "../useNotificationSettings";

// ────────────────────────────────────────
// usePomodoroSchedule — バックグラウンド Push 用の通知スケジュールを管理する
//
// ポモ開始/再開時にセッション終了時刻を登録し、中断/リセット時に削除する。
// 実際の Push 送信は Worker の Cron が pomodoro_schedules を見て行う。
//
// 送信先は「ポモを開始したこの端末」のみ。開始時に registerPushSubscription を呼んで
// 現在の端末トークンを upsert し、その DB ID（fcmTokenId）をスケジュールに紐付ける。
// 毎回取得するためトークン更新時も最新 ID になり、stale を避けられる。
//
// すべて best-effort（fire-and-forget）。スケジュール API の失敗は
// タイマーの動作に影響させない。通知が無効な場合は API を呼ばない。
// ────────────────────────────────────────

type UsePomodoroScheduleReturn = {
  scheduleSessionEnd: (taskId: string, sessionStart: string, notifyAt: string) => void;
  clearSchedule: () => void;
};

// 通知が有効かつブラウザ権限が granted のときだけ Push スケジュールを扱う。
const isPushSchedulable = (notificationEnabled: boolean): boolean => {
  if (!notificationEnabled) return false;
  if (typeof Notification === "undefined") return false;
  return Notification.permission === "granted";
};

export const usePomodoroSchedule = (): UsePomodoroScheduleReturn => {
  const { notificationEnabled } = useNotificationSettings();

  const scheduleSessionEnd = useCallback(
    (taskId: string, sessionStart: string, notifyAt: string) => {
      if (!isPushSchedulable(notificationEnabled)) return;
      void (async () => {
        // この端末のトークンを upsert し、その DB ID をスケジュールに紐付ける。
        const fcmTokenId = await registerPushSubscription();
        if (!fcmTokenId) return; // 端末トークンが取れなければ送信できないので登録しない
        await createPomodoroSchedule({ taskId, sessionStart, notifyAt, fcmTokenId });
      })().catch(() => {
        // best-effort: 失敗してもタイマーは継続する
      });
    },
    [notificationEnabled],
  );

  const clearSchedule = useCallback(() => {
    if (!isPushSchedulable(notificationEnabled)) return;
    void deletePomodoroSchedules().catch(() => {
      // best-effort: 失敗しても無視する
    });
  }, [notificationEnabled]);

  return { scheduleSessionEnd, clearSchedule };
};
