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
// - WORKING でゼロ到達 → setState 外で副作用を実行（autoRecord + 通知）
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
  autoRecord: (taskId: string, sessionCount: number) => Promise<void>;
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

  // 最新の関数参照を保持（クロージャの stale 問題を回避）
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

  // ── ゼロ到達時の副作用を setState の外で実行 ──
  const handleZeroReached = useCallback(
    (status: string, taskId: string | null, sessionCount: number, isRestored: boolean) => {
      if (status === POMODORO_STATUS.WORKING) {
        setShowCompletionModal(true);
        setIsLiveCompletion(!isRestored);

        // 通知
        const canNotify = !isRestored && !notificationFiredRef.current && acquireNotificationLock();
        if (canNotify) {
          notificationFiredRef.current = true;
          fireNotificationRef.current(NOTIFICATION_TYPE.WORKING_COMPLETE);
        }

        // 自動記録（引数で最新の taskId/sessionCount を渡す）
        if (!autoRecordFiredRef.current && acquireAutoRecordLock()) {
          autoRecordFiredRef.current = true;
          if (taskId) {
            autoRecordRef.current(taskId, sessionCount).catch(() => {
              toast.error("作業記録の保存に失敗しました。ページをリロードしてください。");
            });
          }
        }
      } else if (status === POMODORO_STATUS.BREAK) {
        const canNotify = !isRestored && !notificationFiredRef.current && acquireNotificationLock();
        if (canNotify) {
          notificationFiredRef.current = true;
          fireNotificationRef.current(NOTIFICATION_TYPE.BREAK_COMPLETE);
          toast.info(NOTIFICATION_CONFIG[NOTIFICATION_TYPE.BREAK_COMPLETE].body);
        }

        setState((prev) => ({
          ...prev,
          status: POMODORO_STATUS.IDLE as typeof POMODORO_STATUS.IDLE,
          timeRemaining: 0,
          totalDuration: 0,
          startedAt: null,
        }));
      }
    },
    [setState, setShowCompletionModal, setIsLiveCompletion],
  );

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

    // ゼロ到達時に使用するスナップショットを保持
    const snapshotRef = {
      status: state.status,
      taskId: state.taskId,
      sessionCount: state.sessionCount,
    };

    intervalRef.current = setInterval(() => {
      // 1. カウントダウン（純粋な状態更新のみ）
      setState((prev) => {
        const next = decrementTime(prev);
        if (didReachZero(prev, next)) {
          pendingZeroRef.current = true;
          // ゼロ到達時の最新値をスナップショットに保存
          snapshotRef.status = prev.status;
          snapshotRef.taskId = prev.taskId;
          snapshotRef.sessionCount = prev.sessionCount;
        }
        return next;
      });

      // 2. ゼロ到達時の副作用を setState の外で実行
      if (!pendingZeroRef.current) return;

      const isRestored = isRestoredZeroRef.current;
      pendingZeroRef.current = false;
      isRestoredZeroRef.current = false;
      notificationFiredRef.current = false;
      autoRecordFiredRef.current = false;

      handleZeroReached(
        snapshotRef.status,
        snapshotRef.taskId,
        snapshotRef.sessionCount,
        isRestored,
      );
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
    state.taskId,
    state.sessionCount,
    isPaused,
    setState,
    handleZeroReached,
  ]);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  return { clearTimer };
};
