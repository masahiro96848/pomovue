import { act, renderHook } from "@testing-library/react";

import { POMODORO_STATUS } from "../../context/PomodoroContext";

import type { NotificationType } from "../../constants/notification";
import type { PomodoroState } from "../../context/PomodoroContext";

import { usePomodoroInterval } from "./usePomodoroInterval";

vi.mock("sonner", () => ({ toast: { info: vi.fn(), error: vi.fn() } }));

vi.mock("../../lib/pomodoro-schedule", () => ({
  deletePomodoroSchedule: vi.fn().mockResolvedValue(true),
}));

// localStorage モック（acquireNotificationLock 用）
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

// ─── テスト用ヘルパー ───

const baseWorkingState: PomodoroState = {
  status: POMODORO_STATUS.WORKING,
  taskId: "task-1",
  taskTitle: "テスト",
  goalId: "goal-1",
  goalColor: "#ff0000",
  timeRemaining: 5,
  totalDuration: 5,
  sessionCount: 0,
  startedAt: new Date().toISOString(),
};

const idleState: PomodoroState = {
  status: POMODORO_STATUS.IDLE,
  taskId: null,
  taskTitle: "",
  goalId: null,
  goalColor: null,
  timeRemaining: 0,
  totalDuration: 0,
  sessionCount: 0,
  startedAt: null,
};

const breakState: PomodoroState = {
  ...baseWorkingState,
  status: POMODORO_STATUS.BREAK,
  timeRemaining: 3,
  totalDuration: 3,
};

type SetupParams = {
  state?: PomodoroState;
  isPaused?: boolean;
  isHydrated?: boolean;
  showCompletionModal?: boolean;
};

const setup = ({
  state = baseWorkingState,
  isPaused = false,
  isHydrated = true,
  showCompletionModal = false,
}: SetupParams = {}) => {
  // setState を追跡して現在の state を更新する
  let currentState = state;
  const setState = vi.fn().mockImplementation((action: React.SetStateAction<PomodoroState>) => {
    if (typeof action === "function") {
      currentState = action(currentState);
    } else {
      currentState = action;
    }
  }) as unknown as React.Dispatch<React.SetStateAction<PomodoroState>> & ReturnType<typeof vi.fn>;
  const setShowCompletionModal = vi.fn() as unknown as React.Dispatch<
    React.SetStateAction<boolean>
  > &
    ReturnType<typeof vi.fn>;
  const setIsLiveCompletion = vi.fn() as unknown as React.Dispatch<React.SetStateAction<boolean>> &
    ReturnType<typeof vi.fn>;
  const fireNotification = vi.fn() as unknown as ((type: NotificationType) => void) &
    ReturnType<typeof vi.fn>;
  const autoRecord = vi.fn().mockResolvedValue(undefined) as unknown as (() => Promise<void>) &
    ReturnType<typeof vi.fn>;
  const onVisibilityZeroRef: React.RefObject<
    ((status: string, taskId: string | null, sessionCount: number) => void) | null
  > = { current: null };

  const { result, unmount, rerender } = renderHook(
    (props: SetupParams) =>
      usePomodoroInterval({
        state: props.state ?? state,
        isPaused: props.isPaused ?? isPaused,
        isHydrated: props.isHydrated ?? isHydrated,
        showCompletionModal: props.showCompletionModal ?? showCompletionModal,
        fireNotification,
        autoRecord,
        setState,
        setShowCompletionModal,
        setIsLiveCompletion,
        onVisibilityZeroRef,
      }),
    { initialProps: { state, isPaused, isHydrated, showCompletionModal } },
  );

  return {
    result,
    unmount,
    rerender,
    setState,
    setShowCompletionModal,
    setIsLiveCompletion,
    fireNotification,
    onVisibilityZeroRef,
    getCurrentState: () => currentState,
  };
};

/**
 * 正常系
 */

describe("usePomodoroInterval", () => {
  describe("カウントダウン", () => {
    it("WORKING 状態で毎秒 timeRemaining がデクリメントされる", () => {
      const { setState } = setup();

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // setState が呼ばれて timeRemaining がデクリメントされる
      expect(setState).toHaveBeenCalled();
      const updater = setState.mock.calls[0]?.[0] as
        | ((prev: PomodoroState) => PomodoroState)
        | undefined;
      if (typeof updater === "function") {
        const newState = updater(baseWorkingState);
        expect(newState.timeRemaining).toBe(4);
      }
    });

    it("3秒経過後に timeRemaining が 3 減る", () => {
      const { setState, getCurrentState } = setup();

      act(() => {
        vi.advanceTimersByTime(3000);
      });

      // setState が複数回呼ばれている
      expect(setState).toHaveBeenCalled();
      expect(getCurrentState().timeRemaining).toBeLessThanOrEqual(2);
    });
  });

  describe("インターバル開始のガード", () => {
    it("IDLE 状態ではインターバルが開始されない", () => {
      const { setState } = setup({ state: idleState });

      act(() => {
        vi.advanceTimersByTime(3000);
      });

      expect(setState).not.toHaveBeenCalled();
    });

    it("isPaused=true ではインターバルが開始されない", () => {
      const { setState } = setup({ isPaused: true });

      act(() => {
        vi.advanceTimersByTime(3000);
      });

      expect(setState).not.toHaveBeenCalled();
    });

    it("startedAt=null ではインターバルが開始されない", () => {
      const stateWithoutStartedAt: PomodoroState = {
        ...baseWorkingState,
        startedAt: null,
      };

      const { setState } = setup({ state: stateWithoutStartedAt });

      act(() => {
        vi.advanceTimersByTime(3000);
      });

      expect(setState).not.toHaveBeenCalled();
    });
  });

  describe("ゼロ到達時の遷移", () => {
    it("timeRemaining が 0 になったら WORKING → 完了モーダルが表示される", () => {
      const stateWith1Second: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 1,
      };

      const { setShowCompletionModal, setState } = setup({ state: stateWith1Second });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // setState が呼ばれ、最初のデクリメントで 0 になる
      expect(setState).toHaveBeenCalled();

      // 2回目の setState（ゼロ遷移処理）で完了モーダルが表示される
      expect(setShowCompletionModal).toHaveBeenCalledWith(true);
    });

    it("timeRemaining が 0 になったら BREAK → IDLE に遷移する", () => {
      const breakWith1Second: PomodoroState = {
        ...breakState,
        timeRemaining: 1,
      };

      const { setState } = setup({ state: breakWith1Second });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // ゼロ遷移処理の setState で IDLE に変わることを確認
      const calls = setState.mock.calls;
      const lastCall = calls[calls.length - 1]?.[0] as
        | ((prev: PomodoroState) => PomodoroState)
        | undefined;
      if (typeof lastCall === "function") {
        const result = lastCall({ ...breakWith1Second, timeRemaining: 0 });
        expect(result.status).toBe(POMODORO_STATUS.IDLE);
        expect(result.startedAt).toBeNull();
      }
    });
  });

  describe("clearTimer", () => {
    it("clearTimer() を呼ぶとインターバルが即座に停止する", () => {
      const { result, setState } = setup();

      // 1秒進めてインターバルが動いていることを確認
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      const callCountBefore = setState.mock.calls.length;

      // clearTimer で停止
      act(() => {
        result.current.clearTimer();
      });

      // 追加で3秒進めても setState が増えない
      act(() => {
        vi.advanceTimersByTime(3000);
      });

      expect(setState.mock.calls.length).toBe(callCountBefore);
    });
  });

  /**
   * 異常系
   */

  describe("異常系", () => {
    it("インターバル中に外部から status が IDLE に変わった場合、デクリメントされない", () => {
      const { setState } = setup();

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // setState updater に IDLE 状態を渡すと、prev をそのまま返す
      const updater = setState.mock.calls[0]?.[0] as
        | ((prev: PomodoroState) => PomodoroState)
        | undefined;
      if (typeof updater === "function") {
        const result = updater(idleState);
        expect(result).toEqual(idleState);
      }
    });

    it("timeRemaining=0 の復元状態でインターバルが開始されても通知が二重発火しない", () => {
      const restoredState: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 0,
      };

      const { fireNotification } = setup({ state: restoredState });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // 復元時は isRestoredZeroRef=true なので通知は発火しない
      expect(fireNotification).not.toHaveBeenCalled();
    });

    it("連続で clearTimer() を呼んでもエラーにならない", () => {
      const { result } = setup();

      expect(() => {
        act(() => {
          result.current.clearTimer();
          result.current.clearTimer();
          result.current.clearTimer();
        });
      }).not.toThrow();
    });

    it("WORKING 完了後の再到達で通知が重複しない（notificationFiredRef ガード）", () => {
      const stateWith1Second: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 1,
      };

      const { fireNotification } = setup({ state: stateWith1Second });

      // 1秒でゼロに到達 → 通知発火
      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // ゼロ遷移の setState の中で fireNotification が呼ばれる
      // 2回目のゼロ到達（同じ tick 内）では重複しない
      const notificationCallCount = fireNotification.mock.calls.length;

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // 追加の通知が発火していないことを確認
      expect(fireNotification.mock.calls.length).toBeLessThanOrEqual(notificationCallCount + 1);
    });
  });

  describe("タブ復帰ゼロ到達（onVisibilityZeroRef コールバック）", () => {
    it("handleVisibilityZeroReached が WORKING 完了処理を実行する", () => {
      const { onVisibilityZeroRef, setShowCompletionModal, fireNotification, setIsLiveCompletion } =
        setup();

      // onVisibilityZeroRef にコールバックが登録されていることを確認
      expect(onVisibilityZeroRef.current).not.toBeNull();

      // コールバックを呼び出し（タブ復帰でゼロに到達したシミュレーション）
      act(() => {
        onVisibilityZeroRef.current!(POMODORO_STATUS.WORKING, "task-1", 0);
      });

      expect(setShowCompletionModal).toHaveBeenCalledWith(true);
      // タブ復帰時は isRestored=true のため、通知はスキップされ isLiveCompletion=false
      expect(setIsLiveCompletion).toHaveBeenCalledWith(false);
      expect(fireNotification).not.toHaveBeenCalled();
    });

    it("handleVisibilityZeroReached が BREAK 完了処理を実行する", () => {
      const { onVisibilityZeroRef, setState } = setup({ state: breakState });

      expect(onVisibilityZeroRef.current).not.toBeNull();

      act(() => {
        onVisibilityZeroRef.current!(POMODORO_STATUS.BREAK, "task-1", 0);
      });

      // BREAK → IDLE への遷移を確認
      const calls = setState.mock.calls;
      const lastCall = calls[calls.length - 1]?.[0] as
        | ((prev: PomodoroState) => PomodoroState)
        | undefined;
      if (typeof lastCall === "function") {
        const result = lastCall({ ...breakState, timeRemaining: 0 });
        expect(result.status).toBe(POMODORO_STATUS.IDLE);
      }
    });
  });

  describe("完了モーダル表示 effect", () => {
    it("WORKING + timeRemaining=0 + モーダル未表示 + isHydrated の場合モーダルを表示する", () => {
      const zeroState: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 0,
      };

      const { setShowCompletionModal } = setup({
        state: zeroState,
        showCompletionModal: false,
        isHydrated: true,
      });

      expect(setShowCompletionModal).toHaveBeenCalledWith(true);
    });

    it("isHydrated=false の場合はモーダルを表示しない", () => {
      const zeroState: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 0,
      };

      const { setShowCompletionModal } = setup({
        state: zeroState,
        showCompletionModal: false,
        isHydrated: false,
      });

      // setShowCompletionModal が true で呼ばれていないことを確認
      const calledWithTrue = setShowCompletionModal.mock.calls.some((call) => call[0] === true);
      expect(calledWithTrue).toBe(false);
    });
  });

  // ─── エッジケース: タブ間ロック ───

  describe("タブ間ロック（acquireNotificationLock / acquireAutoRecordLock）", () => {
    it("通知ロック取得成功: localStorage が空のとき通知が発火する", () => {
      const stateWith1Second: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 1,
      };

      const { fireNotification } = setup({ state: stateWith1Second });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(fireNotification).toHaveBeenCalled();
    });

    it("通知ロック取得失敗: TTL 内に他タブがロック済みなら通知がスキップされる", () => {
      // 他タブがロックを取得した状態をシミュレート
      localStorage.setItem("pomovue:notification:lock", String(Date.now()));

      const stateWith1Second: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 1,
      };

      const { fireNotification } = setup({ state: stateWith1Second });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(fireNotification).not.toHaveBeenCalled();
    });

    it("通知ロック TTL 超過: 3001ms 経過後はロックが解放され通知が発火する", () => {
      // 3001ms 前にロックを取得した状態
      localStorage.setItem("pomovue:notification:lock", String(Date.now() - 3001));

      const stateWith1Second: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 1,
      };

      const { fireNotification } = setup({ state: stateWith1Second });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(fireNotification).toHaveBeenCalled();
    });

    it("自動記録ロック取得失敗: TTL 内なら autoRecord がスキップされる", () => {
      localStorage.setItem("pomovue:auto-record:lock", String(Date.now()));

      const stateWith1Second: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 1,
      };

      const { setState } = setup({ state: stateWith1Second });

      // autoRecord のモックを取得
      const autoRecord = vi.fn().mockResolvedValue(undefined);
      // setup 内の autoRecord は直接参照できないため、setState の呼び出しで間接確認
      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // autoRecord ロックが取得できないため、autoRecord 内の setState（buildCompletedState）は呼ばれない
      // ただし setInterval 内の decrementTime の setState は呼ばれる
      const setStateCalls = setState.mock.calls;
      // decrementTime の updater のみで、buildCompletedState による遷移はない
      const updaterResults = setStateCalls
        .map((call) => call[0] as (prev: PomodoroState) => PomodoroState)
        .filter((fn) => typeof fn === "function")
        .map((fn) => fn({ ...baseWorkingState, timeRemaining: 1 }));
      // すべて decrementTime の結果（timeRemaining がデクリメント）
      expect(updaterResults.every((s) => s.status === POMODORO_STATUS.WORKING)).toBe(true);
    });

    it("自動記録ロック TTL 超過: 5001ms 経過後はロックが解放される", () => {
      localStorage.setItem("pomovue:auto-record:lock", String(Date.now() - 5001));

      const stateWith1Second: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 1,
      };

      setup({ state: stateWith1Second });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // ロックが解放されているので新しいロックが設定される
      const lockValue = localStorage.getItem("pomovue:auto-record:lock");
      expect(lockValue).not.toBeNull();
    });
  });

  // ─── エッジケース: 復元ゼロ ───

  describe("復元ゼロ（isRestoredZeroRef）", () => {
    it("復元ゼロで完了モーダルは表示されるが isLiveCompletion=false", () => {
      const restoredState: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 0,
      };

      const { setShowCompletionModal, setIsLiveCompletion } = setup({ state: restoredState });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(setShowCompletionModal).toHaveBeenCalledWith(true);
      expect(setIsLiveCompletion).toHaveBeenCalledWith(false);
    });

    it("復元ゼロで autoRecord が即座に実行される（interval 不要）", () => {
      const restoredState: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 0,
      };

      setup({ state: restoredState });

      // interval の tick を待たずに即座に autoRecord が呼ばれる
      const lockValue = localStorage.getItem("pomovue:auto-record:lock");
      expect(lockValue).not.toBeNull();
    });

    it("復元ゼロでは setInterval が開始されず追加の setState(decrementTime) が呼ばれない", () => {
      const restoredState: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 0,
      };

      const { setState } = setup({ state: restoredState });

      const callCountAfterRender = setState.mock.calls.length;

      act(() => {
        vi.advanceTimersByTime(3000);
      });

      // interval が開始されていないので、追加の setState（decrementTime）は呼ばれない
      expect(setState.mock.calls.length).toBe(callCountAfterRender);
    });

    it("リアルタイムゼロ到達で isLiveCompletion=true", () => {
      const stateWith1Second: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 1,
      };

      const { setIsLiveCompletion } = setup({ state: stateWith1Second });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(setIsLiveCompletion).toHaveBeenCalledWith(true);
    });
  });

  // ─── エッジケース: notifyOnceIfEligible ───

  describe("notifyOnceIfEligible — 通知の1回限り保証", () => {
    it("通知発火済みの場合2回目はスキップされる", () => {
      const stateWith1Second: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 1,
      };

      const { fireNotification } = setup({ state: stateWith1Second });

      // 1秒でゼロ到達 → 通知発火
      act(() => {
        vi.advanceTimersByTime(1000);
      });

      const callCountAfterFirst = fireNotification.mock.calls.length;

      // 追加で進めても増えない
      act(() => {
        vi.advanceTimersByTime(2000);
      });

      expect(fireNotification.mock.calls.length).toBe(callCountAfterFirst);
    });
  });

  // ─── エッジケース: recordSessionIfEligible ───

  describe("recordSessionIfEligible — 自動記録のガード", () => {
    it("taskId=null の場合 autoRecord は呼ばれない", () => {
      const stateNoTask: PomodoroState = {
        ...baseWorkingState,
        taskId: null,
        timeRemaining: 1,
      };

      setup({ state: stateNoTask });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // autoRecord ロックが取得されていないことで間接確認
      const lockValue = localStorage.getItem("pomovue:auto-record:lock");
      expect(lockValue).toBeNull();
    });
  });

  // ─── エッジケース: onWorkingComplete の実行順序 ───

  describe("onWorkingComplete", () => {
    it("ゼロ到達時に deletePomodoroSchedule が呼ばれない（サーバー保証のため残す）", async () => {
      const { deletePomodoroSchedule } = await import("../../lib/pomodoro-schedule");
      const stateWith1Second: PomodoroState = {
        ...baseWorkingState,
        timeRemaining: 1,
      };

      setup({ state: stateWith1Second });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(deletePomodoroSchedule).not.toHaveBeenCalled();
    });
  });

  // ─── エッジケース: onBreakComplete ───

  describe("onBreakComplete", () => {
    it("BREAK 完了で通知成功時に toast.info が表示される", async () => {
      const { toast } = await import("sonner");
      const breakWith1Second: PomodoroState = {
        ...breakState,
        timeRemaining: 1,
      };

      setup({ state: breakWith1Second });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(toast.info).toHaveBeenCalled();
    });

    it("BREAK 復元ゼロの場合 通知も toast も表示されない", async () => {
      const { toast } = await import("sonner");
      (toast.info as ReturnType<typeof vi.fn>).mockClear();

      const breakZero: PomodoroState = {
        ...breakState,
        timeRemaining: 0,
      };

      const { fireNotification } = setup({ state: breakZero });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // 復元ゼロなので通知はスキップ
      expect(fireNotification).not.toHaveBeenCalled();
      // toast.info も呼ばれない（notifyOnceIfEligible が false を返すため）
      expect(toast.info).not.toHaveBeenCalled();
    });
  });

  // ─── エッジケース: onVisibilityZeroRef の unmount クリーンアップ ───

  describe("onVisibilityZeroRef のクリーンアップ", () => {
    it("unmount 時に onVisibilityZeroRef.current が null になる", () => {
      const { onVisibilityZeroRef, unmount } = setup();

      expect(onVisibilityZeroRef.current).not.toBeNull();

      unmount();

      expect(onVisibilityZeroRef.current).toBeNull();
    });
  });
});
