"use client";

import { useCallback } from "react";

import { NOTIFICATION_CONFIG } from "../../constants/notification";
import { cancelSwNotification, scheduleSwNotification } from "../../lib/sw-notification";
import { useNotificationSettings } from "../useNotificationSettings";

import type { NotificationType } from "../../constants/notification";

// ────────────────────────────────────────
// usePomodoroNotification
//
// タイマー完了時の通知発火を担当する。
//
// - Service Worker 対応ブラウザ: SW 経由で showNotification()
//   → バックグラウンドタブ・フルスクリーンでも通知が届く
// - SW 未対応ブラウザ: フォールバックで new Notification()
// - Audio API: 完了サウンド再生（/sounds/complete.wav）
// - useNotificationSettings の設定に従い、各通知の ON/OFF を制御
// ────────────────────────────────────────

type UsePomodoroNotificationReturn = {
  fireNotification: (type: NotificationType) => void;
  scheduleNotification: (type: NotificationType, delayMs: number) => void;
  cancelScheduledNotification: () => void;
};

// ── デスクトップ通知が利用可能かを判定 ──
const isDesktopNotificationPermitted = (notificationEnabled: boolean): boolean => {
  if (!notificationEnabled) return false;
  if (typeof Notification === "undefined") return false;
  return Notification.permission === "granted";
};

export const usePomodoroNotification = (): UsePomodoroNotificationReturn => {
  const { notificationEnabled, soundEnabled } = useNotificationSettings();

  // 即時通知（タイマーゼロ到達時に呼ばれる）
  const fireNotification = useCallback(
    (type: NotificationType) => {
      const config = NOTIFICATION_CONFIG[type];

      if (isDesktopNotificationPermitted(notificationEnabled)) {
        // SW 経由で通知を試み、失敗時はフォールバック
        const isHandledByServiceWorker = scheduleSwNotification(config.title, config.body, 0);
        if (!isHandledByServiceWorker) {
          const notification = new Notification(config.title, {
            body: config.body,
            icon: "/images/icon.svg",
          });
          notification.onclick = () => {
            window.focus();
            notification.close();
          };
        }
      }

      if (soundEnabled) {
        const audio = new Audio("/sounds/complete.wav");
        audio.play().catch(() => {
          // Autoplay制限でブロックされた場合は無視
        });
      }
    },
    [notificationEnabled, soundEnabled],
  );

  // 予約通知（タイマー開始時に呼ばれる）
  const scheduleNotification = useCallback(
    (type: NotificationType, delayMs: number) => {
      if (!isDesktopNotificationPermitted(notificationEnabled)) return;

      const config = NOTIFICATION_CONFIG[type];
      scheduleSwNotification(config.title, config.body, delayMs);
    },
    [notificationEnabled],
  );

  // 予約キャンセル（タイマー停止・一時停止・リセット時に呼ばれる）
  const cancelScheduledNotification = useCallback(() => {
    cancelSwNotification();
  }, []);

  return { fireNotification, scheduleNotification, cancelScheduledNotification };
};
