"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import { NOTIFICATION_TYPE } from "../constants/notification";
import { SHORT_BREAK_MINUTES, WORK_MINUTES } from "../constants/pomodoro-settings";
import { createTimeEntryMutation } from "../hooks/mutation/createTimeEntryMutation";
import { usePomodoroHydration } from "../hooks/provider/usePomodoroHydration";
import { usePomodoroInterval } from "../hooks/provider/usePomodoroInterval";
import { usePomodoroNotification } from "../hooks/provider/usePomodoroNotification";
import { usePomodoroSession } from "../hooks/provider/usePomodoroSession";
import { useWakeLock } from "../hooks/provider/useWakeLock";
import { createPomodoroSchedule, deletePomodoroSchedule } from "../lib/pomodoro-schedule";
import { registerPushSubscription } from "../lib/push-subscription";

import type { FocusLevel } from "@external/dto/time-entry/time-entry.dto";

import { initialState, POMODORO_STATUS, PomodoroContext } from "./PomodoroContext";

import type { InterruptionReason, PomodoroState, PomodoroTask } from "./PomodoroContext";

// ────────────────────────────────────────
// ポモドーロのライフサイクル:
//   1. 開始 (startPomodoro)
//   2. 一時停止 / 再開 (pausePomodoro / resumePomodoro)
//   3. 作業完了 → 自動記録 (autoRecord) → 集中度入力 (updateFocusLevel)
//   4. 休憩 (startBreak)
//   5. 中断 (stopPomodoro → confirmInterruption)
// ────────────────────────────────────────

const WORK_DURATION = WORK_MINUTES * 60;
const SHORT_BREAK_DURATION = SHORT_BREAK_MINUTES * 60;

export const PomodoroProvider = ({ children }: { children: React.ReactNode }) => {
  // ── State ──
  const [state, setState] = useState<PomodoroState>(initialState);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [showCompletionModal, setShowCompletionModal] = useState<boolean>(false);
  const [isLiveCompletion, setIsLiveCompletion] = useState<boolean>(false);
  const [showInterruptionModal, setShowInterruptionModal] = useState<boolean>(false);
  const [interruptedMinutes, setInterruptedMinutes] = useState<number>(0);
  const [todayPomodoroCount, setTodayPomodoroCount] = useState<number>(0);
  const [autoRecordedEntryId, setAutoRecordedEntryId] = useState<string | null>(null);

  // ── Refs ──
  const sessionCompleteListenersRef = useRef<Set<() => void>>(new Set());
  const interruptionStateRef = useRef<{
    taskId: string;
    startedAt: string;
    durationMinutes: number;
  } | null>(null);

  // ── Provider 内部フック ──
  const { sessionStartRef, autoRecord, updateFocusLevel } = usePomodoroSession({
    state,
    setState,
    setTodayPomodoroCount,
    setAutoRecordedEntryId,
    onSessionCompleteListeners: sessionCompleteListenersRef,
  });

  const { fireNotification, scheduleNotification, cancelScheduledNotification } =
    usePomodoroNotification();

  const { isHydrated } = usePomodoroHydration({
    state,
    isPaused,
    setState,
    setIsPaused,
    setShowCompletionModal,
  });

  const { requestWakeLock, releaseWakeLock } = useWakeLock({ state, isPaused });

  const { clearTimer } = usePomodoroInterval({
    state,
    isPaused,
    isHydrated,
    showCompletionModal,
    fireNotification,
    autoRecord,
    setState,
    setShowCompletionModal,
    setIsLiveCompletion,
  });

  // ── ヘルパー ──
  const resetTimer = useCallback(() => {
    clearTimer();
    cancelScheduledNotification();
    deletePomodoroSchedule();
    releaseWakeLock();
    setState(initialState);
    setIsPaused(false);
    setShowCompletionModal(false);
    setAutoRecordedEntryId(null);
    sessionStartRef.current = null;
  }, [clearTimer, cancelScheduledNotification, releaseWakeLock]);

  const clearInterruptionState = useCallback(() => {
    interruptionStateRef.current = null;
    setShowInterruptionModal(false);
    setInterruptedMinutes(0);
  }, []);

  // ── 1. 開始 ──

  const startPomodoro = useCallback(
    (task: PomodoroTask) => {
      if (typeof Notification !== "undefined" && Notification.permission === "default") {
        Notification.requestPermission();
      }

      const now = new Date();
      const nowIso = now.toISOString();
      sessionStartRef.current = nowIso;
      setAutoRecordedEntryId(null);
      setState({
        status: POMODORO_STATUS.WORKING as typeof POMODORO_STATUS.WORKING,
        taskId: task.id,
        taskTitle: task.title,
        goalId: task.goalId,
        goalColor: task.goalColor,
        timeRemaining: WORK_DURATION,
        totalDuration: WORK_DURATION,
        sessionCount: 0,
        startedAt: nowIso,
      });
      setIsPaused(false);
      setShowCompletionModal(false);
      scheduleNotification(NOTIFICATION_TYPE.WORKING_COMPLETE, WORK_DURATION * 1000);
      requestWakeLock();

      // サーバーサイド Push 通知: Subscription 登録 + スケジュール作成
      registerPushSubscription();
      const notifyAt = new Date(now.getTime() + WORK_DURATION * 1000).toISOString();
      createPomodoroSchedule(task.id, notifyAt);
    },
    [scheduleNotification, requestWakeLock],
  );

  // ── 2. 一時停止 / 再開 ──

  const pausePomodoro = useCallback(() => {
    setIsPaused(true);
    setState((prev) => ({ ...prev, startedAt: null }));
    cancelScheduledNotification();
    deletePomodoroSchedule();
    releaseWakeLock();
  }, [cancelScheduledNotification, releaseWakeLock]);

  const resumePomodoro = useCallback(() => {
    setState((prev) => {
      const now = new Date();
      const elapsed = prev.totalDuration - prev.timeRemaining;
      const resumeAt = new Date(now.getTime() - elapsed * 1000);
      // 残り時間で SW 通知を再予約
      const statusType =
        prev.status === POMODORO_STATUS.WORKING
          ? NOTIFICATION_TYPE.WORKING_COMPLETE
          : NOTIFICATION_TYPE.BREAK_COMPLETE;
      scheduleNotification(statusType, prev.timeRemaining * 1000);

      // サーバーサイドのスケジュールを残り時間で再作成
      if (prev.status === POMODORO_STATUS.WORKING && prev.taskId) {
        const notifyAt = new Date(now.getTime() + prev.timeRemaining * 1000).toISOString();
        createPomodoroSchedule(prev.taskId, notifyAt);
      }

      return { ...prev, startedAt: resumeAt.toISOString() };
    });
    setIsPaused(false);
    requestWakeLock();
  }, [scheduleNotification, requestWakeLock]);

  const dismissCompletionModal = useCallback(() => {
    setShowCompletionModal(false);
    setIsLiveCompletion(false);
    setAutoRecordedEntryId(null);
    // 自動記録済みなので WORKING+timeRemaining=0 のままの場合は IDLE に遷移
    setState((prev) => {
      if (prev.status === POMODORO_STATUS.WORKING && prev.timeRemaining === 0) {
        return {
          ...prev,
          status: POMODORO_STATUS.IDLE as typeof POMODORO_STATUS.IDLE,
          startedAt: null,
        };
      }
      return prev;
    });
  }, []);

  // ── 4. 休憩 ──

  const startBreak = useCallback(() => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      status: POMODORO_STATUS.BREAK as typeof POMODORO_STATUS.BREAK,
      timeRemaining: SHORT_BREAK_DURATION,
      totalDuration: SHORT_BREAK_DURATION,
      startedAt: now,
    }));
    setIsPaused(false);
    scheduleNotification(NOTIFICATION_TYPE.BREAK_COMPLETE, SHORT_BREAK_DURATION * 1000);
  }, [scheduleNotification]);

  const stopBreak = useCallback(() => {
    resetTimer();
  }, [resetTimer]);

  // ── 5. 中断 ──

  const stopPomodoro = useCallback(() => {
    if (state.status !== POMODORO_STATUS.WORKING) return;

    const elapsedSeconds = state.totalDuration - state.timeRemaining;
    const minutes = Math.max(1, Math.round(elapsedSeconds / 60));
    const startedAt =
      sessionStartRef.current ?? new Date(Date.now() - elapsedSeconds * 1000).toISOString();

    if (state.taskId) {
      interruptionStateRef.current = {
        taskId: state.taskId,
        startedAt,
        durationMinutes: minutes,
      };
    }

    setInterruptedMinutes(minutes);
    setShowInterruptionModal(true);
    resetTimer();
  }, [state.status, state.totalDuration, state.timeRemaining, state.taskId, resetTimer]);

  const confirmInterruption = useCallback(
    async (saveEntry: boolean, reason: InterruptionReason | null, focusLevel: FocusLevel) => {
      if (saveEntry && interruptionStateRef.current) {
        const { taskId, startedAt, durationMinutes } = interruptionStateRef.current;
        await createTimeEntryMutation({
          taskId,
          startedAt,
          endedAt: new Date().toISOString(),
          durationMinutes,
          focusLevel,
          sessionType: "pomodoro",
          completed: false,
          interruptionReason: reason,
        });
        sessionCompleteListenersRef.current.forEach((cb) => cb());
        toast.success(`作業時間を記録しました（${durationMinutes}分）`);
      } else {
        toast("記録せずに終了しました");
      }
      clearInterruptionState();
    },
    [clearInterruptionState],
  );

  const dismissInterruptionModal = useCallback(() => {
    clearInterruptionState();
  }, [clearInterruptionState]);

  // ── リスナー登録 ──

  const onSessionComplete = useCallback((callback: () => void) => {
    sessionCompleteListenersRef.current.add(callback);
    return () => {
      sessionCompleteListenersRef.current.delete(callback);
    };
  }, []);

  // ── Provider ──

  return (
    <PomodoroContext.Provider
      value={{
        state,
        isPaused,
        showCompletionModal,
        isLiveCompletion,
        showInterruptionModal,
        interruptedMinutes,
        todayPomodoroCount,
        autoRecordedEntryId,
        startPomodoro,
        pausePomodoro,
        resumePomodoro,
        stopPomodoro,
        stopBreak,
        updateFocusLevel,
        dismissCompletionModal,
        startBreak,
        confirmInterruption,
        dismissInterruptionModal,
        onSessionComplete,
      }}
    >
      {children}
    </PomodoroContext.Provider>
  );
};
