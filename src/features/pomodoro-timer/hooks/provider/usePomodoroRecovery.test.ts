import { renderHook } from "@testing-library/react";
import { createRef } from "react";

import { usePomodoroRecovery } from "./usePomodoroRecovery";

// ─── テスト用ヘルパー ───

const mockReplaceState = vi.fn();

const setupLocationAndHistory = (search: string): void => {
  Object.defineProperty(window, "location", {
    value: {
      ...window.location,
      search,
      href: `http://localhost:3000/tasks${search}`,
      pathname: "/tasks",
    },
    writable: true,
  });
  Object.defineProperty(window, "history", {
    value: { ...window.history, replaceState: mockReplaceState },
    writable: true,
  });
};

const setup = (params?: { sessionStartRefValue?: string | null }) => {
  const sessionStartRef = createRef<string | null>() as React.RefObject<string | null>;
  (sessionStartRef as { current: string | null }).current = params?.sessionStartRefValue ?? null;

  const setShowCompletionModal = vi.fn() as unknown as React.Dispatch<
    React.SetStateAction<boolean>
  > &
    ReturnType<typeof vi.fn>;

  const setAutoRecordedEntryId = vi.fn() as unknown as React.Dispatch<
    React.SetStateAction<string | null>
  > &
    ReturnType<typeof vi.fn>;

  const setTodayPomodoroCount = vi.fn() as unknown as React.Dispatch<React.SetStateAction<number>> &
    ReturnType<typeof vi.fn>;

  const listeners = new Set<() => void>();
  const onSessionCompleteListeners = createRef<Set<() => void>>() as React.RefObject<
    Set<() => void>
  >;
  (onSessionCompleteListeners as { current: Set<() => void> }).current = listeners;

  renderHook(() =>
    usePomodoroRecovery({
      sessionStartRef,
      setShowCompletionModal,
      setAutoRecordedEntryId,
      setTodayPomodoroCount,
      onSessionCompleteListeners,
    }),
  );

  return {
    setShowCompletionModal,
    setAutoRecordedEntryId,
    setTodayPomodoroCount,
    listeners,
  };
};

// ─── テスト ───

describe("usePomodoroRecovery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockReplaceState.mockReset();
    sessionStorage.clear();
  });

  describe("経路A: URL パラメータ", () => {
    it("URL パラメータがない場合は何もしない", () => {
      setupLocationAndHistory("");
      const { setShowCompletionModal } = setup();

      expect(setShowCompletionModal).not.toHaveBeenCalled();
    });

    it("pomodoroEntryId がある場合にモーダルを表示する", () => {
      setupLocationAndHistory("?pomodoroEntryId=entry-1&pomodoroSessionStart=2026-05-13T10:00:00Z");

      const { setShowCompletionModal, setAutoRecordedEntryId, setTodayPomodoroCount } = setup();

      expect(setAutoRecordedEntryId).toHaveBeenCalledWith("entry-1");
      expect(setShowCompletionModal).toHaveBeenCalledWith(true);
      expect(setTodayPomodoroCount).toHaveBeenCalled();
    });

    it("URL パラメータが history.replaceState でクリアされる", () => {
      setupLocationAndHistory("?pomodoroEntryId=entry-1");

      setup();

      expect(mockReplaceState).toHaveBeenCalledWith({}, "", "/tasks");
    });

    it("同一セッション（sessionStartRef が一致）の場合はスキップする", () => {
      const sessionStart = "2026-05-13T10:00:00.000Z";
      setupLocationAndHistory(`?pomodoroEntryId=entry-1&pomodoroSessionStart=${sessionStart}`);

      const { setShowCompletionModal } = setup({ sessionStartRefValue: sessionStart });

      expect(setShowCompletionModal).not.toHaveBeenCalled();
    });

    it("sessionStorage に記録済み entryId がある場合はスキップする", () => {
      sessionStorage.setItem("pomovue:recovered-sessions", "entry-1,");
      setupLocationAndHistory("?pomodoroEntryId=entry-1");

      const { setShowCompletionModal } = setup();

      expect(setShowCompletionModal).not.toHaveBeenCalled();
    });
  });

  describe("経路B: SW postMessage", () => {
    it("POMODORO_RECOVERY メッセージでモーダルを表示する", () => {
      setupLocationAndHistory("");

      const swListeners: ((event: MessageEvent) => void)[] = [];
      Object.defineProperty(navigator, "serviceWorker", {
        value: {
          addEventListener: (_type: string, handler: (event: MessageEvent) => void) => {
            swListeners.push(handler);
          },
          removeEventListener: vi.fn(),
        },
        writable: true,
        configurable: true,
      });

      const { setShowCompletionModal, setAutoRecordedEntryId } = setup();

      // SW からのメッセージをシミュレート
      const messageEvent = new MessageEvent("message", {
        data: {
          type: "POMODORO_RECOVERY",
          entryId: "entry-2",
          sessionStart: "2026-05-13T11:00:00.000Z",
        },
      });
      swListeners.forEach((handler) => handler(messageEvent));

      expect(setAutoRecordedEntryId).toHaveBeenCalledWith("entry-2");
      expect(setShowCompletionModal).toHaveBeenCalledWith(true);
    });

    it("entryId がないメッセージは無視する", () => {
      setupLocationAndHistory("");

      const swListeners: ((event: MessageEvent) => void)[] = [];
      Object.defineProperty(navigator, "serviceWorker", {
        value: {
          addEventListener: (_type: string, handler: (event: MessageEvent) => void) => {
            swListeners.push(handler);
          },
          removeEventListener: vi.fn(),
        },
        writable: true,
        configurable: true,
      });

      const { setShowCompletionModal } = setup();

      const messageEvent = new MessageEvent("message", {
        data: { type: "POMODORO_RECOVERY" },
      });
      swListeners.forEach((handler) => handler(messageEvent));

      expect(setShowCompletionModal).not.toHaveBeenCalled();
    });
  });
});
