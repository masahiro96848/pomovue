"use client";

import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";

import { NOTIFICATION_CONFIG, NOTIFICATION_TYPE } from "../../constants/notification";
import { POMODORO_STATUS } from "../../context/PomodoroContext";

import type { NotificationType } from "../../constants/notification";
import type { PomodoroState } from "../../context/PomodoroContext";

const NOTIFICATION_LOCK_KEY = "pomovue:notification:lock";
const NOTIFICATION_LOCK_TTL = 3000; // 3秒以内に同じ通知が来たら重複とみなす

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

type UsePomodoroIntervalParams = {
  state: PomodoroState;
  isPaused: boolean;
  isHydrated: boolean;
  showCompletionModal: boolean;
  fireNotification: (type: NotificationType) => void;
  setState: React.Dispatch<React.SetStateAction<PomodoroState>>;
  setShowCompletionModal: React.Dispatch<React.SetStateAction<boolean>>;
};

export const usePomodoroInterval = ({
  state,
  isPaused,
  isHydrated,
  showCompletionModal,
  fireNotification,
  setState,
  setShowCompletionModal,
}: UsePomodoroIntervalParams): { clearTimer: () => void } => {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingZeroRef = useRef(false);
  const notificationFiredRef = useRef<boolean>(false);
  // ハイドレーション復元によるゼロ検出では通知をスキップするためのフラグ
  const isRestoredZeroRef = useRef<boolean>(false);

  // fireNotification を ref で保持し、依存配列から除外して不要なエフェクト再実行を防止
  const fireNotificationRef = useRef(fireNotification);
  fireNotificationRef.current = fireNotification;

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
  }, [state.status, state.timeRemaining, showCompletionModal, isHydrated, setShowCompletionModal]);

  // タイマーインターバル — カウントダウンとゼロ到達時の遷移処理
  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (state.status === POMODORO_STATUS.IDLE || isPaused) return;
    // startedAt がない = リセット済み or 一時停止中 → インターバル不要
    if (!state.startedAt) return;

    // 初回マウント時に復元された状態が timeRemaining=0 の場合を検出
    // （ハイドレーション復元なので通知はスキップ、モーダル表示のみ）
    if (state.timeRemaining === 0) {
      pendingZeroRef.current = true;
      isRestoredZeroRef.current = true;
    }

    intervalRef.current = setInterval(() => {
      setState((prev) => {
        // リセット済み（IDLE）なら何もしない
        if (prev.status === POMODORO_STATUS.IDLE) return prev;

        const next = prev.timeRemaining <= 1 ? 0 : prev.timeRemaining - 1;
        if (next === 0 && prev.timeRemaining > 0) {
          pendingZeroRef.current = true;
        }
        return { ...prev, timeRemaining: next };
      });

      // setState の外でゼロ到達の遷移を処理
      if (pendingZeroRef.current) {
        const isRestored = isRestoredZeroRef.current;
        pendingZeroRef.current = false;
        isRestoredZeroRef.current = false;
        notificationFiredRef.current = false;

        setState((prev) => {
          if (prev.timeRemaining !== 0 || prev.status === POMODORO_STATUS.IDLE) return prev;

          if (prev.status === POMODORO_STATUS.WORKING) {
            setShowCompletionModal(true);
            // 復元時はモーダルのみ表示、通知はスキップ
            if (!isRestored && !notificationFiredRef.current && acquireNotificationLock()) {
              notificationFiredRef.current = true;
              fireNotificationRef.current(NOTIFICATION_TYPE.WORKING_COMPLETE);
            }
            return prev;
          }

          if (prev.status === POMODORO_STATUS.BREAK) {
            if (!isRestored && !notificationFiredRef.current && acquireNotificationLock()) {
              notificationFiredRef.current = true;
              fireNotificationRef.current(NOTIFICATION_TYPE.BREAK_COMPLETE);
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
  }, [state.status, state.startedAt, isPaused, setState, setShowCompletionModal]); // eslint-disable-line react-hooks/exhaustive-deps

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  return { clearTimer };
};
