"use client";

import { useCallback } from "react";

import { NOTIFICATION_CONFIG } from "../../constants/notification";
import { useNotificationSettings } from "../useNotificationSettings";

import type { NotificationType } from "../../constants/notification";

// ────────────────────────────────────────
// usePomodoroNotification
//
// タイマー完了時の通知発火を担当する。
//
// - Notification API: デスクトップ通知（クリックでウィンドウにフォーカス）
// - Audio API: 完了サウンド再生（/sounds/complete.wav）
// - useNotificationSettings の設定に従い、各通知の ON/OFF を制御
// ────────────────────────────────────────

export const usePomodoroNotification = (): {
  fireNotification: (type: NotificationType) => void;
} => {
  const { notificationEnabled, soundEnabled } = useNotificationSettings();

  const fireNotification = useCallback(
    (type: NotificationType) => {
      const config = NOTIFICATION_CONFIG[type];

      if (
        notificationEnabled &&
        typeof Notification !== "undefined" &&
        Notification.permission === "granted"
      ) {
        const notification = new Notification(config.title, {
          body: config.body,
          icon: "/images/icon.svg",
        });
        notification.onclick = () => {
          window.focus();
          notification.close();
        };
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
