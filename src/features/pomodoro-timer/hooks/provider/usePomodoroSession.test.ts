import { act, renderHook } from "@testing-library/react";
import { createRef } from "react";

import { WORK_MINUTES } from "../../constants/pomodoro-settings";
import { POMODORO_STATUS } from "../../context/PomodoroContext";

import type { PomodoroState } from "../../context/PomodoroContext";

import { buildCompletedState, usePomodoroSession } from "./usePomodoroSession";

vi.mock("../mutation/createTimeEntryMutation", () => ({
  createTimeEntryMutation: vi.fn().mockResolvedValue("entry-1"),
}));

vi.mock("../mutation/updateTimeEntryMutation", () => ({
  updateTimeEntryMutation: vi.fn().mockResolvedValue(undefined),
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

  const setAutoRecordedEntryId = vi.fn() as unknown as React.Dispatch<
    React.SetStateAction<string | null>
  > &
    ReturnType<typeof vi.fn>;

  const listeners = new Set<() => void>();
  const onSessionCompleteListeners = createRef<Set<() => void>>() as React.RefObject<
    Set<() => void>
  >;
  (onSessionCompleteListeners as { current: Set<() => void> }).current = listeners;

  const { result } = renderHook(() =>
    usePomodoroSession({
      setState,
      setTodayPomodoroCount,
      setAutoRecordedEntryId,
      onSessionCompleteListeners,
    }),
  );

  return {
    result,
    setState,
    setTodayPomodoroCount,
    setAutoRecordedEntryId,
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

  it("autoRecord で TimeEntry が自動保存され state が IDLE に遷移する", async () => {
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");
    const { result, setState, setTodayPomodoroCount, setAutoRecordedEntryId } = setup();

    await act(async () => {
      await result.current.autoRecord("task-1", 0);
    });

    expect(createTimeEntryMutation).toHaveBeenCalledTimes(1);
    expect(createTimeEntryMutation).toHaveBeenCalledWith(
      expect.objectContaining({
        taskId: "task-1",
        durationMinutes: WORK_MINUTES,
        focusLevel: null,
        sessionType: "pomodoro",
        completed: true,
      }),
    );
    expect(setState).toHaveBeenCalled();
    expect(setTodayPomodoroCount).toHaveBeenCalled();
    expect(setAutoRecordedEntryId).toHaveBeenCalledWith("entry-1");
  });

  it("autoRecord が呼ばれると taskId を使って API を呼び出す", async () => {
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");
    const { result, setState, setTodayPomodoroCount } = setup();

    await act(async () => {
      await result.current.autoRecord("task-1", 0);
    });

    expect(createTimeEntryMutation).toHaveBeenCalledWith(
      expect.objectContaining({ taskId: "task-1" }),
    );
    expect(setState).toHaveBeenCalled();
    expect(setTodayPomodoroCount).toHaveBeenCalled();
  });

  it("autoRecord 後に sessionStartRef が null になる", async () => {
    const { result } = setup();

    result.current.sessionStartRef.current = "2026-01-01T00:00:00.000Z";

    await act(async () => {
      await result.current.autoRecord("task-1", 0);
    });

    expect(result.current.sessionStartRef.current).toBeNull();
  });

  it("onSessionCompleteListeners が呼ばれる", async () => {
    const { result, listeners } = setup();
    const listener = vi.fn();
    listeners.add(listener);

    await act(async () => {
      await result.current.autoRecord("task-1", 0);
    });

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("BREAK 状態で autoRecord が呼ばれても status を上書きしない", async () => {
    const { result, getCurrentState } = setup({ state: breakState });

    await act(async () => {
      await result.current.autoRecord("task-1", 0);
    });

    const finalState = getCurrentState();
    expect(finalState.status).toBe(POMODORO_STATUS.BREAK);
    expect(finalState.sessionCount).toBe(1);
  });

  it("updateFocusLevel で既存の TimeEntry に集中度を PATCH する", async () => {
    const { updateTimeEntryMutation } = await import("../mutation/updateTimeEntryMutation");
    const { result } = setup();

    // まず autoRecord で entryId をセット
    await act(async () => {
      await result.current.autoRecord("task-1", 0);
    });

    await act(async () => {
      await result.current.updateFocusLevel("high");
    });

    expect(updateTimeEntryMutation).toHaveBeenCalledWith("entry-1", { focusLevel: "high" });
  });

  // ─── エッジケース ───

  it("二重記録防止: autoRecord を2回呼んでも createTimeEntryMutation は1回だけ", async () => {
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");
    const { result } = setup();

    await act(async () => {
      await result.current.autoRecord("task-1", 0);
    });
    await act(async () => {
      await result.current.autoRecord("task-1", 1);
    });

    expect(createTimeEntryMutation).toHaveBeenCalledTimes(1);
  });

  it("sessionStartRef が null の場合フォールバック値で startedAt が計算される", async () => {
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");
    const { result } = setup();

    // sessionStartRef を null のままにする（デフォルトが null）
    expect(result.current.sessionStartRef.current).toBeNull();

    await act(async () => {
      await result.current.autoRecord("task-1", 0);
    });

    const calls = (createTimeEntryMutation as ReturnType<typeof vi.fn>).mock.calls;
    const callArgs = calls[0]![0] as { startedAt: string };
    // フォールバック: Date.now() - WORK_DURATION * 1000
    const startedAt = new Date(callArgs.startedAt).getTime();
    const expectedApprox = Date.now() - WORK_MINUTES * 60 * 1000;
    expect(Math.abs(startedAt - expectedApprox)).toBeLessThan(2000);
  });

  it("createTimeEntryMutation が reject した場合 Promise が reject される", async () => {
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");
    (createTimeEntryMutation as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error("API Error"),
    );
    const { result } = setup();

    await expect(
      act(async () => {
        await result.current.autoRecord("task-1", 0);
      }),
    ).rejects.toThrow("API Error");
  });

  it("updateFocusLevel は autoRecord 前（entryId=null）では何もしない", async () => {
    const { updateTimeEntryMutation } = await import("../mutation/updateTimeEntryMutation");
    const { result } = setup();

    // autoRecord を呼ばずに updateFocusLevel を呼ぶ
    await act(async () => {
      await result.current.updateFocusLevel("high");
    });

    expect(updateTimeEntryMutation).not.toHaveBeenCalled();
  });

  it("resetAutoRecordRef で二重記録防止フラグがリセットされ再記録できる", async () => {
    const { createTimeEntryMutation } = await import("../mutation/createTimeEntryMutation");
    const { result } = setup();

    await act(async () => {
      await result.current.autoRecord("task-1", 0);
    });
    expect(createTimeEntryMutation).toHaveBeenCalledTimes(1);

    // リセット
    act(() => {
      result.current.resetAutoRecordRef();
    });

    await act(async () => {
      await result.current.autoRecord("task-1", 1);
    });
    expect(createTimeEntryMutation).toHaveBeenCalledTimes(2);
  });
});
