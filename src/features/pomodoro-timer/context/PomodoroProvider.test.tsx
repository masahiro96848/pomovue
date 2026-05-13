import { act, renderHook } from "@testing-library/react";
import { useContext } from "react";

import { SHORT_BREAK_MINUTES, WORK_MINUTES } from "../constants/pomodoro-settings";

import { POMODORO_STATUS, PomodoroContext } from "./PomodoroContext";
import { PomodoroProvider } from "./PomodoroProvider";

import type { PomodoroContextValue, PomodoroState, PomodoroTask } from "./PomodoroContext";

// ─── vi.hoisted: モック関数・ref をモックファクトリより先に生成 ───

const mocks = vi.hoisted(() => ({
  clearTimer: vi.fn(),
  requestWakeLock: vi.fn(),
  releaseWakeLock: vi.fn(),
  fireNotification: vi.fn(),
  autoRecord: vi.fn().mockResolvedValue(undefined),
  updateFocusLevel: vi.fn().mockResolvedValue(undefined),
  resetAutoRecordRef: vi.fn(),
  sessionStartRef: { current: null as string | null },
  createPomodoroSchedule: vi.fn().mockResolvedValue(undefined),
  deletePomodoroSchedule: vi.fn().mockResolvedValue(undefined),
  registerPushSubscription: vi.fn().mockResolvedValue("fcm-token-id"),
  createTimeEntryMutation: vi.fn().mockResolvedValue("entry-1"),
  fetchTodayPomodoroStats: vi.fn().mockResolvedValue({ completedCount: 3 }),
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
  // Provider 内部の setState / setShowCompletionModal をキャプチャ
  capturedSetState: null as React.Dispatch<React.SetStateAction<{ [key: string]: unknown }>> | null,
  capturedSetShowCompletionModal: null as React.Dispatch<React.SetStateAction<boolean>> | null,
}));

// ─── Provider Hook モック ───

vi.mock("../hooks/provider/usePomodoroSession", () => ({
  usePomodoroSession: () => ({
    sessionStartRef: mocks.sessionStartRef,
    autoRecord: mocks.autoRecord,
    updateFocusLevel: mocks.updateFocusLevel,
    resetAutoRecordRef: mocks.resetAutoRecordRef,
  }),
}));

vi.mock("../hooks/provider/usePomodoroNotification", () => ({
  usePomodoroNotification: () => ({
    fireNotification: mocks.fireNotification,
  }),
}));

vi.mock("../hooks/provider/usePomodoroHydration", () => ({
  usePomodoroHydration: (params: Record<string, unknown>) => {
    mocks.capturedSetState = params.setState as typeof mocks.capturedSetState;
    mocks.capturedSetShowCompletionModal =
      params.setShowCompletionModal as typeof mocks.capturedSetShowCompletionModal;
    return { isHydrated: true };
  },
}));

vi.mock("../hooks/provider/useWakeLock", () => ({
  useWakeLock: () => ({
    requestWakeLock: mocks.requestWakeLock,
    releaseWakeLock: mocks.releaseWakeLock,
  }),
}));

vi.mock("../hooks/provider/usePomodoroInterval", () => ({
  usePomodoroInterval: () => ({
    clearTimer: mocks.clearTimer,
  }),
}));

// ─── 外部依存モック ───

vi.mock("../lib/pomodoro-schedule", () => ({
  createPomodoroSchedule: (...args: unknown[]) => mocks.createPomodoroSchedule(...args),
  deletePomodoroSchedule: (...args: unknown[]) => mocks.deletePomodoroSchedule(...args),
}));

vi.mock("../lib/push-subscription", () => ({
  registerPushSubscription: (...args: unknown[]) => mocks.registerPushSubscription(...args),
}));

vi.mock("../hooks/mutation/createTimeEntryMutation", () => ({
  createTimeEntryMutation: (...args: unknown[]) => mocks.createTimeEntryMutation(...args),
}));

vi.mock("@features/tasks/hooks/query/useGetTodayPomodoroStats", () => ({
  fetchTodayPomodoroStats: (...args: unknown[]) => mocks.fetchTodayPomodoroStats(...args),
}));

vi.mock("sonner", () => ({
  toast: mocks.toast,
}));

// ─── テスト用定数 ───

const WORK_DURATION = WORK_MINUTES * 60;
const SHORT_BREAK_DURATION = SHORT_BREAK_MINUTES * 60;

const task: PomodoroTask = {
  id: "task-1",
  title: "テストタスク",
  goalId: "goal-1",
  goalColor: "#3b82f6",
};

// ─── Notification API モック ───

const mockRequestPermission = vi.fn().mockResolvedValue("granted");

beforeAll(() => {
  Object.defineProperty(globalThis, "Notification", {
    value: {
      permission: "granted",
      requestPermission: mockRequestPermission,
    },
    writable: true,
    configurable: true,
  });
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.sessionStartRef.current = null;
  mocks.registerPushSubscription.mockResolvedValue("fcm-token-id");
  mocks.createTimeEntryMutation.mockResolvedValue("entry-1");
  mocks.fetchTodayPomodoroStats.mockResolvedValue({ completedCount: 3 });
  (Notification as unknown as { permission: string }).permission = "granted";
});

// ─── ヘルパー ───

const useTestContext = (): PomodoroContextValue => {
  const context = useContext(PomodoroContext);
  if (!context) throw new Error("No PomodoroContext");
  return context;
};

const setup = async (): Promise<{
  result: { current: PomodoroContextValue };
  unmount: () => void;
}> => {
  const hook = renderHook(useTestContext, {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <PomodoroProvider>{children}</PomodoroProvider>
    ),
  });

  // マウント時の fetchTodayPomodoroStats Promise をフラッシュ
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });

  return hook;
};

/** startPomodoro を呼び、Promise チェーンをフラッシュする */
const startAndFlush = async (
  result: { current: PomodoroContextValue },
  pomodoroTask: PomodoroTask = task,
): Promise<void> => {
  await act(async () => {
    result.current.startPomodoro(pomodoroTask);
  });
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
};

// ─── テスト ───

describe("PomodoroProvider", () => {
  describe("初期状態", () => {
    it("マウント時に fetchTodayPomodoroStats で todayPomodoroCount が設定される", async () => {
      const { result } = await setup();

      expect(mocks.fetchTodayPomodoroStats).toHaveBeenCalledTimes(1);
      expect(result.current.todayPomodoroCount).toBe(3);
    });
  });

  // ── startPomodoro ──

  describe("startPomodoro", () => {
    it("state が WORKING に遷移しタスク情報・タイマーが設定される", async () => {
      const { result } = await setup();

      await startAndFlush(result);

      expect(result.current.state.status).toBe(POMODORO_STATUS.WORKING);
      expect(result.current.state.taskId).toBe("task-1");
      expect(result.current.state.taskTitle).toBe("テストタスク");
      expect(result.current.state.goalId).toBe("goal-1");
      expect(result.current.state.goalColor).toBe("#3b82f6");
      expect(result.current.state.timeRemaining).toBe(WORK_DURATION);
      expect(result.current.state.totalDuration).toBe(WORK_DURATION);
      expect(result.current.state.startedAt).toBeTruthy();
      expect(result.current.isPaused).toBe(false);
    });

    it("sessionStartRef に ISO 文字列が保存され resetAutoRecordRef が呼ばれる", async () => {
      const { result } = await setup();

      await startAndFlush(result);

      expect(mocks.sessionStartRef.current).toBeTruthy();
      expect(mocks.resetAutoRecordRef).toHaveBeenCalledTimes(1);
    });

    it("autoRecordedEntryId が null にリセットされる", async () => {
      const { result } = await setup();

      await startAndFlush(result);

      expect(result.current.autoRecordedEntryId).toBeNull();
    });

    it("permission=default の場合 Notification.requestPermission が呼ばれる", async () => {
      (Notification as unknown as { permission: string }).permission = "default";
      const { result } = await setup();

      await startAndFlush(result);

      expect(mockRequestPermission).toHaveBeenCalledTimes(1);
    });

    it("permission=granted の場合 requestPermission は呼ばれない", async () => {
      const { result } = await setup();

      await startAndFlush(result);

      expect(mockRequestPermission).not.toHaveBeenCalled();
    });

    it("registerPushSubscription → createPomodoroSchedule が呼ばれる", async () => {
      const { result } = await setup();

      await startAndFlush(result);

      expect(mocks.registerPushSubscription).toHaveBeenCalledTimes(1);
      expect(mocks.createPomodoroSchedule).toHaveBeenCalledWith(
        "task-1",
        expect.any(String),
        "fcm-token-id",
      );
    });

    it("requestWakeLock が呼ばれる", async () => {
      const { result } = await setup();

      await startAndFlush(result);

      expect(mocks.requestWakeLock).toHaveBeenCalledTimes(1);
    });
  });

  // ── pausePomodoro ──

  describe("pausePomodoro", () => {
    it("isPaused=true, startedAt=null に設定される", async () => {
      const { result } = await setup();
      await startAndFlush(result);

      act(() => {
        result.current.pausePomodoro();
      });

      expect(result.current.isPaused).toBe(true);
      expect(result.current.state.startedAt).toBeNull();
    });

    it("deletePomodoroSchedule と releaseWakeLock が呼ばれる", async () => {
      const { result } = await setup();
      await startAndFlush(result);
      mocks.deletePomodoroSchedule.mockClear();

      act(() => {
        result.current.pausePomodoro();
      });

      expect(mocks.deletePomodoroSchedule).toHaveBeenCalledTimes(1);
      expect(mocks.releaseWakeLock).toHaveBeenCalled();
    });
  });

  // ── resumePomodoro ──

  describe("resumePomodoro", () => {
    it("startedAt が逆算され isPaused=false になる", async () => {
      const { result } = await setup();
      await startAndFlush(result);

      act(() => {
        result.current.pausePomodoro();
      });

      act(() => {
        result.current.resumePomodoro();
      });

      expect(result.current.isPaused).toBe(false);
      expect(result.current.state.startedAt).toBeTruthy();
      // elapsed = totalDuration - timeRemaining = 0 → resumeAt ≈ now
      const resumeTime = new Date(result.current.state.startedAt!).getTime();
      expect(Math.abs(resumeTime - Date.now())).toBeLessThan(2000);
    });

    it("WORKING + taskId ありで FCM スケジュールが再登録される", async () => {
      const { result } = await setup();
      await startAndFlush(result);
      mocks.createPomodoroSchedule.mockClear();

      act(() => {
        result.current.pausePomodoro();
      });

      act(() => {
        result.current.resumePomodoro();
      });

      expect(mocks.createPomodoroSchedule).toHaveBeenCalledTimes(1);
      expect(mocks.requestWakeLock).toHaveBeenCalled();
    });

    it("BREAK 状態では FCM スケジュールを登録しない", async () => {
      const { result } = await setup();
      await startAndFlush(result);

      act(() => {
        result.current.startBreak();
      });

      act(() => {
        result.current.pausePomodoro();
      });

      mocks.createPomodoroSchedule.mockClear();

      act(() => {
        result.current.resumePomodoro();
      });

      expect(mocks.createPomodoroSchedule).not.toHaveBeenCalled();
    });
  });

  // ── stopPomodoro ──

  describe("stopPomodoro", () => {
    it("中断モーダルが表示され interruptedMinutes が設定される", async () => {
      const { result } = await setup();
      await startAndFlush(result);

      act(() => {
        result.current.stopPomodoro();
      });

      expect(result.current.showInterruptionModal).toBe(true);
      // totalDuration=120, timeRemaining=120, elapsed=0 → Math.max(1, 0)=1
      expect(result.current.interruptedMinutes).toBe(1);
    });

    it("経過時間に応じた interruptedMinutes が計算される", async () => {
      const { result } = await setup();
      await startAndFlush(result);

      // timeRemaining を 30 に変更（elapsed = 90秒 → Math.round(90/60)=2）
      act(() => {
        mocks.capturedSetState((prev: PomodoroState) => ({ ...prev, timeRemaining: 30 }));
      });

      act(() => {
        result.current.stopPomodoro();
      });

      expect(result.current.interruptedMinutes).toBe(2);
    });

    it("resetTimer が呼ばれる（clearTimer + deletePomodoroSchedule + releaseWakeLock）", async () => {
      const { result } = await setup();
      await startAndFlush(result);
      mocks.clearTimer.mockClear();
      mocks.deletePomodoroSchedule.mockClear();

      act(() => {
        result.current.stopPomodoro();
      });

      expect(mocks.clearTimer).toHaveBeenCalledTimes(1);
      expect(mocks.deletePomodoroSchedule).toHaveBeenCalled();
      expect(mocks.releaseWakeLock).toHaveBeenCalled();
    });

    it("IDLE 状態での中断は無視される", async () => {
      const { result } = await setup();

      act(() => {
        result.current.stopPomodoro();
      });

      expect(result.current.showInterruptionModal).toBe(false);
      expect(mocks.clearTimer).not.toHaveBeenCalled();
    });

    it("taskId=null の場合 interruptionState が保存されない", async () => {
      const { result } = await setup();

      // WORKING + taskId=null に設定
      act(() => {
        mocks.capturedSetState({
          status: POMODORO_STATUS.WORKING as typeof POMODORO_STATUS.WORKING,
          taskId: null,
          taskTitle: "",
          goalId: null,
          goalColor: null,
          timeRemaining: 100,
          totalDuration: WORK_DURATION,
          sessionCount: 0,
          startedAt: new Date().toISOString(),
        });
      });

      act(() => {
        result.current.stopPomodoro();
      });

      // interruptionState=null → 記録なし
      await act(async () => {
        await result.current.confirmInterruption(true, "self", "high");
      });

      expect(mocks.createTimeEntryMutation).not.toHaveBeenCalled();
      expect(mocks.toast).toHaveBeenCalledWith("記録せずに終了しました");
    });
  });

  // ── confirmInterruption ──

  describe("confirmInterruption", () => {
    /** startPomodoro → stopPomodoro の共通セットアップ */
    const setupWithInterruption = async (): ReturnType<typeof setup> => {
      const hook = await setup();
      await startAndFlush(hook.result);

      act(() => {
        hook.result.current.stopPomodoro();
      });

      return hook;
    };

    it("saveEntry=true で createTimeEntryMutation が呼ばれ toast.success が表示される", async () => {
      const { result } = await setupWithInterruption();

      await act(async () => {
        await result.current.confirmInterruption(true, "self", "high");
      });

      expect(mocks.createTimeEntryMutation).toHaveBeenCalledTimes(1);
      expect(mocks.createTimeEntryMutation).toHaveBeenCalledWith(
        expect.objectContaining({
          taskId: "task-1",
          sessionType: "pomodoro",
          completed: false,
          interruptionReason: "self",
          focusLevel: "high",
        }),
      );
      expect(mocks.toast.success).toHaveBeenCalled();
    });

    it("saveEntry=false で記録せず toast のみ表示される", async () => {
      const { result } = await setupWithInterruption();

      await act(async () => {
        await result.current.confirmInterruption(false, null, "medium");
      });

      expect(mocks.createTimeEntryMutation).not.toHaveBeenCalled();
      expect(mocks.toast).toHaveBeenCalledWith("記録せずに終了しました");
    });

    it("記録後に中断状態がクリアされる", async () => {
      const { result } = await setupWithInterruption();

      await act(async () => {
        await result.current.confirmInterruption(true, "external", "low");
      });

      expect(result.current.showInterruptionModal).toBe(false);
      expect(result.current.interruptedMinutes).toBe(0);
    });

    it("interruptionState=null の場合、記録せずに終了する", async () => {
      const { result } = await setup();

      // stopPomodoro を呼ばずに直接 confirmInterruption
      await act(async () => {
        await result.current.confirmInterruption(true, "self", "high");
      });

      expect(mocks.createTimeEntryMutation).not.toHaveBeenCalled();
      expect(mocks.toast).toHaveBeenCalledWith("記録せずに終了しました");
    });
  });

  // ── dismissCompletionModal ──

  describe("dismissCompletionModal", () => {
    it("showCompletionModal=false, isLiveCompletion=false になる", async () => {
      const { result } = await setup();

      act(() => {
        mocks.capturedSetShowCompletionModal(true);
      });

      expect(result.current.showCompletionModal).toBe(true);

      act(() => {
        result.current.dismissCompletionModal();
      });

      expect(result.current.showCompletionModal).toBe(false);
      expect(result.current.isLiveCompletion).toBe(false);
    });

    it("WORKING + timeRemaining=0 のとき IDLE に遷移する", async () => {
      const { result } = await setup();

      act(() => {
        mocks.capturedSetState({
          status: POMODORO_STATUS.WORKING as typeof POMODORO_STATUS.WORKING,
          taskId: "task-1",
          taskTitle: "テスト",
          goalId: null,
          goalColor: null,
          timeRemaining: 0,
          totalDuration: WORK_DURATION,
          sessionCount: 1,
          startedAt: null,
        });
        mocks.capturedSetShowCompletionModal(true);
      });

      act(() => {
        result.current.dismissCompletionModal();
      });

      expect(result.current.state.status).toBe(POMODORO_STATUS.IDLE);
      expect(result.current.state.startedAt).toBeNull();
    });

    it("BREAK 状態では IDLE に遷移しない", async () => {
      const { result } = await setup();

      act(() => {
        mocks.capturedSetState({
          status: POMODORO_STATUS.BREAK as typeof POMODORO_STATUS.BREAK,
          taskId: "task-1",
          taskTitle: "テスト",
          goalId: null,
          goalColor: null,
          timeRemaining: 30,
          totalDuration: SHORT_BREAK_DURATION,
          sessionCount: 1,
          startedAt: new Date().toISOString(),
        });
      });

      act(() => {
        result.current.dismissCompletionModal();
      });

      expect(result.current.state.status).toBe(POMODORO_STATUS.BREAK);
    });

    it("autoRecordedEntryId が null にリセットされる", async () => {
      const { result } = await setup();

      act(() => {
        result.current.dismissCompletionModal();
      });

      expect(result.current.autoRecordedEntryId).toBeNull();
    });
  });

  // ── startBreak / stopBreak ──

  describe("startBreak / stopBreak", () => {
    it("休憩開始で BREAK に遷移し timeRemaining・startedAt が設定される", async () => {
      const { result } = await setup();
      await startAndFlush(result);

      act(() => {
        result.current.startBreak();
      });

      expect(result.current.state.status).toBe(POMODORO_STATUS.BREAK);
      expect(result.current.state.timeRemaining).toBe(SHORT_BREAK_DURATION);
      expect(result.current.state.totalDuration).toBe(SHORT_BREAK_DURATION);
      expect(result.current.state.startedAt).toBeTruthy();
      expect(result.current.isPaused).toBe(false);
    });

    it("休憩停止で resetTimer が呼ばれ IDLE に戻る", async () => {
      const { result } = await setup();
      await startAndFlush(result);
      mocks.clearTimer.mockClear();

      act(() => {
        result.current.startBreak();
      });

      act(() => {
        result.current.stopBreak();
      });

      expect(mocks.clearTimer).toHaveBeenCalledTimes(1);
      expect(result.current.state.status).toBe(POMODORO_STATUS.IDLE);
    });
  });

  // ── onSessionComplete ──

  describe("onSessionComplete", () => {
    it("リスナーを登録し confirmInterruption で実行される", async () => {
      const { result } = await setup();
      const listener = vi.fn();

      act(() => {
        result.current.onSessionComplete(listener);
      });

      await startAndFlush(result);

      act(() => {
        result.current.stopPomodoro();
      });

      await act(async () => {
        await result.current.confirmInterruption(true, "self", "high");
      });

      expect(listener).toHaveBeenCalledTimes(1);
    });

    it("unsubscribe でリスナーが解除される", async () => {
      const { result } = await setup();
      const listener = vi.fn();

      let unsubscribe: (() => void) | undefined;
      act(() => {
        unsubscribe = result.current.onSessionComplete(listener);
      });

      act(() => {
        unsubscribe!();
      });

      await startAndFlush(result);

      act(() => {
        result.current.stopPomodoro();
      });

      await act(async () => {
        await result.current.confirmInterruption(true, "self", "high");
      });

      expect(listener).not.toHaveBeenCalled();
    });
  });

  // ── dismissInterruptionModal ──

  describe("dismissInterruptionModal", () => {
    it("中断モーダルが閉じられ interruptedMinutes がリセットされる", async () => {
      const { result } = await setup();
      await startAndFlush(result);

      act(() => {
        result.current.stopPomodoro();
      });

      expect(result.current.showInterruptionModal).toBe(true);

      act(() => {
        result.current.dismissInterruptionModal();
      });

      expect(result.current.showInterruptionModal).toBe(false);
      expect(result.current.interruptedMinutes).toBe(0);
    });
  });
});
