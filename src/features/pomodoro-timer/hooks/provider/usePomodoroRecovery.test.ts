import { renderHook } from "@testing-library/react";
import { createRef } from "react";

import { usePomodoroRecovery } from "./usePomodoroRecovery";

vi.mock("../mutation/createTimeEntryMutation", () => ({
  createTimeEntryMutation: vi.fn().mockResolvedValue("recovered-entry-1"),
}));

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

  it("URL パラメータがない場合は何もしない", async () => {
    setupLocationAndHistory("");
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");
    setup();

    await vi.waitFor(() => {
      expect(createTimeEntryMutation).not.toHaveBeenCalled();
    });
  });

  it("pomodoroTaskId のみで pomodoroSessionStart がない場合は何もしない", async () => {
    setupLocationAndHistory("?pomodoroTaskId=task-1");
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");
    setup();

    await vi.waitFor(() => {
      expect(createTimeEntryMutation).not.toHaveBeenCalled();
    });
  });

  it("URL パラメータがある場合に TimeEntry を作成する", async () => {
    const sessionStart = "2026-05-13T10:00:00.000Z";
    setupLocationAndHistory(`?pomodoroTaskId=task-1&pomodoroSessionStart=${sessionStart}`);
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");

    const { setShowCompletionModal, setAutoRecordedEntryId, setTodayPomodoroCount } = setup();

    await vi.waitFor(() => {
      expect(createTimeEntryMutation).toHaveBeenCalledTimes(1);
      expect(createTimeEntryMutation).toHaveBeenCalledWith(
        expect.objectContaining({
          taskId: "task-1",
          startedAt: sessionStart,
          sessionType: "pomodoro",
          completed: true,
          focusLevel: null,
        }),
      );
    });

    await vi.waitFor(() => {
      expect(setAutoRecordedEntryId).toHaveBeenCalledWith("recovered-entry-1");
      expect(setShowCompletionModal).toHaveBeenCalledWith(true);
      expect(setTodayPomodoroCount).toHaveBeenCalled();
    });
  });

  it("URL パラメータが history.replaceState でクリアされる", async () => {
    const sessionStart = "2026-05-13T10:00:00.000Z";
    setupLocationAndHistory(`?pomodoroTaskId=task-1&pomodoroSessionStart=${sessionStart}`);

    setup();

    expect(mockReplaceState).toHaveBeenCalledWith({}, "", "/tasks");
  });

  it("同一セッション（sessionStartRef が一致）の場合はスキップする", async () => {
    const sessionStart = "2026-05-13T10:00:00.000Z";
    setupLocationAndHistory(`?pomodoroTaskId=task-1&pomodoroSessionStart=${sessionStart}`);
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");

    setup({ sessionStartRefValue: sessionStart });

    await vi.waitFor(() => {
      expect(createTimeEntryMutation).not.toHaveBeenCalled();
    });
  });

  it("sessionStorage に記録済みセッションがある場合はスキップする", async () => {
    const sessionStart = "2026-05-13T10:00:00.000Z";
    sessionStorage.setItem("pomovue:recovered-sessions", `${sessionStart},`);
    setupLocationAndHistory(`?pomodoroTaskId=task-1&pomodoroSessionStart=${sessionStart}`);
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");

    setup();

    await vi.waitFor(() => {
      expect(createTimeEntryMutation).not.toHaveBeenCalled();
    });
  });

  it("onSessionCompleteListeners が呼ばれる", async () => {
    const sessionStart = "2026-05-13T11:00:00.000Z";
    setupLocationAndHistory(`?pomodoroTaskId=task-1&pomodoroSessionStart=${sessionStart}`);

    const { listeners } = setup();
    const listener = vi.fn();
    listeners.add(listener);

    await vi.waitFor(() => {
      expect(listener).toHaveBeenCalledTimes(1);
    });
  });
});
