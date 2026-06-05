import { useCallback, useState } from "react";

// ────────────────────────────────────────
// useNotificationSettings
//
// デスクトップ通知・サウンド通知の設定を管理する。
//
// - localStorage で ON/OFF を永続化
// - ブラウザの Notification 権限状態を追跡
// - requestPermission で許可を要求し、結果（granted/denied/unsupported）を返す
//   （永続化と許可要求は呼び出し側が順に制御する）
// ────────────────────────────────────────

const STORAGE_KEY_NOTIFICATION = "pomovue:notification:enabled";
const STORAGE_KEY_SOUND = "pomovue:notification:sound";

type NotificationSettings = {
  notificationEnabled: boolean;
  soundEnabled: boolean;
  browserPermission: NotificationPermission | "unsupported";
  setNotificationEnabled: (enabled: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  requestPermission: () => Promise<NotificationPermission | "unsupported">;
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
  }, []);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    setSoundEnabledState(enabled);
    localStorage.setItem(STORAGE_KEY_SOUND, String(enabled));
  }, []);

  const requestPermission = useCallback(async (): Promise<
    NotificationPermission | "unsupported"
  > => {
    if (typeof Notification === "undefined") {
      setBrowserPermission("unsupported");
      return "unsupported";
    }
    const perm = await Notification.requestPermission();
    setBrowserPermission(perm);
    return perm;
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
