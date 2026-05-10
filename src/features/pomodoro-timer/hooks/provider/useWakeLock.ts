"use client";

import { useCallback, useEffect, useRef } from "react";

import { POMODORO_STATUS } from "../../context/PomodoroContext";

import type { PomodoroState } from "../../context/PomodoroContext";

// ────────────────────────────────────────
// useWakeLock
//
// Screen Wake Lock API を使用して、
// ポモドーロ実行中（作業・休憩）に画面スリープを防止する。
//
// - 開始 / 再開時に取得、一時停止 / 完了 / 中断時に解放
// - visibilitychange でタブ復帰時に再取得
// - API 未対応ブラウザではフォールバック（何もしない）
// ────────────────────────────────────────

type UseWakeLockParams = {
  state: PomodoroState;
  isPaused: boolean;
};

type UseWakeLockReturn = {
  requestWakeLock: () => Promise<void>;
  releaseWakeLock: () => Promise<void>;
};

export const useWakeLock = ({ state, isPaused }: UseWakeLockParams): UseWakeLockReturn => {
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const requestWakeLock = useCallback(async (): Promise<void> => {
    if (!("wakeLock" in navigator)) return;

    try {
      // 既に取得済みなら何もしない
      if (wakeLockRef.current && !wakeLockRef.current.released) return;

      wakeLockRef.current = await navigator.wakeLock.request("screen");
      wakeLockRef.current.addEventListener("release", () => {
        wakeLockRef.current = null;
      });
    } catch {
      // バッテリー残量低下等で取得できない場合は無視
    }
  }, []);

  const releaseWakeLock = useCallback(async (): Promise<void> => {
    if (!wakeLockRef.current || wakeLockRef.current.released) return;

    try {
      await wakeLockRef.current.release();
      wakeLockRef.current = null;
    } catch {
      // 既に解放済みの場合は無視
    }
  }, []);

  // タブ復帰時に再取得
  useEffect(() => {
    const isTimerRunning = state.status !== POMODORO_STATUS.IDLE && !isPaused;

    if (!isTimerRunning) return;

    const handleVisibilityChange = (): void => {
      if (document.visibilityState === "visible") {
        requestWakeLock();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [state.status, isPaused, requestWakeLock]);

  // アンマウント時に解放
  useEffect(() => {
    return () => {
      if (wakeLockRef.current && !wakeLockRef.current.released) {
        wakeLockRef.current.release();
      }
    };
  }, []);

  return { requestWakeLock, releaseWakeLock };
};
