"use client";

import { useCallback } from "react";

import { NOTIFICATION_CONFIG } from "../../constants/notification";
import { showSwNotification } from "../../lib/sw-notification";
import { useNotificationSettings } from "../useNotificationSettings";

import type { NotificationType } from "../../constants/notification";

// ────────────────────────────────────────
// usePomodoroNotification — タイマー完了時の即時通知を担当する
//
// タイマーゼロ到達時に fireNotification() で通知を発火する。
// バックグラウンド・スマホスリープ時の通知は FCM Push（経路B）が担当するため、
// このフックは タブがアクティブな場合の即時通知のみ を扱う。
//
// 通知の優先順位:
//   1. Service Worker 経由: SW の showNotification()（バックグラウンドタブでも表示可能）
//   2. フォールバック: new Notification()（SW 未対応ブラウザ用）
//   3. サウンド: Audio API で完了サウンド再生（/sounds/complete.wav）
// ────────────────────────────────────────

type UsePomodoroNotificationReturn = {
  fireNotification: (type: NotificationType) => void;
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
        const isHandledByServiceWorker = showSwNotification(config.title, config.body);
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

  return { fireNotification };
};
