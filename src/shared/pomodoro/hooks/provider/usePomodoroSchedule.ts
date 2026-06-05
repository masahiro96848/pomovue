import { useCallback } from "react";

import { createPomodoroSchedule, deletePomodoroSchedules } from "../../api/pomodoroSchedules";
import { useNotificationSettings } from "../useNotificationSettings";

// ────────────────────────────────────────
// usePomodoroSchedule — バックグラウンド Push 用の通知スケジュールを管理する
//
// ポモ開始/再開時にセッション終了時刻を登録し、中断/リセット時に削除する。
// 実際の Push 送信は Worker の Cron が pomodoro_schedules を見て行う。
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
      void createPomodoroSchedule({ taskId, sessionStart, notifyAt }).catch(() => {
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
