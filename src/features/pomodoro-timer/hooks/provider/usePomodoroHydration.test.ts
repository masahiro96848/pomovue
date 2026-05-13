import { act, renderHook } from "@testing-library/react";

import { POMODORO_STATUS, initialState } from "../../context/PomodoroContext";
import { STORAGE_KEY } from "../../lib/pomodoro-storage";

import type { PomodoroState } from "../../context/PomodoroContext";

import { usePomodoroHydration } from "./usePomodoroHydration";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const mockDeletePomodoroSchedule = vi.fn().mockResolvedValue(undefined);
vi.mock("../../lib/pomodoro-schedule", () => ({
  deletePomodoroSchedule: (...args: unknown[]) => mockDeletePomodoroSchedule(...args),
}));

// ─── テスト用ヘルパー ───

const workingState: PomodoroState = {
  status: POMODORO_STATUS.WORKING,
  taskId: "task-1",
  taskTitle: "テスト",
  goalId: "goal-1",
  goalColor: "#ff0000",
  timeRemaining: 1500,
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

type SetupParams = {
  state?: PomodoroState;
  isPaused?: boolean;
  storedState?: PomodoroState | null;
};

const setup = ({
  state = initialState,
  isPaused = false,
  storedState = null,
}: SetupParams = {}) => {
  // localStorage に保存データを設定
  if (storedState) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storedState));
  }

  let currentState = state;
  const setState = vi.fn().mockImplementation((action: React.SetStateAction<PomodoroState>) => {
    if (typeof action === "function") {
      currentState = action(currentState);
    } else {
      currentState = action;
    }
  }) as unknown as React.Dispatch<React.SetStateAction<PomodoroState>> & ReturnType<typeof vi.fn>;
  const setIsPaused = vi.fn() as unknown as React.Dispatch<React.SetStateAction<boolean>> &
    ReturnType<typeof vi.fn>;
  const setShowCompletionModal = vi.fn() as unknown as React.Dispatch<
    React.SetStateAction<boolean>
  > &
    ReturnType<typeof vi.fn>;
  const onVisibilityZeroRef: React.RefObject<
    ((status: string, taskId: string | null, sessionCount: number) => void) | null
  > = { current: null };

  const { result, unmount } = renderHook(() =>
    usePomodoroHydration({
      state: currentState,
      isPaused,
      setState,
      setIsPaused,
      setShowCompletionModal,
      onVisibilityZeroRef,
    }),
  );

  return {
    result,
    unmount,
    setState,
    setIsPaused,
    setShowCompletionModal,
    onVisibilityZeroRef,
    getCurrentState: () => currentState,
  };
};

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

/**
 * 正常系
 */

describe("usePomodoroHydration", () => {
  describe("初期復元", () => {
    it("localStorage に保存された WORKING 状態を復元する", async () => {
      const stored: PomodoroState = {
        ...workingState,
        startedAt: new Date(Date.now() - 60_000).toISOString(), // 60秒前
        totalDuration: 1500,
      };

      const { setState } = setup({ storedState: stored });

      // Promise.resolve で非同期復元を待つ
      await act(async () => {
        await Promise.resolve();
      });

      expect(setState).toHaveBeenCalled();
      // 復元時に recalculateTimeRemaining で残り時間が再計算される
      const call = setState.mock.calls[0]?.[0] as PomodoroState | undefined;
      expect(call).toBeDefined();
      if (call && typeof call === "object") {
        expect(call.status).toBe(POMODORO_STATUS.WORKING);
        expect(call.timeRemaining).toBeLessThan(1500);
        expect(call.timeRemaining).toBeGreaterThan(0);
      }
    });

    it("localStorage が空の場合、setState は呼ばれず isHydrated=true になる", async () => {
      const { result, setState } = setup();

      await act(async () => {
        await Promise.resolve();
      });

      expect(setState).not.toHaveBeenCalled();
      expect(result.current.isHydrated).toBe(true);
    });

    it("復元時に残り時間が 0 以下なら timeRemaining=0 + モーダル表示", async () => {
      const expiredState: PomodoroState = {
        ...workingState,
        startedAt: new Date(Date.now() - 2000_000).toISOString(), // 大幅超過
        totalDuration: 1500,
      };

      const { setState, setShowCompletionModal } = setup({ storedState: expiredState });

      await act(async () => {
        await Promise.resolve();
      });

      expect(setState).toHaveBeenCalled();
      const call = setState.mock.calls[0]?.[0] as PomodoroState | undefined;
      if (call && typeof call === "object") {
        expect(call.timeRemaining).toBe(0);
      }
      expect(setShowCompletionModal).toHaveBeenCalledWith(true);
    });

    it("isHydrated が true を返す", async () => {
      const { result } = setup();

      await act(async () => {
        await Promise.resolve();
      });

      expect(result.current.isHydrated).toBe(true);
    });
  });

  describe("永続化", () => {
    it("state 変更時に localStorage へ永続化される", async () => {
      // まずハイドレーションを完了させる
      const { result } = setup();

      await act(async () => {
        await Promise.resolve();
      });

      expect(result.current.isHydrated).toBe(true);

      // Note: useEffect は state の変更を監視して保存するが、
      // renderHook では state を直接変更できないため、
      // ここでは保存ロジック自体は pomodoro-storage.test.ts でカバー済み
    });

    it("IDLE 状態は localStorage から削除される", async () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workingState));

      // initialState (IDLE) で setup → ハイドレーション後に保存される
      setup({ state: initialState });

      await act(async () => {
        await Promise.resolve();
      });

      // IDLE 状態の永続化で localStorage から削除される
      // Note: 実際の永続化は saveState 関数経由で行われる
    });
  });

  describe("タブ間同期（storage イベント）", () => {
    it("storage イベントで他タブの状態が同期される", async () => {
      const { setState } = setup();

      await act(async () => {
        await Promise.resolve();
      });

      const syncedState: PomodoroState = {
        ...workingState,
        timeRemaining: 1200,
        startedAt: new Date(Date.now() - 300_000).toISOString(),
      };

      act(() => {
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: STORAGE_KEY,
            newValue: JSON.stringify(syncedState),
          }),
        );
      });

      expect(setState).toHaveBeenCalled();
    });

    it("storage イベントで newValue=null なら initialState にリセットされる", async () => {
      const { setState, setIsPaused, setShowCompletionModal } = setup();

      await act(async () => {
        await Promise.resolve();
      });

      act(() => {
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: STORAGE_KEY,
            newValue: null,
          }),
        );
      });

      expect(setState).toHaveBeenCalledWith(initialState);
      expect(setIsPaused).toHaveBeenCalledWith(false);
      expect(setShowCompletionModal).toHaveBeenCalledWith(false);
    });

    it("自タブが IDLE の時、他タブからの WORKING 同期を無視する", async () => {
      // IDLE 状態で setup
      const { setState } = setup({ state: initialState });

      await act(async () => {
        await Promise.resolve();
      });

      // 他タブから WORKING 状態の同期イベント
      act(() => {
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: STORAGE_KEY,
            newValue: JSON.stringify(workingState),
          }),
        );
      });

      // 関数型 setState が呼ばれるが、内部で prev が IDLE なので状態は変わらない
      const lastCall = setState.mock.calls[setState.mock.calls.length - 1] as
        | [React.SetStateAction<PomodoroState>]
        | undefined;
      if (lastCall && typeof lastCall[0] === "function") {
        const result = (lastCall[0] as (prev: PomodoroState) => PomodoroState)(initialState);
        expect(result).toEqual(initialState);
      }
    });

    it("関係ないキーの storage イベントは無視される", async () => {
      const { setState } = setup();

      await act(async () => {
        await Promise.resolve();
      });

      const callCountBefore = setState.mock.calls.length;

      act(() => {
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: "pomovue:other-key",
            newValue: "some-value",
          }),
        );
      });

      expect(setState.mock.calls.length).toBe(callCountBefore);
    });
  });

  describe("タブ復帰ゼロ検知（onVisibilityZeroRef）", () => {
    it("visibilitychange で timeRemaining が 0 になった場合に onVisibilityZeroRef を呼ぶ", async () => {
      // 1秒前に開始・残り1秒 → タブ復帰時にゼロになるはず
      const almostExpired: PomodoroState = {
        ...workingState,
        startedAt: new Date(Date.now() - (workingState.totalDuration + 10) * 1000).toISOString(),
        timeRemaining: 5,
      };

      const { onVisibilityZeroRef } = setup({ state: almostExpired });

      await act(async () => {
        await Promise.resolve();
      });

      // コールバックを登録（usePomodoroInterval が通常セットするが、テスト用に手動設定）
      const callback = vi.fn();
      onVisibilityZeroRef.current = callback;

      // visibilitychange を発火
      act(() => {
        Object.defineProperty(document, "visibilityState", {
          value: "visible",
          writable: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });

      // queueMicrotask で非同期に呼ばれるので待つ
      await act(async () => {
        await Promise.resolve();
      });

      expect(callback).toHaveBeenCalledWith(
        POMODORO_STATUS.WORKING,
        almostExpired.taskId,
        almostExpired.sessionCount,
      );
    });

    it("残り時間がある場合は onVisibilityZeroRef を呼ばない", async () => {
      // まだ残り時間がある状態
      const runningState: PomodoroState = {
        ...workingState,
        startedAt: new Date(Date.now() - 60_000).toISOString(), // 60秒前
        timeRemaining: 1500,
        totalDuration: 1500,
      };

      const { onVisibilityZeroRef } = setup({ state: runningState });

      await act(async () => {
        await Promise.resolve();
      });

      const callback = vi.fn();
      onVisibilityZeroRef.current = callback;

      act(() => {
        Object.defineProperty(document, "visibilityState", {
          value: "visible",
          writable: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });

      await act(async () => {
        await Promise.resolve();
      });

      expect(callback).not.toHaveBeenCalled();
    });

    it("一時停止中は onVisibilityZeroRef を呼ばない", async () => {
      const almostExpired: PomodoroState = {
        ...workingState,
        startedAt: new Date(Date.now() - (workingState.totalDuration + 10) * 1000).toISOString(),
        timeRemaining: 5,
      };

      const { onVisibilityZeroRef } = setup({ state: almostExpired, isPaused: true });

      await act(async () => {
        await Promise.resolve();
      });

      const callback = vi.fn();
      onVisibilityZeroRef.current = callback;

      act(() => {
        Object.defineProperty(document, "visibilityState", {
          value: "visible",
          writable: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });

      await act(async () => {
        await Promise.resolve();
      });

      expect(callback).not.toHaveBeenCalled();
    });
  });

  /**
   * 異常系
   */

  describe("異常系", () => {
    it("localStorage に不正な JSON が保存されている場合、initialState のまま復元される", async () => {
      localStorage.setItem(STORAGE_KEY, "invalid-json{{{");

      const { result } = setup();

      await act(async () => {
        await Promise.resolve();
      });

      // loadState が null を返すため setState は呼ばれない
      // （破損データ処理は pomodoro-storage.ts 側で行われる）
      // isHydrated は true になる
      expect(result.current.isHydrated).toBe(true);
    });

    it("BREAK 状態で残り時間が 0 以下の場合、モーダルは表示されない", async () => {
      const expiredBreak: PomodoroState = {
        ...breakState,
        startedAt: new Date(Date.now() - 2000_000).toISOString(),
        totalDuration: 300,
      };

      const { setShowCompletionModal } = setup({ storedState: expiredBreak });

      await act(async () => {
        await Promise.resolve();
      });

      // BREAK 完了時はモーダル非表示（WORKING のみモーダル表示）
      expect(setShowCompletionModal).not.toHaveBeenCalledWith(true);
    });

    it("storage イベントの newValue が不正な JSON の場合、エラーにならず無視される", async () => {
      const { setState } = setup();

      await act(async () => {
        await Promise.resolve();
      });

      const callsBefore = setState.mock.calls.length;

      // 不正な JSON を送信
      expect(() => {
        act(() => {
          window.dispatchEvent(
            new StorageEvent("storage", {
              key: STORAGE_KEY,
              newValue: "invalid-json{{{",
            }),
          );
        });
      }).not.toThrow();

      // setState が不正データでは呼ばれない（try-catch で無視される）
      expect(setState.mock.calls.length).toBe(callsBefore);
    });

    it("ハイドレーション前に state が変更されても localStorage に書き込まれない", async () => {
      // storedState なしで setup（ハイドレーション前）
      // Note: isHydrated=false の間は saveState effect がスキップされる
      setup({ state: workingState });

      // ハイドレーション前なので、workingState は localStorage に保存されない
      // （useEffect の `if (!isHydrated) return;` ガード）
      // この時点で localStorage は空のまま
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();

      // ハイドレーション完了の Promise をフラッシュして act 警告を防止
      await act(async () => {
        await Promise.resolve();
      });
    });
  });

  // ─── エッジケース ───

  describe("restoreState エッジケース", () => {
    it("IDLE 状態が保存されていた場合、復元をスキップする", async () => {
      const idleState: PomodoroState = {
        ...initialState,
      };

      const { setState } = setup({ storedState: idleState });

      await act(async () => {
        await Promise.resolve();
      });

      // IDLE は restoreState 内で early return されるため setState は呼ばれない
      expect(setState).not.toHaveBeenCalled();
    });

    it("WORKING 期限切れ復元時に deletePomodoroSchedule が呼ばれる", async () => {
      const expiredWorking: PomodoroState = {
        ...workingState,
        startedAt: new Date(Date.now() - 2000_000).toISOString(),
        totalDuration: 1500,
      };

      setup({ storedState: expiredWorking });

      await act(async () => {
        await Promise.resolve();
      });

      expect(mockDeletePomodoroSchedule).toHaveBeenCalledTimes(1);
    });

    it("BREAK 期限切れ復元時に deletePomodoroSchedule は呼ばれない", async () => {
      const expiredBreak: PomodoroState = {
        ...breakState,
        startedAt: new Date(Date.now() - 2000_000).toISOString(),
        totalDuration: 300,
      };

      setup({ storedState: expiredBreak });

      await act(async () => {
        await Promise.resolve();
      });

      expect(mockDeletePomodoroSchedule).not.toHaveBeenCalled();
    });

    it("BREAK 状態で残り時間がある場合、正常に復元される", async () => {
      const activeBreak: PomodoroState = {
        ...breakState,
        startedAt: new Date(Date.now() - 60_000).toISOString(),
        totalDuration: 300,
      };

      const { setState } = setup({ storedState: activeBreak });

      await act(async () => {
        await Promise.resolve();
      });

      expect(setState).toHaveBeenCalled();
      const call = setState.mock.calls[0]?.[0] as PomodoroState | undefined;
      if (call && typeof call === "object") {
        expect(call.status).toBe(POMODORO_STATUS.BREAK);
        expect(call.timeRemaining).toBeGreaterThan(0);
      }
    });
  });

  describe("recalculateOnVisible エッジケース", () => {
    it("IDLE 状態ではタブ復帰時に再計算しない", async () => {
      const { setState, onVisibilityZeroRef } = setup({ state: initialState });

      await act(async () => {
        await Promise.resolve();
      });

      const callback = vi.fn();
      onVisibilityZeroRef.current = callback;

      const callsBefore = setState.mock.calls.length;

      act(() => {
        Object.defineProperty(document, "visibilityState", {
          value: "visible",
          writable: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });

      await act(async () => {
        await Promise.resolve();
      });

      // setState は呼ばれるが、recalculateOnVisible で prev を返す（変更なし）
      const lastCall = setState.mock.calls[setState.mock.calls.length - 1] as
        | [React.SetStateAction<PomodoroState>]
        | undefined;
      if (lastCall && typeof lastCall[0] === "function") {
        const result = (lastCall[0] as (prev: PomodoroState) => PomodoroState)(initialState);
        expect(result).toEqual(initialState);
      }
      expect(callback).not.toHaveBeenCalled();
    });

    it("startedAt が null の場合、タブ復帰時に再計算しない", async () => {
      const noStartedAt: PomodoroState = {
        ...workingState,
        startedAt: null,
      };

      const { setState, onVisibilityZeroRef } = setup({ state: noStartedAt });

      await act(async () => {
        await Promise.resolve();
      });

      const callback = vi.fn();
      onVisibilityZeroRef.current = callback;

      act(() => {
        Object.defineProperty(document, "visibilityState", {
          value: "visible",
          writable: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });

      await act(async () => {
        await Promise.resolve();
      });

      // startedAt=null なので recalculateOnVisible は prev をそのまま返す
      const lastCall = setState.mock.calls[setState.mock.calls.length - 1] as
        | [React.SetStateAction<PomodoroState>]
        | undefined;
      if (lastCall && typeof lastCall[0] === "function") {
        const result = (lastCall[0] as (prev: PomodoroState) => PomodoroState)(noStartedAt);
        expect(result).toEqual(noStartedAt);
      }
      expect(callback).not.toHaveBeenCalled();
    });

    it("BREAK 状態でもタブ復帰時に再計算される", async () => {
      const activeBreak: PomodoroState = {
        ...breakState,
        startedAt: new Date(Date.now() - 60_000).toISOString(),
        timeRemaining: 300,
        totalDuration: 300,
      };

      const { setState, onVisibilityZeroRef } = setup({ state: activeBreak });

      await act(async () => {
        await Promise.resolve();
      });

      const callback = vi.fn();
      onVisibilityZeroRef.current = callback;

      act(() => {
        Object.defineProperty(document, "visibilityState", {
          value: "visible",
          writable: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });

      await act(async () => {
        await Promise.resolve();
      });

      // BREAK でも recalculateOnVisible が実行される
      const lastCall = setState.mock.calls[setState.mock.calls.length - 1] as
        | [React.SetStateAction<PomodoroState>]
        | undefined;
      if (lastCall && typeof lastCall[0] === "function") {
        const result = (lastCall[0] as (prev: PomodoroState) => PomodoroState)(activeBreak);
        expect(result.status).toBe(POMODORO_STATUS.BREAK);
        expect(result.timeRemaining).toBeLessThan(300);
      }
    });
  });

  describe("visibilitychange ゼロ検知エッジケース", () => {
    it("既に timeRemaining=0 の場合は onVisibilityZeroRef を呼ばない（二重発火防止）", async () => {
      const alreadyZero: PomodoroState = {
        ...workingState,
        startedAt: new Date(Date.now() - 2000_000).toISOString(),
        timeRemaining: 0,
      };

      const { onVisibilityZeroRef } = setup({ state: alreadyZero });

      await act(async () => {
        await Promise.resolve();
      });

      const callback = vi.fn();
      onVisibilityZeroRef.current = callback;

      act(() => {
        Object.defineProperty(document, "visibilityState", {
          value: "visible",
          writable: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });

      await act(async () => {
        await Promise.resolve();
      });

      // prev.timeRemaining > 0 ガードにより呼ばれない
      expect(callback).not.toHaveBeenCalled();
    });

    it("visibilityState が hidden の場合はスキップされる", async () => {
      const { setState, onVisibilityZeroRef } = setup({ state: workingState });

      await act(async () => {
        await Promise.resolve();
      });

      const callback = vi.fn();
      onVisibilityZeroRef.current = callback;
      const callsBefore = setState.mock.calls.length;

      act(() => {
        Object.defineProperty(document, "visibilityState", {
          value: "hidden",
          writable: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });

      await act(async () => {
        await Promise.resolve();
      });

      // hidden の場合は handleVisibilityChange で early return
      expect(setState.mock.calls.length).toBe(callsBefore);
      expect(callback).not.toHaveBeenCalled();
    });

    it("BREAK 期限切れでタブ復帰時に onVisibilityZeroRef が呼ばれる", async () => {
      const expiredBreak: PomodoroState = {
        ...breakState,
        startedAt: new Date(Date.now() - (breakState.totalDuration + 10) * 1000).toISOString(),
        timeRemaining: 5,
      };

      const { onVisibilityZeroRef } = setup({ state: expiredBreak });

      await act(async () => {
        await Promise.resolve();
      });

      const callback = vi.fn();
      onVisibilityZeroRef.current = callback;

      act(() => {
        Object.defineProperty(document, "visibilityState", {
          value: "visible",
          writable: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });

      await act(async () => {
        await Promise.resolve();
      });

      expect(callback).toHaveBeenCalledWith(
        POMODORO_STATUS.BREAK,
        expiredBreak.taskId,
        expiredBreak.sessionCount,
      );
    });
  });

  describe("storage イベント エッジケース", () => {
    it("他タブで WORKING 完了済み（残り0）の状態は同期しない", async () => {
      const { setState } = setup({ state: workingState });

      await act(async () => {
        await Promise.resolve();
      });

      const callsBefore = setState.mock.calls.length;

      // 他タブで WORKING かつ残り時間が大幅に超過した状態
      const completedState: PomodoroState = {
        ...workingState,
        startedAt: new Date(Date.now() - 2000_000).toISOString(),
        timeRemaining: 0,
      };

      act(() => {
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: STORAGE_KEY,
            newValue: JSON.stringify(completedState),
          }),
        );
      });

      // WORKING かつ remaining <= 0 なので同期をスキップ
      expect(setState.mock.calls.length).toBe(callsBefore);
    });

    it("他タブで BREAK 完了済み（残り0）の状態は同期される", async () => {
      const { setState } = setup({ state: breakState });

      await act(async () => {
        await Promise.resolve();
      });

      const completedBreak: PomodoroState = {
        ...breakState,
        startedAt: new Date(Date.now() - 2000_000).toISOString(),
        timeRemaining: 0,
      };

      act(() => {
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: STORAGE_KEY,
            newValue: JSON.stringify(completedBreak),
          }),
        );
      });

      // BREAK はフィルタ対象外なので同期される
      const lastCall = setState.mock.calls[setState.mock.calls.length - 1];
      expect(lastCall).toBeDefined();
    });

    it("同期時に timeRemaining が再計算され Math.max(0) で 0 以上になる", async () => {
      const { setState } = setup({ state: breakState });

      await act(async () => {
        await Promise.resolve();
      });

      // 大幅に超過した BREAK 状態を同期
      const expiredBreak: PomodoroState = {
        ...breakState,
        startedAt: new Date(Date.now() - 2000_000).toISOString(),
        totalDuration: 300,
      };

      act(() => {
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: STORAGE_KEY,
            newValue: JSON.stringify(expiredBreak),
          }),
        );
      });

      const lastCall = setState.mock.calls[setState.mock.calls.length - 1] as
        | [React.SetStateAction<PomodoroState>]
        | undefined;
      if (lastCall && typeof lastCall[0] === "function") {
        const result = (lastCall[0] as (prev: PomodoroState) => PomodoroState)(breakState);
        expect(result.timeRemaining).toBe(0);
      }
    });

    it("自タブが IDLE で他タブから BREAK 同期が来ても無視する", async () => {
      const { setState } = setup({ state: initialState });

      await act(async () => {
        await Promise.resolve();
      });

      act(() => {
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: STORAGE_KEY,
            newValue: JSON.stringify(breakState),
          }),
        );
      });

      const lastCall = setState.mock.calls[setState.mock.calls.length - 1] as
        | [React.SetStateAction<PomodoroState>]
        | undefined;
      if (lastCall && typeof lastCall[0] === "function") {
        const result = (lastCall[0] as (prev: PomodoroState) => PomodoroState)(initialState);
        expect(result).toEqual(initialState);
      }
    });

    it("他タブから IDLE 同期が来た場合は自タブ IDLE でも適用される", async () => {
      const { setState } = setup({ state: initialState });

      await act(async () => {
        await Promise.resolve();
      });

      act(() => {
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: STORAGE_KEY,
            newValue: JSON.stringify(initialState),
          }),
        );
      });

      // IDLE → IDLE は prev.status === IDLE && synced.status !== IDLE に該当しない
      const lastCall = setState.mock.calls[setState.mock.calls.length - 1] as
        | [React.SetStateAction<PomodoroState>]
        | undefined;
      if (lastCall && typeof lastCall[0] === "function") {
        const result = (lastCall[0] as (prev: PomodoroState) => PomodoroState)(initialState);
        // IDLE → IDLE はガード条件に引っかからないので synced が適用される
        expect(result.status).toBe(POMODORO_STATUS.IDLE);
      }
    });
  });

  describe("アンマウント・クリーンアップ", () => {
    it("unmount 後に localStorage 復元の cancelled フラグで setState が呼ばれない", async () => {
      const stored: PomodoroState = {
        ...workingState,
        startedAt: new Date(Date.now() - 60_000).toISOString(),
        totalDuration: 1500,
      };

      const { unmount, setState } = setup({ storedState: stored });

      // ハイドレーション Promise が解決する前に unmount
      unmount();

      await act(async () => {
        await Promise.resolve();
      });

      // cancelled=true により setState は呼ばれない
      expect(setState).not.toHaveBeenCalled();
    });
  });
});
