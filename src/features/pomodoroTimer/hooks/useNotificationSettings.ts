"use client";

import { useCallback, useState } from "react";

const STORAGE_KEY_NOTIFICATION = "pomovue:notification:enabled";
const STORAGE_KEY_SOUND = "pomovue:notification:sound";

type NotificationSettings = {
  notificationEnabled: boolean;
  soundEnabled: boolean;
  browserPermission: NotificationPermission | "unsupported";
  setNotificationEnabled: (enabled: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  requestPermission: () => Promise<void>;
};

const readBoolean = (key: string, defaultValue: boolean): boolean => {
  if (typeof window === "undefined") return defaultValue;
  const stored = localStorage.getItem(key);
  if (stored === null) return defaultValue;
  return stored === "true";
};

const getBrowserPermission = (): NotificationPermission | "unsupported" => {
  if (typeof window === "undefined" || typeof Notification === "undefined") return "unsupported";
  return Notification.permission;
};

export const useNotificationSettings = (): NotificationSettings => {
  const [notificationEnabled, setNotificationEnabledState] = useState<boolean>(() =>
    readBoolean(STORAGE_KEY_NOTIFICATION, true),
  );
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() =>
    readBoolean(STORAGE_KEY_SOUND, true),
  );
  const [browserPermission, setBrowserPermission] = useState<
    NotificationPermission | "unsupported"
  >(getBrowserPermission);

  const setNotificationEnabled = useCallback((enabled: boolean) => {
    setNotificationEnabledState(enabled);
    localStorage.setItem(STORAGE_KEY_NOTIFICATION, String(enabled));

    if (enabled && typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().then((perm) => {
        setBrowserPermission(perm);
      });
    }
  }, []);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    setSoundEnabledState(enabled);
    localStorage.setItem(STORAGE_KEY_SOUND, String(enabled));
  }, []);

  const requestPermission = useCallback(async () => {
    if (typeof Notification === "undefined") return;
    const perm = await Notification.requestPermission();
    setBrowserPermission(perm);
  }, []);

  return {
    notificationEnabled,
    soundEnabled,
    browserPermission,
    setNotificationEnabled,
    setSoundEnabled,
    requestPermission,
  };
};
