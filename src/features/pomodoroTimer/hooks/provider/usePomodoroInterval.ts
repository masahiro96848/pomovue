"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { NOTIFICATION_CONFIG, NOTIFICATION_TYPE } from "../../constants/notification";
import { POMODORO_STATUS } from "../../context/PomodoroContext";

import type { NotificationType } from "../../constants/notification";
import type { PomodoroState } from "../../context/PomodoroContext";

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
}: UsePomodoroIntervalParams): void => {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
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
  }, [state.status, state.timeRemaining, showCompletionModal, isHydrated, setShowCompletionModal]);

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
  }, [state.status, isPaused, fireNotification, setState, setShowCompletionModal]); // eslint-disable-line react-hooks/exhaustive-deps
};
