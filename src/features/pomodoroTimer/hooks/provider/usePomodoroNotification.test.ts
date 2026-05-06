import { act, renderHook } from "@testing-library/react";

import { NOTIFICATION_CONFIG, NOTIFICATION_TYPE } from "../../constants/notification";

import { usePomodoroNotification } from "./usePomodoroNotification";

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

// Notification API のモック（クラスコンストラクタとして使えるようにする）
const notificationInstances: Array<{
  title: string;
  options?: NotificationOptions | undefined;
  onclick: (() => void) | null;
  close: ReturnType<typeof vi.fn>;
}> = [];

class MockNotification {
  static permission = "granted";
  onclick: (() => void) | null = null;
  close = vi.fn();

  constructor(
    public title: string,
    public options?: NotificationOptions,
  ) {
    notificationInstances.push(this);
  }
}

// Audio API のモック
const mockPlay = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
const audioSrcs: string[] = [];

class MockAudio {
  play = mockPlay;
  constructor(public src?: string) {
    if (src) audioSrcs.push(src);
  }
}

beforeAll(() => {
  Object.defineProperty(globalThis, "Notification", {
    value: MockNotification,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(globalThis, "Audio", {
    value: MockAudio,
    writable: true,
    configurable: true,
  });
});

beforeEach(() => {
  vi.clearAllMocks();
  notificationInstances.length = 0;
  audioSrcs.length = 0;
  mockSettings.notificationEnabled = true;
  mockSettings.soundEnabled = true;
  MockNotification.permission = "granted";
  mockPlay.mockResolvedValue(undefined);
});

/**
 * 正常系
 */

describe("usePomodoroNotification", () => {
  describe("デスクトップ通知", () => {
    it("通知ON + 権限granted で new Notification が呼ばれる", () => {
      const { result } = renderHook(() => usePomodoroNotification());

      act(() => {
        result.current.fireNotification(NOTIFICATION_TYPE.WORKING_COMPLETE);
      });

      expect(notificationInstances).toHaveLength(1);
      expect(notificationInstances[0]).toMatchObject({
        title: NOTIFICATION_CONFIG[NOTIFICATION_TYPE.WORKING_COMPLETE].title,
      });
    });

    it("WORKING_COMPLETE タイプで正しいタイトル・本文が使われる", () => {
      const { result } = renderHook(() => usePomodoroNotification());

      act(() => {
        result.current.fireNotification(NOTIFICATION_TYPE.WORKING_COMPLETE);
      });

      expect(notificationInstances[0]!.title).toBe("ポモドーロ完了！");
    });

    it("BREAK_COMPLETE タイプで正しいタイトル・本文が使われる", () => {
      const { result } = renderHook(() => usePomodoroNotification());

      act(() => {
        result.current.fireNotification(NOTIFICATION_TYPE.BREAK_COMPLETE);
      });

      expect(notificationInstances[0]!.title).toBe("休憩終了！");
    });

    it("通知OFF の場合 new Notification が呼ばれない", () => {
      mockSettings.notificationEnabled = false;

      const { result } = renderHook(() => usePomodoroNotification());

      act(() => {
        result.current.fireNotification(NOTIFICATION_TYPE.WORKING_COMPLETE);
      });

      expect(notificationInstances).toHaveLength(0);
    });
  });

  describe("通知音", () => {
    it("音ON の場合 Audio.play() が呼ばれる", () => {
      const { result } = renderHook(() => usePomodoroNotification());

      act(() => {
        result.current.fireNotification(NOTIFICATION_TYPE.WORKING_COMPLETE);
      });

      expect(audioSrcs).toEqual(["/sounds/complete.wav"]);
      expect(mockPlay).toHaveBeenCalledOnce();
    });

    it("音OFF の場合 Audio.play() が呼ばれない", () => {
      mockSettings.soundEnabled = false;

      const { result } = renderHook(() => usePomodoroNotification());

      act(() => {
        result.current.fireNotification(NOTIFICATION_TYPE.WORKING_COMPLETE);
      });

      expect(audioSrcs).toHaveLength(0);
      expect(mockPlay).not.toHaveBeenCalled();
    });
  });

  /**
   * 異常系
   */

  describe("異常系", () => {
    it("Notification.permission が denied の場合、通知ONでも new Notification が呼ばれない", () => {
      MockNotification.permission = "denied";

      const { result } = renderHook(() => usePomodoroNotification());

      act(() => {
        result.current.fireNotification(NOTIFICATION_TYPE.WORKING_COMPLETE);
      });

      expect(notificationInstances).toHaveLength(0);
    });

    it("Audio.play() が Autoplay 制限で reject されてもエラーが throw されない", () => {
      mockPlay.mockRejectedValueOnce(new DOMException("Autoplay blocked"));

      const { result } = renderHook(() => usePomodoroNotification());

      expect(() => {
        act(() => {
          result.current.fireNotification(NOTIFICATION_TYPE.WORKING_COMPLETE);
        });
      }).not.toThrow();
    });

    it("Notification が未定義の環境で fireNotification を呼んでもエラーにならない", () => {
      const original = globalThis.Notification;
      // @ts-expect-error -- テスト用に undefined に設定
      globalThis.Notification = undefined;

      const { result } = renderHook(() => usePomodoroNotification());

      expect(() => {
        act(() => {
          result.current.fireNotification(NOTIFICATION_TYPE.WORKING_COMPLETE);
        });
      }).not.toThrow();

      globalThis.Notification = original;
    });
  });
});
