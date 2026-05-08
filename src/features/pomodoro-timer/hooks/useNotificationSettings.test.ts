import { act, renderHook } from "@testing-library/react";

import { useNotificationSettings } from "./useNotificationSettings";

const STORAGE_KEY_NOTIFICATION = "pomovue:notification:enabled";
const STORAGE_KEY_SOUND = "pomovue:notification:sound";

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

    it("通知ONにした時、ブラウザ権限が default なら requestPermission が呼ばれる", async () => {
      mockRequestPermission.mockResolvedValue("granted");

      const { result } = renderHook(() => useNotificationSettings());

      await act(async () => {
        result.current.setNotificationEnabled(true);
        // requestPermission の Promise 解決による setBrowserPermission を待つ
        await Promise.resolve();
      });

      expect(mockRequestPermission).toHaveBeenCalledOnce();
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
    it("requestPermission で権限状態が更新される", async () => {
      mockRequestPermission.mockResolvedValue("granted");

      const { result } = renderHook(() => useNotificationSettings());

      await act(async () => {
        await result.current.requestPermission();
      });

      expect(result.current.browserPermission).toBe("granted");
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

    it("Notification が未定義の環境で requestPermission を呼んでもエラーにならない", async () => {
      const original = globalThis.Notification;
      // @ts-expect-error -- テスト用に undefined に設定
      globalThis.Notification = undefined;

      const { result } = renderHook(() => useNotificationSettings());

      await act(async () => {
        await result.current.requestPermission();
      });

      // エラーが throw されないことを確認
      expect(result.current.browserPermission).toBe("unsupported");

      globalThis.Notification = original;
    });

    it("ブラウザ権限が denied の場合、通知ONにしても requestPermission が呼ばれない", () => {
      Object.defineProperty(Notification, "permission", {
        value: "denied",
        writable: true,
        configurable: true,
      });

      const { result } = renderHook(() => useNotificationSettings());

      act(() => {
        result.current.setNotificationEnabled(true);
      });

      // denied の場合は requestPermission を呼ばない（default の時だけ呼ぶ）
      expect(mockRequestPermission).not.toHaveBeenCalled();
    });
  });
});
