"use client";

import { useNotificationSettings } from "@features/pomodoroTimer/hooks/useNotificationSettings";

import { NotificationsPresenter } from "./NotificationsPresenter";

export function NotificationsContainer() {
  const {
    notificationEnabled,
    soundEnabled,
    browserPermission,
    setNotificationEnabled,
    setSoundEnabled,
  } = useNotificationSettings();

  return (
    <NotificationsPresenter
      notificationEnabled={notificationEnabled}
      soundEnabled={soundEnabled}
      browserPermission={browserPermission}
      onToggleNotification={setNotificationEnabled}
      onToggleSound={setSoundEnabled}
    />
  );
}
