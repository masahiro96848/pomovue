import { act, renderHook, waitFor } from "@testing-library/react";

import { usePomodoroSchedule } from "./usePomodoroSchedule";

// api ラッパーをモック
const mockCreate = vi.fn<(...args: unknown[]) => Promise<void>>().mockResolvedValue(undefined);
const mockDelete = vi.fn<(...args: unknown[]) => Promise<void>>().mockResolvedValue(undefined);

vi.mock("../../api/pomodoroSchedules", () => ({
  createPomodoroSchedule: (...args: unknown[]) => mockCreate(...args),
  deletePomodoroSchedules: (...args: unknown[]) => mockDelete(...args),
}));

// この端末のトークン登録をモック（DB ID を返す）
const mockRegister = vi
  .fn<(...args: unknown[]) => Promise<string | null>>()
  .mockResolvedValue("token-1");

vi.mock("@shared/lib/push-subscription", () => ({
  registerPushSubscription: (...args: unknown[]) => mockRegister(...args),
}));

// useNotificationSettings をモック
const mockSettings = {
  notificationEnabled: true,
  soundEnabled: true,
  browserPermission: "granted" as NotificationPermission | "unsupported",
  setNotificationEnabled: vi.fn(),
  setSoundEnabled: vi.fn(),
  requestPermission: vi.fn(),
};

vi.mock("../useNotificationSettings", () => ({
  useNotificationSettings: () => mockSettings,
}));

beforeAll(() => {
  Object.defineProperty(globalThis, "Notification", {
    value: { permission: "granted" },
    writable: true,
    configurable: true,
  });
});

beforeEach(() => {
  vi.clearAllMocks();
  mockCreate.mockResolvedValue(undefined);
  mockDelete.mockResolvedValue(undefined);
  mockRegister.mockResolvedValue("token-1");
  mockSettings.notificationEnabled = true;
  Object.defineProperty(globalThis.Notification, "permission", {
    value: "granted",
    writable: true,
    configurable: true,
  });
});

const ARGS = ["t1", "2026-06-05T10:00:00.000Z", "2026-06-05T10:25:00.000Z"] as const;

describe("usePomodoroSchedule", () => {
  describe("scheduleSessionEnd", () => {
    it("通知ON + 権限granted で端末トークンを取得し fcmTokenId つきで作成する", async () => {
      const { result } = renderHook(() => usePomodoroSchedule());

      act(() => {
        result.current.scheduleSessionEnd(...ARGS);
      });

      await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));
      expect(mockRegister).toHaveBeenCalledTimes(1);
      expect(mockCreate).toHaveBeenCalledWith({
        taskId: "t1",
        sessionStart: "2026-06-05T10:00:00.000Z",
        notifyAt: "2026-06-05T10:25:00.000Z",
        fcmTokenId: "token-1",
      });
    });

    it("端末トークンが取得できなければ作成しない", async () => {
      mockRegister.mockResolvedValue(null);

      const { result } = renderHook(() => usePomodoroSchedule());

      await act(async () => {
        result.current.scheduleSessionEnd(...ARGS);
      });

      expect(mockRegister).toHaveBeenCalledTimes(1);
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it("通知OFF の場合は端末登録も作成もしない", async () => {
      mockSettings.notificationEnabled = false;

      const { result } = renderHook(() => usePomodoroSchedule());

      await act(async () => {
        result.current.scheduleSessionEnd(...ARGS);
      });

      expect(mockRegister).not.toHaveBeenCalled();
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it("権限が granted 以外の場合は呼ばない", async () => {
      Object.defineProperty(globalThis.Notification, "permission", {
        value: "default",
        writable: true,
        configurable: true,
      });

      const { result } = renderHook(() => usePomodoroSchedule());

      await act(async () => {
        result.current.scheduleSessionEnd(...ARGS);
      });

      expect(mockRegister).not.toHaveBeenCalled();
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it("API が reject してもエラーを throw しない", async () => {
      mockCreate.mockRejectedValueOnce(new Error("Network error"));

      const { result } = renderHook(() => usePomodoroSchedule());

      await act(async () => {
        result.current.scheduleSessionEnd(...ARGS);
      });

      await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));
    });
  });

  describe("clearSchedule", () => {
    it("通知ON + 権限granted で deletePomodoroSchedules を呼ぶ", () => {
      const { result } = renderHook(() => usePomodoroSchedule());

      act(() => {
        result.current.clearSchedule();
      });

      expect(mockDelete).toHaveBeenCalledOnce();
    });

    it("通知OFF の場合は呼ばない", () => {
      mockSettings.notificationEnabled = false;

      const { result } = renderHook(() => usePomodoroSchedule());

      act(() => {
        result.current.clearSchedule();
      });

      expect(mockDelete).not.toHaveBeenCalled();
    });
  });

  describe("異常系", () => {
    it("Notification が未定義の環境では呼ばない（エラーにもならない）", () => {
      const original = globalThis.Notification;
      // @ts-expect-error -- テスト用に undefined に設定
      globalThis.Notification = undefined;

      const { result } = renderHook(() => usePomodoroSchedule());

      expect(() => {
        act(() => {
          result.current.scheduleSessionEnd(...ARGS);
          result.current.clearSchedule();
        });
      }).not.toThrow();

      expect(mockRegister).not.toHaveBeenCalled();
      expect(mockCreate).not.toHaveBeenCalled();
      expect(mockDelete).not.toHaveBeenCalled();

      globalThis.Notification = original;
    });
  });
});
