"use client";

import { useNotificationSettings } from "@features/pomodoro-timer/hooks/useNotificationSettings";

import { NotificationsPresenter } from "./NotificationsPresenter";

export const NotificationsContainer = () => {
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
};
