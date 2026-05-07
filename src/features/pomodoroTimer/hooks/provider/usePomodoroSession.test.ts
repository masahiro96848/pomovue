import { act, renderHook } from "@testing-library/react";
import { createRef } from "react";

import { POMODORO_STATUS } from "../../context/PomodoroContext";

import type { PomodoroState } from "../../context/PomodoroContext";

import { buildCompletedState, usePomodoroSession } from "./usePomodoroSession";

vi.mock("../mutation/createTimeEntryMutation", () => ({
  createTimeEntryMutation: vi.fn().mockResolvedValue(undefined),
}));

// ─── テスト用ヘルパー ───

const workingState: PomodoroState = {
  status: POMODORO_STATUS.WORKING,
  taskId: "task-1",
  taskTitle: "テストタスク",
  goalId: "goal-1",
  goalColor: "#3b82f6",
  timeRemaining: 0,
  totalDuration: 1500,
  sessionCount: 0,
  startedAt: new Date().toISOString(),
};

const breakState: PomodoroState = {
  ...workingState,
  status: POMODORO_STATUS.BREAK,
  timeRemaining: 300,
  totalDuration: 300,
};

const workingStateNoTask: PomodoroState = {
  ...workingState,
  taskId: null,
};

type SetupParams = {
  state?: PomodoroState;
};

const setup = ({ state = workingState }: SetupParams = {}) => {
  let currentState = state;
  const setState = vi.fn().mockImplementation((action: React.SetStateAction<PomodoroState>) => {
    if (typeof action === "function") {
      currentState = action(currentState);
    } else {
      currentState = action;
    }
  }) as unknown as React.Dispatch<React.SetStateAction<PomodoroState>> & ReturnType<typeof vi.fn>;

  const setTodayPomodoroCount = vi.fn() as unknown as React.Dispatch<React.SetStateAction<number>> &
    ReturnType<typeof vi.fn>;

  const listeners = new Set<() => void>();
  const onSessionCompleteListeners = createRef<Set<() => void>>() as React.RefObject<
    Set<() => void>
  >;
  (onSessionCompleteListeners as { current: Set<() => void> }).current = listeners;

  const { result } = renderHook(() =>
    usePomodoroSession({
      state,
      setState,
      setTodayPomodoroCount,
      onSessionCompleteListeners,
    }),
  );

  return {
    result,
    setState,
    setTodayPomodoroCount,
    listeners,
    getCurrentState: () => currentState,
  };
};

// ─── buildCompletedState テスト ───

describe("buildCompletedState", () => {
  it("WORKING 状態のとき IDLE に遷移し timeRemaining/totalDuration をリセットする", () => {
    const result = buildCompletedState(workingState, 1);

    expect(result.status).toBe(POMODORO_STATUS.IDLE);
    expect(result.timeRemaining).toBe(0);
    expect(result.totalDuration).toBe(0);
    expect(result.sessionCount).toBe(1);
    expect(result.startedAt).toBeNull();
  });

  it("BREAK 状態のとき sessionCount のみ更新し status を上書きしない", () => {
    const result = buildCompletedState(breakState, 1);

    expect(result.status).toBe(POMODORO_STATUS.BREAK);
    expect(result.timeRemaining).toBe(300);
    expect(result.totalDuration).toBe(300);
    expect(result.sessionCount).toBe(1);
    expect(result.startedAt).toBe(breakState.startedAt);
  });

  it("sessionCount が正しくインクリメントされる", () => {
    const stateWithCount = { ...workingState, sessionCount: 3 };
    const result = buildCompletedState(stateWithCount, 4);

    expect(result.sessionCount).toBe(4);
  });
});

// ─── usePomodoroSession テスト ───

describe("usePomodoroSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("completeSession で TimeEntry が保存され state が IDLE に遷移する", async () => {
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");
    const { result, setState, setTodayPomodoroCount } = setup();

    await act(async () => {
      await result.current.completeSession("high");
    });

    expect(createTimeEntryMutation).toHaveBeenCalledTimes(1);
    expect(createTimeEntryMutation).toHaveBeenCalledWith(
      expect.objectContaining({
        taskId: "task-1",
        durationMinutes: 25,
        focusLevel: "high",
        sessionType: "pomodoro",
        completed: true,
      }),
    );
    expect(setState).toHaveBeenCalled();
    expect(setTodayPomodoroCount).toHaveBeenCalled();
  });

  it("focusLevel が null でも正常に動作する", async () => {
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");
    const { result } = setup();

    await act(async () => {
      await result.current.completeSession(null);
    });

    expect(createTimeEntryMutation).toHaveBeenCalledWith(
      expect.objectContaining({
        focusLevel: null,
      }),
    );
  });

  it("taskId が null の場合は API を呼ばず state のみ更新する", async () => {
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");
    const { result, setState, setTodayPomodoroCount } = setup({ state: workingStateNoTask });

    await act(async () => {
      await result.current.completeSession("medium");
    });

    expect(createTimeEntryMutation).not.toHaveBeenCalled();
    expect(setState).toHaveBeenCalled();
    expect(setTodayPomodoroCount).toHaveBeenCalled();
  });

  it("completeSession 後に sessionStartRef が null になる", async () => {
    const { result } = setup();

    result.current.sessionStartRef.current = "2026-01-01T00:00:00.000Z";

    await act(async () => {
      await result.current.completeSession("high");
    });

    expect(result.current.sessionStartRef.current).toBeNull();
  });

  it("onSessionCompleteListeners が呼ばれる", async () => {
    const { result, listeners } = setup();
    const listener = vi.fn();
    listeners.add(listener);

    await act(async () => {
      await result.current.completeSession("high");
    });

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("BREAK 状態で completeSession が呼ばれても status を上書きしない", async () => {
    const { result, getCurrentState } = setup({ state: breakState });

    await act(async () => {
      await result.current.completeSession("high");
    });

    const finalState = getCurrentState();
    expect(finalState.status).toBe(POMODORO_STATUS.BREAK);
    expect(finalState.sessionCount).toBe(1);
  });
});
