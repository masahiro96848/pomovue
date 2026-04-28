"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { loadPomodoroSettings } from "../constants/pomodoro-settings";
import { createTimeEntry } from "../hooks/mutation/useCreateTimeEntry";
import {
  loadState,
  recalculateTimeRemaining,
  saveState,
  STORAGE_KEY,
} from "../lib/pomodoro-storage";

import type { CreateTimeEntryInput } from "@external/dto/time-entry/time-entry.dto";

import { initialState, PomodoroContext } from "./PomodoroContext";

import type { InterruptionReason, PomodoroState, PomodoroTask, Status } from "./PomodoroContext";

function getSettings() {
  const s = loadPomodoroSettings();
  return {
    WORK_DURATION: s.workMinutes * 60,
    SHORT_BREAK_DURATION: s.shortBreakMinutes * 60,
    LONG_BREAK_DURATION: s.longBreakMinutes * 60,
    SESSIONS_BEFORE_LONG_BREAK: s.sessionsBeforeLongBreak,
    workMinutes: s.workMinutes,
  };
}

export function PomodoroProvider({ children }: { children: React.ReactNode }) {
  // ── ステート ──
  const [state, setState] = useState<PomodoroState>(initialState);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [showCompletionModal, setShowCompletionModal] = useState<boolean>(false);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);
  const [todayPomodoroCount, setTodayPomodoroCount] = useState<number>(0);
  const [showInterruptionModal, setShowInterruptionModal] = useState<boolean>(false);
  const [interruptedMinutes, setInterruptedMinutes] = useState<number>(0);
  const interruptionStateRef = useRef<{
    taskId: string;
    goalId: string | null;
    startedAt: string;
    durationMinutes: number;
  } | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionStartRef = useRef<string | null>(null);
  const sessionCompleteListenersRef = useRef<Set<() => void>>(new Set());

  // ── ハイドレーション & 永続化 ──

  // ハイドレーション後に localStorage から状態を復元
  useEffect(() => {
    let cancelled = false;
    Promise.resolve(loadState()).then((saved) => {
      if (cancelled) return;
      if (saved && saved.status !== "idle") {
        const remaining = recalculateTimeRemaining(saved);
        if (remaining > 0) {
          setState({ ...saved, timeRemaining: remaining });
        } else if (saved.status === "working") {
          setState({ ...saved, timeRemaining: 0 });
          setShowCompletionModal(true);
        }
      }
      setIsHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 状態変更の永続化（ハイドレーション前は localStorage を上書きしない）
  useEffect(() => {
    if (!isHydrated) return;
    saveState(state);
  }, [state, isHydrated]);

  // ── タブフォーカス & タブ間同期 ──

  // タブ復帰時に残り時間を再計算
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && !isPaused) {
        setState((prev) => {
          if (prev.status === "idle" || !prev.startedAt) return prev;
          const remaining = recalculateTimeRemaining(prev);
          if (remaining <= 0) {
            return { ...prev, timeRemaining: 0 };
          }
          return { ...prev, timeRemaining: remaining };
        });
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [isPaused]);

  // 複数タブ間での状態同期
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      if (!e.newValue) {
        // 他のタブでリセットされた
        setState(initialState);
        setIsPaused(false);
        setShowCompletionModal(false);
        return;
      }
      try {
        const synced = JSON.parse(e.newValue) as PomodoroState;
        const remaining = recalculateTimeRemaining(synced);
        setState({ ...synced, timeRemaining: Math.max(0, remaining) });
      } catch {
        // 無効なデータは無視
      }
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // ── タイマーインターバル ──

  // ゼロ到達の遷移処理を追跡する ref
  const pendingZeroRef = useRef(false);

  // pause 中でも timeRemaining=0 の working 状態なら完了モーダルを表示する
  if (
    state.status === "working" &&
    state.timeRemaining === 0 &&
    !showCompletionModal &&
    isHydrated
  ) {
    setShowCompletionModal(true);
  }

  // タイマーインターバル — カウントダウンとゼロ到達時の遷移処理
  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (state.status === "idle" || isPaused) return;

    // 初回マウント時に復元された状態が timeRemaining=0 の場合を検出
    if (state.timeRemaining === 0) {
      pendingZeroRef.current = true;
    }

    intervalRef.current = setInterval(() => {
      setState((prev) => {
        const next = prev.timeRemaining <= 1 ? 0 : prev.timeRemaining - 1;
        if (next === 0 && prev.timeRemaining > 0) {
          pendingZeroRef.current = true;
        }
        return { ...prev, timeRemaining: next };
      });

      // setState の外でゼロ到達の遷移を処理
      if (pendingZeroRef.current) {
        pendingZeroRef.current = false;
        setState((prev) => {
          if (prev.timeRemaining !== 0 || prev.status === "idle") return prev;

          if (prev.status === "working") {
            setShowCompletionModal(true);
            return prev;
          }

          if (prev.status === "short_break" || prev.status === "long_break") {
            // 休憩終了 → idle に戻す（次のタスクはユーザーが選択する）
            // ロングブレイク後にセッションカウントをリセット
            const nextSessionCount = prev.status === "long_break" ? 0 : prev.sessionCount;
            return {
              ...prev,
              status: "idle",
              timeRemaining: 0,
              totalDuration: 0,
              startedAt: null,
              sessionCount: nextSessionCount,
            };
          }

          return prev;
        });
      }
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [state.status, isPaused]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── アクション: 開始 / 一時停止 / 再開 ──

  const startPomodoro = useCallback((task: PomodoroTask) => {
    const { WORK_DURATION } = getSettings();
    const now = new Date().toISOString();
    sessionStartRef.current = now;
    setState({
      status: "working",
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

  const pausePomodoro = useCallback(() => {
    setIsPaused(true);
    setState((prev) => ({ ...prev, startedAt: null }));
  }, []);

  // functional setState で最新の state を参照し、タブ切り替え後の計算ズレを防止
  const resumePomodoro = useCallback(() => {
    setState((prev) => {
      const now = new Date();
      const elapsed = prev.totalDuration - prev.timeRemaining;
      const resumeAt = new Date(now.getTime() - elapsed * 1000);
      return { ...prev, startedAt: resumeAt.toISOString() };
    });
    setIsPaused(false);
  }, []);

  // ── アクション: 休憩制御 ──

  const skipBreak = useCallback(() => {
    if (state.status !== "short_break" && state.status !== "long_break") return;
    const { WORK_DURATION } = getSettings();
    const now = new Date().toISOString();
    sessionStartRef.current = now;
    setState((prev) => ({
      ...prev,
      status: "working",
      timeRemaining: WORK_DURATION,
      totalDuration: WORK_DURATION,
      startedAt: now,
    }));
  }, [state.status]);

  // ブレイク時間変更の連打制御
  const lastBreakAdjustRef = useRef<number>(0);
  const BREAK_ADJUST_COOLDOWN = 500; // ms

  const extendBreak = useCallback(() => {
    if (state.status !== "short_break" && state.status !== "long_break") return;
    const now = Date.now();
    if (now - lastBreakAdjustRef.current < BREAK_ADJUST_COOLDOWN) return;
    lastBreakAdjustRef.current = now;
    const extension = 5 * 60;
    setState((prev) => ({
      ...prev,
      timeRemaining: prev.timeRemaining + extension,
      totalDuration: prev.totalDuration + extension,
    }));
  }, [state.status]);

  const shortenBreak = useCallback(() => {
    if (state.status !== "short_break" && state.status !== "long_break") return;
    const now = Date.now();
    if (now - lastBreakAdjustRef.current < BREAK_ADJUST_COOLDOWN) return;
    lastBreakAdjustRef.current = now;
    const reduction = 2 * 60;
    setState((prev) => ({
      ...prev,
      timeRemaining: Math.max(60, prev.timeRemaining - reduction),
      totalDuration: Math.max(60, prev.totalDuration - reduction),
    }));
  }, [state.status]);

  // ── アクション: 停止 & 中断 ──

  const stopPomodoro = useCallback(() => {
    if (state.status === "working") {
      const elapsedSeconds = state.totalDuration - state.timeRemaining;
      const minutes = Math.max(1, Math.round(elapsedSeconds / 60));
      const startedAt =
        sessionStartRef.current ?? new Date(Date.now() - elapsedSeconds * 1000).toISOString();

      if (state.taskId) {
        interruptionStateRef.current = {
          taskId: state.taskId,
          goalId: state.goalId,
          startedAt,
          durationMinutes: minutes,
        };
      }

      setInterruptedMinutes(minutes);
      setShowInterruptionModal(true);

      // タイマー状態をリセット（モーダルは開いたまま）
      setState(initialState);
      setIsPaused(false);
      setShowCompletionModal(false);
      sessionStartRef.current = null;
      return;
    }

    // 休憩中の停止は従来通り即リセット
    setState(initialState);
    setIsPaused(false);
    setShowCompletionModal(false);
    sessionStartRef.current = null;
  }, [state.status, state.totalDuration, state.timeRemaining, state.taskId, state.goalId]);

  const confirmInterruption = useCallback(
    async (
      saveEntry: boolean,
      reason: InterruptionReason | null,
      focusLevel: "high" | "medium" | "low",
    ) => {
      if (saveEntry && interruptionStateRef.current) {
        const { taskId, goalId, startedAt, durationMinutes } = interruptionStateRef.current;
        const endedAt = new Date().toISOString();

        const entry: CreateTimeEntryInput = {
          taskId,
          goalId: goalId ?? undefined,
          startedAt,
          endedAt,
          durationMinutes,
          focusLevel,
          sessionType: "pomodoro",
          completed: false,
          interruptionReason: reason,
        };
        try {
          await createTimeEntry(entry);
          sessionCompleteListenersRef.current.forEach((cb) => cb());
        } catch {
          // 記録失敗は無視
        }
      }

      interruptionStateRef.current = null;
      setShowInterruptionModal(false);
      setInterruptedMinutes(0);
    },
    [],
  );

  const dismissInterruptionModal = useCallback(() => {
    interruptionStateRef.current = null;
    setShowInterruptionModal(false);
    setInterruptedMinutes(0);
  }, []);

  // ── アクション: セッション完了 ──

  const completeSession = useCallback(
    async (focusLevel: "high" | "medium" | "low") => {
      const newCount = state.sessionCount + 1;
      const endedAt = new Date().toISOString();
      const { WORK_DURATION, workMinutes } = getSettings();
      const startedAt =
        sessionStartRef.current ?? new Date(Date.now() - WORK_DURATION * 1000).toISOString();

      // タイムエントリーを記録
      if (state.taskId) {
        const entry: CreateTimeEntryInput = {
          taskId: state.taskId,
          goalId: state.goalId ?? undefined,
          startedAt,
          endedAt,
          durationMinutes: workMinutes,
          focusLevel,
          sessionType: "pomodoro",
          completed: true,
        };
        try {
          await createTimeEntry(entry);
          // リスナー（ダッシュボード等）にデータ更新を通知
          sessionCompleteListenersRef.current.forEach((cb) => cb());
        } catch {
          // 記録失敗は無視（後から UI で確認可能）
        }
      }

      setShowCompletionModal(false);
      setTodayPomodoroCount((prev) => prev + 1);

      // idle に戻す（休憩はユーザーが任意で開始する）
      setState((prev) => ({
        ...prev,
        status: "idle",
        timeRemaining: 0,
        totalDuration: 0,
        sessionCount: newCount,
        startedAt: null,
      }));
      sessionStartRef.current = null;
    },
    [state.sessionCount, state.taskId, state.goalId],
  );

  const dismissCompletionModal = useCallback(() => {
    setShowCompletionModal(false);
  }, []);

  // ── アクション: 休憩開始 ──

  const startBreak = useCallback(() => {
    const { SHORT_BREAK_DURATION, LONG_BREAK_DURATION, SESSIONS_BEFORE_LONG_BREAK } = getSettings();
    const isLongBreak = state.sessionCount >= SESSIONS_BEFORE_LONG_BREAK;
    const breakDuration = isLongBreak ? LONG_BREAK_DURATION : SHORT_BREAK_DURATION;
    const breakStatus: Status = isLongBreak ? "long_break" : "short_break";
    const now = new Date().toISOString();

    setState((prev) => ({
      ...prev,
      status: breakStatus,
      timeRemaining: breakDuration,
      totalDuration: breakDuration,
      startedAt: now,
    }));
    setIsPaused(false);
  }, [state.sessionCount]);

  // ── リスナー登録 ──

  const onSessionComplete = useCallback((callback: () => void) => {
    sessionCompleteListenersRef.current.add(callback);
    return () => {
      sessionCompleteListenersRef.current.delete(callback);
    };
  }, []);

  return (
    <PomodoroContext.Provider
      value={{
        state,
        isPaused,
        showCompletionModal,
        showInterruptionModal,
        interruptedMinutes,
        todayPomodoroCount,
        startPomodoro,
        pausePomodoro,
        resumePomodoro,
        skipBreak,
        stopPomodoro,
        completeSession,
        dismissCompletionModal,
        confirmInterruption,
        dismissInterruptionModal,
        onSessionComplete,
        startBreak,
        extendBreak,
        shortenBreak,
      }}
    >
      {children}
    </PomodoroContext.Provider>
  );
}
