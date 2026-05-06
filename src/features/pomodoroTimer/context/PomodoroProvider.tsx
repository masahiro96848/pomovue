"use client";

import { useCallback, useRef, useState } from "react";

import { SHORT_BREAK_MINUTES, WORK_MINUTES } from "../constants/pomodoro-settings";
import { createTimeEntryMutation } from "../hooks/mutation/createTimeEntryMutation";
import { usePomodoroHydration } from "../hooks/provider/usePomodoroHydration";
import { usePomodoroInterval } from "../hooks/provider/usePomodoroInterval";
import { usePomodoroNotification } from "../hooks/provider/usePomodoroNotification";

import type { CreateTimeEntryInput, FocusLevel } from "@external/dto/time-entry/time-entry.dto";

import { initialState, POMODORO_STATUS, PomodoroContext } from "./PomodoroContext";

import type { InterruptionReason, PomodoroState, PomodoroTask } from "./PomodoroContext";

// ────────────────────────────────────────
// ポモドーロのライフサイクル:
//   1. 開始 (startPomodoro)
//   2. 一時停止 / 再開 (pausePomodoro / resumePomodoro)
//   3. 作業完了 → 集中度記録 (completeSession)
//   4. 休憩 (startBreak / skipBreak / extendBreak / shortenBreak)
//   5. 中断 (stopPomodoro → confirmInterruption)
// ────────────────────────────────────────

const WORK_DURATION = WORK_MINUTES * 60;
const SHORT_BREAK_DURATION = SHORT_BREAK_MINUTES * 60;
const BREAK_ADJUST_COOLDOWN = 300;

export const PomodoroProvider = ({ children }: { children: React.ReactNode }) => {
  // ── State ──
  const [state, setState] = useState<PomodoroState>(initialState);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [showCompletionModal, setShowCompletionModal] = useState<boolean>(false);
  const [isLiveCompletion, setIsLiveCompletion] = useState<boolean>(false);
  const [showInterruptionModal, setShowInterruptionModal] = useState<boolean>(false);
  const [interruptedMinutes, setInterruptedMinutes] = useState<number>(0);
  const [todayPomodoroCount, setTodayPomodoroCount] = useState<number>(0);

  // ── Refs ──
  const sessionStartRef = useRef<string | null>(null);
  const sessionCompleteListenersRef = useRef<Set<() => void>>(new Set());
  const interruptionStateRef = useRef<{
    taskId: string;
    startedAt: string;
    durationMinutes: number;
  } | null>(null);
  const lastBreakAdjustRef = useRef<number>(0);

  // ── Provider 内部フック ──
  const { fireNotification } = usePomodoroNotification();

  const { isHydrated } = usePomodoroHydration({
    state,
    isPaused,
    setState,
    setIsPaused,
    setShowCompletionModal,
  });

  const { clearTimer } = usePomodoroInterval({
    state,
    isPaused,
    isHydrated,
    showCompletionModal,
    fireNotification,
    setState,
    setShowCompletionModal,
    setIsLiveCompletion,
  });

  // ── ヘルパー ──
  const resetTimer = useCallback(() => {
    clearTimer();
    setState(initialState);
    setIsPaused(false);
    setShowCompletionModal(false);
    sessionStartRef.current = null;
  }, [clearTimer]);

  const saveTimeEntry = useCallback(async (entry: CreateTimeEntryInput) => {
    await createTimeEntryMutation(entry);
    sessionCompleteListenersRef.current.forEach((cb) => cb());
  }, []);

  const clearInterruptionState = useCallback(() => {
    interruptionStateRef.current = null;
    setShowInterruptionModal(false);
    setInterruptedMinutes(0);
  }, []);

  const canAdjustBreak = useCallback((): boolean => {
    if (state.status !== POMODORO_STATUS.BREAK) return false;
    const now = Date.now();
    if (now - lastBreakAdjustRef.current < BREAK_ADJUST_COOLDOWN) return false;
    lastBreakAdjustRef.current = now;
    return true;
  }, [state.status]);

  // ── 1. 開始 ──

  const startPomodoro = useCallback((task: PomodoroTask) => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission();
    }

    const now = new Date().toISOString();
    sessionStartRef.current = now;
    setState({
      status: POMODORO_STATUS.WORKING as typeof POMODORO_STATUS.WORKING,
      taskId: task.id,
      taskTitle: task.title,
      goalId: task.goalId,
      goalColor: task.goalColor,
      timeRemaining: WORK_DURATION,
      totalDuration: WORK_DURATION,
      sessionCount: 0,
      startedAt: now,
    });
    setIsPaused(false);
    setShowCompletionModal(false);
  }, []);

  // ── 2. 一時停止 / 再開 ──

  const pausePomodoro = useCallback(() => {
    setIsPaused(true);
    setState((prev) => ({ ...prev, startedAt: null }));
  }, []);

  const resumePomodoro = useCallback(() => {
    setState((prev) => {
      const now = new Date();
      const elapsed = prev.totalDuration - prev.timeRemaining;
      const resumeAt = new Date(now.getTime() - elapsed * 1000);
      return { ...prev, startedAt: resumeAt.toISOString() };
    });
    setIsPaused(false);
  }, []);

  // ── 3. 作業完了 → 集中度記録 ──

  const completeSession = useCallback(
    async (focusLevel: FocusLevel | null) => {
      const newCount = state.sessionCount + 1;
      const startedAt =
        sessionStartRef.current ?? new Date(Date.now() - WORK_DURATION * 1000).toISOString();

      if (state.taskId) {
        await saveTimeEntry({
          taskId: state.taskId,
          startedAt,
          endedAt: new Date().toISOString(),
          durationMinutes: WORK_MINUTES,
          focusLevel,
          sessionType: "pomodoro",
          completed: true,
        });
      }

      setTodayPomodoroCount((prev) => prev + 1);

      setState((prev) => ({
        ...prev,
        status: POMODORO_STATUS.IDLE as typeof POMODORO_STATUS.IDLE,
        timeRemaining: 0,
        totalDuration: 0,
        sessionCount: newCount,
        startedAt: null,
      }));
      sessionStartRef.current = null;
    },
    [state.sessionCount, state.taskId, saveTimeEntry],
  );

  const dismissCompletionModal = useCallback(() => {
    setShowCompletionModal(false);
    setIsLiveCompletion(false);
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
  }, []);

  const skipBreak = useCallback(() => {
    if (state.status !== POMODORO_STATUS.BREAK) return;
    const now = new Date().toISOString();
    sessionStartRef.current = now;
    setState((prev) => ({
      ...prev,
      status: POMODORO_STATUS.WORKING as typeof POMODORO_STATUS.WORKING,
      timeRemaining: WORK_DURATION,
      totalDuration: WORK_DURATION,
      startedAt: now,
    }));
  }, [state.status]);

  const extendBreak = useCallback(() => {
    if (!canAdjustBreak()) return;
    const extension = 5 * 60;
    setState((prev) => ({
      ...prev,
      timeRemaining: prev.timeRemaining + extension,
      totalDuration: prev.totalDuration + extension,
    }));
  }, [canAdjustBreak]);

  const shortenBreak = useCallback(() => {
    if (!canAdjustBreak()) return;
    const reduction = 2 * 60;
    setState((prev) => ({
      ...prev,
      timeRemaining: Math.max(60, prev.timeRemaining - reduction),
      totalDuration: Math.max(60, prev.totalDuration - reduction),
    }));
  }, [canAdjustBreak]);

  // ── 5. 中断 ──

  const stopPomodoro = useCallback(() => {
    if (state.status === POMODORO_STATUS.WORKING) {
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
    }

    resetTimer();
  }, [state.status, state.totalDuration, state.timeRemaining, state.taskId, resetTimer]);

  const confirmInterruption = useCallback(
    async (saveEntry: boolean, reason: InterruptionReason | null, focusLevel: FocusLevel) => {
      if (saveEntry && interruptionStateRef.current) {
        const { taskId, startedAt, durationMinutes } = interruptionStateRef.current;
        await saveTimeEntry({
          taskId,
          startedAt,
          endedAt: new Date().toISOString(),
          durationMinutes,
          focusLevel,
          sessionType: "pomodoro",
          completed: false,
          interruptionReason: reason,
        });
      }
      clearInterruptionState();
    },
    [saveTimeEntry, clearInterruptionState],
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
        startPomodoro,
        pausePomodoro,
        resumePomodoro,
        stopPomodoro,
        completeSession,
        dismissCompletionModal,
        startBreak,
        skipBreak,
        extendBreak,
        shortenBreak,
        confirmInterruption,
        dismissInterruptionModal,
        onSessionComplete,
      }}
    >
      {children}
    </PomodoroContext.Provider>
  );
};
