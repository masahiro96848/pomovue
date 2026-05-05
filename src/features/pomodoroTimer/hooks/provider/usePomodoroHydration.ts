"use client";

import { useEffect, useState } from "react";

import { POMODORO_STATUS, initialState } from "../../context/PomodoroContext";
import {
  STORAGE_KEY,
  loadState,
  recalculateTimeRemaining,
  saveState,
} from "../../lib/pomodoro-storage";

import type { PomodoroState } from "../../context/PomodoroContext";

type UsePomodoroHydrationParams = {
  state: PomodoroState;
  isPaused: boolean;
  setState: React.Dispatch<React.SetStateAction<PomodoroState>>;
  setIsPaused: React.Dispatch<React.SetStateAction<boolean>>;
  setShowCompletionModal: React.Dispatch<React.SetStateAction<boolean>>;
};

export const usePomodoroHydration = ({
  state,
  isPaused,
  setState,
  setIsPaused,
  setShowCompletionModal,
}: UsePomodoroHydrationParams): { isHydrated: boolean } => {
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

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
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 状態変更の永続化（ハイドレーション前は localStorage を上書きしない）
  useEffect(() => {
    if (!isHydrated) return;
    saveState(state);
  }, [state, isHydrated]);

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
  }, [isPaused, setState]);

  // 複数タブ間での状態同期
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      if (!e.newValue) {
        setState(initialState);
        setIsPaused(false);
        setShowCompletionModal(false);
        return;
      }
      try {
        const synced = JSON.parse(e.newValue) as PomodoroState;
        const remaining = recalculateTimeRemaining(synced);
        // 関数型 setState でリセット済み状態を上書きしないようにする
        setState((prev) => {
          // 自タブが IDLE（リセット済み）なら他タブからの同期を無視
          if (prev.status === POMODORO_STATUS.IDLE && synced.status !== POMODORO_STATUS.IDLE) {
            return prev;
          }
          return { ...synced, timeRemaining: Math.max(0, remaining) };
        });
      } catch {
        // 無効なデータは無視
      }
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [setState, setIsPaused, setShowCompletionModal]);

  return { isHydrated };
};
