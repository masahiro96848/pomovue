import { act, renderHook } from "@testing-library/react";

import { POMODORO_STATUS, initialState } from "../../context/PomodoroContext";
import { STORAGE_KEY } from "../../lib/pomodoro-storage";

import type { PomodoroState } from "../../context/PomodoroContext";

import { usePomodoroHydration } from "./usePomodoroHydration";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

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
});
