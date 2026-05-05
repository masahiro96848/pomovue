"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useNotificationSettings } from "../hooks/useNotificationSettings";

import { NOTIFICATION_CONFIG, NOTIFICATION_TYPE } from "../constants/notification";
import { SHORT_BREAK_MINUTES, WORK_MINUTES } from "../constants/pomodoro-settings";

import type { NotificationType } from "../constants/notification";
import { createTimeEntry } from "../hooks/mutation/useCreateTimeEntry";
import {
  loadState,
  recalculateTimeRemaining,
  saveState,
  STORAGE_KEY,
} from "../lib/pomodoro-storage";

import type { CreateTimeEntryInput, FocusLevel } from "@external/dto/time-entry/time-entry.dto";

import { initialState, POMODORO_STATUS, PomodoroContext } from "./PomodoroContext";

import type { InterruptionReason, PomodoroState, PomodoroTask } from "./PomodoroContext";

const WORK_DURATION = WORK_MINUTES * 60;
const SHORT_BREAK_DURATION = SHORT_BREAK_MINUTES * 60;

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
    startedAt: string;
    durationMinutes: number;
  } | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionStartRef = useRef<string | null>(null);
  const sessionCompleteListenersRef = useRef<Set<() => void>>(new Set());

  // ── 通知設定 ──
  const { notificationEnabled, soundEnabled } = useNotificationSettings();

  const fireNotification = useCallback(
    (type: NotificationType) => {
      const config = NOTIFICATION_CONFIG[type];
      if (
        notificationEnabled &&
        typeof Notification !== "undefined" &&
        Notification.permission === "granted"
      ) {
        const notification = new Notification(config.title, {
          body: config.body,
          icon: "/images/icon.svg",
        });
        notification.onclick = () => {
          window.focus();
          notification.close();
        };
      }
      if (soundEnabled) {
        const audio = new Audio("/sounds/complete.wav");
        audio.play().catch(() => {
          // Autoplay制限でブロックされた場合は無視
        });
      }
    },
    [notificationEnabled, soundEnabled],
  );

  // ── ハイドレーション & 永続化 ──

  // ハイドレーション後に localStorage から状態を復元
  useEffect(() => {
    let cancelled = false;
    Promise.resolve(loadState()).then((saved) => {
      if (cancelled) return;
      if (saved && saved.status !== POMODORO_STATUS.IDLE) {
        const remaining = recalculateTimeRemaining(saved);
        if (remaining > 0) {
          setState({ ...saved, timeRemaining: remaining });
        } else if (saved.status === POMODORO_STATUS.WORKING) {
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
          if (prev.status === POMODORO_STATUS.IDLE || !prev.startedAt) return prev;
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
  const notificationFiredRef = useRef<boolean>(false);

  // pause 中でも timeRemaining=0 の working 状態なら完了モーダルを表示する
  useEffect(() => {
    if (
      state.status === POMODORO_STATUS.WORKING &&
      state.timeRemaining === 0 &&
      !showCompletionModal &&
      isHydrated
    ) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowCompletionModal(true);
    }
  }, [state.status, state.timeRemaining, showCompletionModal, isHydrated]);

  // タイマーインターバル — カウントダウンとゼロ到達時の遷移処理
  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (state.status === POMODORO_STATUS.IDLE || isPaused) return;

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
        notificationFiredRef.current = false;

        setState((prev) => {
          if (prev.timeRemaining !== 0 || prev.status === POMODORO_STATUS.IDLE) return prev;

          if (prev.status === POMODORO_STATUS.WORKING) {
            setShowCompletionModal(true);
            // Strict Mode ガード: 二重実行で2回呼ばれるのを防止
            if (!notificationFiredRef.current) {
              notificationFiredRef.current = true;
              fireNotification(NOTIFICATION_TYPE.WORKING_COMPLETE);
            }
            return prev;
          }

          if (prev.status === POMODORO_STATUS.BREAK) {
            if (!notificationFiredRef.current) {
              notificationFiredRef.current = true;
              fireNotification(NOTIFICATION_TYPE.BREAK_COMPLETE);
              toast.info(NOTIFICATION_CONFIG[NOTIFICATION_TYPE.BREAK_COMPLETE].body);
            }
            return {
              ...prev,
              status: POMODORO_STATUS.IDLE as typeof POMODORO_STATUS.IDLE,
              timeRemaining: 0,
              totalDuration: 0,
              startedAt: null,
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
  }, [state.status, isPaused, fireNotification]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── アクション: 開始 / 一時停止 / 再開 ──

  const startPomodoro = useCallback((task: PomodoroTask) => {
    // 通知許可が未決定の場合はリクエスト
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

  // ブレイク時間変更の連打制御
  const lastBreakAdjustRef = useRef<number>(0);
  const BREAK_ADJUST_COOLDOWN = 500; // ms

  const extendBreak = useCallback(() => {
    if (state.status !== POMODORO_STATUS.BREAK) return;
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
    if (state.status !== POMODORO_STATUS.BREAK) return;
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
  }, [state.status, state.totalDuration, state.timeRemaining, state.taskId]);

  const confirmInterruption = useCallback(
    async (saveEntry: boolean, reason: InterruptionReason | null, focusLevel: FocusLevel) => {
      if (saveEntry && interruptionStateRef.current) {
        const { taskId, startedAt, durationMinutes } = interruptionStateRef.current;
        const endedAt = new Date().toISOString();

        const entry: CreateTimeEntryInput = {
          taskId,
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
    async (focusLevel: FocusLevel | null) => {
      const newCount = state.sessionCount + 1;
      const endedAt = new Date().toISOString();
      const startedAt =
        sessionStartRef.current ?? new Date(Date.now() - WORK_DURATION * 1000).toISOString();

      // タイムエントリーを記録
      if (state.taskId) {
        const entry: CreateTimeEntryInput = {
          taskId: state.taskId,
          startedAt,
          endedAt,
          durationMinutes: WORK_MINUTES,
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
        status: POMODORO_STATUS.IDLE as typeof POMODORO_STATUS.IDLE,
        timeRemaining: 0,
        totalDuration: 0,
        sessionCount: newCount,
        startedAt: null,
      }));
      sessionStartRef.current = null;
    },
    [state.sessionCount, state.taskId],
  );

  const dismissCompletionModal = useCallback(() => {
    setShowCompletionModal(false);
  }, []);

  // ── アクション: 休憩開始 ──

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
