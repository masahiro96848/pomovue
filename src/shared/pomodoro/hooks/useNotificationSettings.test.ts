import { act, renderHook } from "@testing-library/react";

import { useNotificationSettings } from "./useNotificationSettings";

const STORAGE_KEY_NOTIFICATION = "growvie:notification:enabled";
const STORAGE_KEY_SOUND = "growvie:notification:sound";

// Notification API のモック
const mockRequestPermission = vi.fn<() => Promise<NotificationPermission>>();

beforeAll(() => {
  Object.defineProperty(globalThis, "Notification", {
    value: {
      permission: "default",
      requestPermission: mockRequestPermission,
    },
    writable: true,
    configurable: true,
  });
});

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  // デフォルトの権限状態をリセット
  Object.defineProperty(Notification, "permission", {
    value: "default",
    writable: true,
    configurable: true,
  });
});

/**
 * 正常系
 */

describe("useNotificationSettings", () => {
  describe("初期値", () => {
    it("localStorage に値がない場合、デフォルト（通知ON/音ON）を返す", () => {
      const { result } = renderHook(() => useNotificationSettings());

      expect(result.current.notificationEnabled).toBe(true);
      expect(result.current.soundEnabled).toBe(true);
    });

    it("localStorage に false が保存されている場合、その値を返す", () => {
      localStorage.setItem(STORAGE_KEY_NOTIFICATION, "false");
      localStorage.setItem(STORAGE_KEY_SOUND, "false");

      const { result } = renderHook(() => useNotificationSettings());

      expect(result.current.notificationEnabled).toBe(false);
      expect(result.current.soundEnabled).toBe(false);
    });

    it("localStorage に true が保存されている場合、その値を返す", () => {
      localStorage.setItem(STORAGE_KEY_NOTIFICATION, "true");
      localStorage.setItem(STORAGE_KEY_SOUND, "true");

      const { result } = renderHook(() => useNotificationSettings());

      expect(result.current.notificationEnabled).toBe(true);
      expect(result.current.soundEnabled).toBe(true);
    });
  });

  describe("setNotificationEnabled", () => {
    it("通知設定を変更すると localStorage に保存される", () => {
      const { result } = renderHook(() => useNotificationSettings());

      act(() => {
        result.current.setNotificationEnabled(false);
      });

      expect(result.current.notificationEnabled).toBe(false);
      expect(localStorage.getItem(STORAGE_KEY_NOTIFICATION)).toBe("false");
    });

    it("通知ONにしても requestPermission は呼ばれない（永続化のみ。許可要求は呼び出し側が制御）", () => {
      const { result } = renderHook(() => useNotificationSettings());

      act(() => {
        result.current.setNotificationEnabled(true);
      });

      expect(result.current.notificationEnabled).toBe(true);
      expect(localStorage.getItem(STORAGE_KEY_NOTIFICATION)).toBe("true");
      expect(mockRequestPermission).not.toHaveBeenCalled();
    });
  });

  describe("setSoundEnabled", () => {
    it("音設定を変更すると localStorage に保存される", () => {
      const { result } = renderHook(() => useNotificationSettings());

      act(() => {
        result.current.setSoundEnabled(false);
      });

      expect(result.current.soundEnabled).toBe(false);
      expect(localStorage.getItem(STORAGE_KEY_SOUND)).toBe("false");
    });
  });

  describe("requestPermission", () => {
    it("granted を返し、権限状態が更新される", async () => {
      mockRequestPermission.mockResolvedValue("granted");

      const { result } = renderHook(() => useNotificationSettings());

      let returned: NotificationPermission | "unsupported" | undefined;
      await act(async () => {
        returned = await result.current.requestPermission();
      });

      expect(returned).toBe("granted");
      expect(result.current.browserPermission).toBe("granted");
    });

    it("denied を返し、権限状態が更新される", async () => {
      mockRequestPermission.mockResolvedValue("denied");

      const { result } = renderHook(() => useNotificationSettings());

      let returned: NotificationPermission | "unsupported" | undefined;
      await act(async () => {
        returned = await result.current.requestPermission();
      });

      expect(returned).toBe("denied");
      expect(result.current.browserPermission).toBe("denied");
    });
  });

  /**
   * 異常系
   */

  describe("異常系", () => {
    it("localStorage に不正な値が入っている場合、デフォルト値を返す", () => {
      localStorage.setItem(STORAGE_KEY_NOTIFICATION, "invalid");
      localStorage.setItem(STORAGE_KEY_SOUND, "abc");

      const { result } = renderHook(() => useNotificationSettings());

      // "true" 以外は false として扱われる
      expect(result.current.notificationEnabled).toBe(false);
      expect(result.current.soundEnabled).toBe(false);
    });

    it("Notification が未定義の環境では unsupported を返し、エラーにならない", async () => {
      const original = globalThis.Notification;
      // @ts-expect-error -- テスト用に undefined に設定
      globalThis.Notification = undefined;

      const { result } = renderHook(() => useNotificationSettings());

      let returned: NotificationPermission | "unsupported" | undefined;
      await act(async () => {
        returned = await result.current.requestPermission();
      });

      // エラーが throw されず unsupported が返ることを確認
      expect(returned).toBe("unsupported");
      expect(result.current.browserPermission).toBe("unsupported");

      globalThis.Notification = original;
    });
  });
});
