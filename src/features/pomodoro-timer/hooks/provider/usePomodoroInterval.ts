"use client";

import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";

import { NOTIFICATION_CONFIG, NOTIFICATION_TYPE } from "../../constants/notification";
import { POMODORO_STATUS } from "../../context/PomodoroContext";

import type { NotificationType } from "../../constants/notification";
import type { PomodoroState } from "../../context/PomodoroContext";

// ────────────────────────────────────────
// usePomodoroInterval
//
// 1秒ごとのカウントダウンとゼロ到達時の遷移処理を担当する。
//
// - setInterval(1000ms) で timeRemaining をデクリメント
// - WORKING でゼロ到達 → TimeEntry 自動記録 + 完了モーダル表示 + デスクトップ通知
// - BREAK でゼロ到達 → IDLE に遷移 + toast 通知
// - ハイドレーション復元時のゼロは通知をスキップ（モーダルのみ）
// - タブ間ロック（localStorage）で重複通知・重複記録を防止
// ────────────────────────────────────────

const NOTIFICATION_LOCK_KEY = "pomovue:notification:lock";
const NOTIFICATION_LOCK_TTL = 3000;

const AUTO_RECORD_LOCK_KEY = "pomovue:auto-record:lock";
const AUTO_RECORD_LOCK_TTL = 5000;

/**
 * タブ間で通知の重複を防ぐロック。
 * 最初に呼んだタブが true を返し、他のタブは false を返す。
 */
const acquireNotificationLock = (): boolean => {
  const now = Date.now();
  const last = localStorage.getItem(NOTIFICATION_LOCK_KEY);
  if (last && now - Number(last) < NOTIFICATION_LOCK_TTL) return false;
  localStorage.setItem(NOTIFICATION_LOCK_KEY, String(now));
  return true;
};

/**
 * タブ間で自動記録の重複を防ぐロック。
 * 最初に呼んだタブが true を返し、他のタブは false を返す。
 */
const acquireAutoRecordLock = (): boolean => {
  const now = Date.now();
  const last = localStorage.getItem(AUTO_RECORD_LOCK_KEY);
  if (last && now - Number(last) < AUTO_RECORD_LOCK_TTL) return false;
  localStorage.setItem(AUTO_RECORD_LOCK_KEY, String(now));
  return true;
};

type UsePomodoroIntervalParams = {
  state: PomodoroState;
  isPaused: boolean;
  isHydrated: boolean;
  showCompletionModal: boolean;
  fireNotification: (type: NotificationType) => void;
  autoRecord: () => Promise<void>;
  setState: React.Dispatch<React.SetStateAction<PomodoroState>>;
  setShowCompletionModal: React.Dispatch<React.SetStateAction<boolean>>;
  setIsLiveCompletion: React.Dispatch<React.SetStateAction<boolean>>;
};

// ── インターバル開始が不要な状態か判定 ──
const shouldSkipInterval = (state: PomodoroState, isPaused: boolean): boolean =>
  state.status === POMODORO_STATUS.IDLE || isPaused || !state.startedAt;

// ── カウントダウン: 毎秒の timeRemaining デクリメント ──
const decrementTime = (prev: PomodoroState): PomodoroState => {
  if (prev.status === POMODORO_STATUS.IDLE) return prev;
  const next = prev.timeRemaining <= 1 ? 0 : prev.timeRemaining - 1;
  return { ...prev, timeRemaining: next };
};

const didReachZero = (prev: PomodoroState, next: PomodoroState): boolean =>
  next.timeRemaining === 0 && prev.timeRemaining > 0;

// ── ゼロ到達時の遷移処理 ──
const handleWorkingComplete = (
  prev: PomodoroState,
  isRestored: boolean,
  notificationFiredRef: React.RefObject<boolean>,
  autoRecordFiredRef: React.RefObject<boolean>,
  fireNotification: (type: NotificationType) => void,
  autoRecord: () => Promise<void>,
  setShowCompletionModal: React.Dispatch<React.SetStateAction<boolean>>,
  setIsLiveCompletion: React.Dispatch<React.SetStateAction<boolean>>,
): PomodoroState => {
  setShowCompletionModal(true);
  setIsLiveCompletion(!isRestored);

  const canNotify = !isRestored && !notificationFiredRef.current && acquireNotificationLock();
  if (canNotify) {
    notificationFiredRef.current = true;
    fireNotification(NOTIFICATION_TYPE.WORKING_COMPLETE);
  }

  // 自動記録: 別タブでの重複を防ぐ
  if (!autoRecordFiredRef.current && acquireAutoRecordLock()) {
    autoRecordFiredRef.current = true;
    void autoRecord();
  }

  return prev;
};

const handleBreakComplete = (
  prev: PomodoroState,
  isRestored: boolean,
  notificationFiredRef: React.RefObject<boolean>,
  fireNotification: (type: NotificationType) => void,
): PomodoroState => {
  const canNotify = !isRestored && !notificationFiredRef.current && acquireNotificationLock();
  if (canNotify) {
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
};

// ── Hook 本体 ──

export const usePomodoroInterval = ({
  state,
  isPaused,
  isHydrated,
  showCompletionModal,
  fireNotification,
  autoRecord,
  setState,
  setShowCompletionModal,
  setIsLiveCompletion,
}: UsePomodoroIntervalParams): { clearTimer: () => void } => {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingZeroRef = useRef(false);
  const notificationFiredRef = useRef<boolean>(false);
  const autoRecordFiredRef = useRef<boolean>(false);
  const isRestoredZeroRef = useRef<boolean>(false);

  const fireNotificationRef = useRef(fireNotification);
  useEffect(() => {
    fireNotificationRef.current = fireNotification;
  });

  const autoRecordRef = useRef(autoRecord);
  useEffect(() => {
    autoRecordRef.current = autoRecord;
  });

  // pause 中でも timeRemaining=0 の working 状態なら完了モーダルを表示する
  useEffect(() => {
    const shouldShowModal =
      state.status === POMODORO_STATUS.WORKING &&
      state.timeRemaining === 0 &&
      !showCompletionModal &&
      isHydrated;

    if (shouldShowModal) {
      setShowCompletionModal(true);
    }
  }, [state.status, state.timeRemaining, showCompletionModal, isHydrated, setShowCompletionModal]);

  // タイマーインターバル — カウントダウンとゼロ到達時の遷移処理
  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (shouldSkipInterval(state, isPaused)) return;

    // ハイドレーション復元で timeRemaining=0 の場合を検出（通知はスキップ、モーダルのみ）
    if (state.timeRemaining === 0) {
      pendingZeroRef.current = true;
      isRestoredZeroRef.current = true;
    }

    intervalRef.current = setInterval(() => {
      // 1. カウントダウン
      setState((prev) => {
        const next = decrementTime(prev);
        if (didReachZero(prev, next)) {
          pendingZeroRef.current = true;
        }
        return next;
      });

      // 2. ゼロ到達時の遷移処理
      if (!pendingZeroRef.current) return;

      const isRestored = isRestoredZeroRef.current;
      pendingZeroRef.current = false;
      isRestoredZeroRef.current = false;
      notificationFiredRef.current = false;
      autoRecordFiredRef.current = false;

      setState((prev) => {
        if (prev.timeRemaining !== 0 || prev.status === POMODORO_STATUS.IDLE) return prev;

        if (prev.status === POMODORO_STATUS.WORKING) {
          return handleWorkingComplete(
            prev,
            isRestored,
            notificationFiredRef,
            autoRecordFiredRef,
            fireNotificationRef.current,
            autoRecordRef.current,
            setShowCompletionModal,
            setIsLiveCompletion,
          );
        }

        if (prev.status === POMODORO_STATUS.BREAK) {
          return handleBreakComplete(
            prev,
            isRestored,
            notificationFiredRef,
            fireNotificationRef.current,
          );
        }

        return prev;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [
    state.status,
    state.startedAt,
    isPaused,
    setState,
    setShowCompletionModal,
    setIsLiveCompletion,
  ]);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  return { clearTimer };
};
