"use client";

import { useEffect, useState } from "react";

import { POMODORO_STATUS, initialState } from "../../context/PomodoroContext";
import { deletePomodoroSchedule } from "../../lib/pomodoro-schedule";
import {
  STORAGE_KEY,
  loadState,
  recalculateTimeRemaining,
  saveState,
} from "../../lib/pomodoro-storage";

import type { PomodoroState } from "../../context/PomodoroContext";

// ────────────────────────────────────────
// usePomodoroHydration — localStorage を使った状態の永続化・復元・タブ間同期
//
// ブラウザをリロードしてもタイマー状態が失われないよう、
// localStorage へ状態を保存し、復元する仕組みを提供する。
//
// 処理フロー:
//   1. 初期復元: マウント時に localStorage から状態を読み込み、
//      startedAt と現在時刻から経過時間を逆算して timeRemaining を再計算する
//      → 残り時間が0以下かつ WORKING の場合は完了モーダルを表示する
//   2. 永続化: state が変更されるたびに localStorage へ保存する
//      （ハイドレーション完了前はスキップして初期値の上書きを防ぐ）
//   3. タブ復帰: visibilitychange でタブがアクティブに戻ったとき、
//      経過時間を再計算して timeRemaining を補正する
//   4. タブ間同期: storage イベントで他タブの変更を検知し、状態を同期する
//      → ただし、他タブの完了状態（WORKING かつ残り0）は同期しない
//         （同期するとモーダル＋花吹雪が再トリガーされるため）
// ────────────────────────────────────────

type UsePomodoroHydrationParams = {
  state: PomodoroState;
  isPaused: boolean;
  setState: React.Dispatch<React.SetStateAction<PomodoroState>>;
  setIsPaused: React.Dispatch<React.SetStateAction<boolean>>;
  setShowCompletionModal: React.Dispatch<React.SetStateAction<boolean>>;
  onVisibilityZeroRef: React.RefObject<
    ((status: string, taskId: string | null, sessionCount: number) => void) | null
  >;
};

// ── 復元ロジック: localStorage から読み込んだ状態を適用 ──
const restoreState = (
  saved: PomodoroState,
  setState: React.Dispatch<React.SetStateAction<PomodoroState>>,
  setShowCompletionModal: React.Dispatch<React.SetStateAction<boolean>>,
): void => {
  if (saved.status === POMODORO_STATUS.IDLE) return;

  const remaining = recalculateTimeRemaining(saved);

  // 残り時間があればそのまま復元
  if (remaining > 0) {
    setState({ ...saved, timeRemaining: remaining });
    return;
  }

  // WORKING が時間切れ → timeRemaining=0 + 完了モーダル表示
  // DBスケジュールを削除して pg_cron による FCM Push の重複送信を防ぐ
  if (saved.status === POMODORO_STATUS.WORKING) {
    deletePomodoroSchedule();
    setState({ ...saved, timeRemaining: 0 });

    // 通知タップ経由（pomodoroEntryId あり）の場合は usePomodoroRecovery がモーダルを表示するため、
    // ここでのモーダル表示をスキップして二重表示を防ぐ
    const hasRecoveryParam = new URLSearchParams(window.location.search).has("pomodoroEntryId");
    if (!hasRecoveryParam) {
      setShowCompletionModal(true);
    }
  }
};

// ── タブ復帰時の残り時間再計算 ──
const recalculateOnVisible = (prev: PomodoroState): PomodoroState => {
  if (prev.status === POMODORO_STATUS.IDLE || !prev.startedAt) return prev;

  const remaining = recalculateTimeRemaining(prev);
  return { ...prev, timeRemaining: Math.max(0, remaining) };
};

// ── ストレージイベントのパース ──
const parseStorageEvent = (newValue: string): PomodoroState | null => {
  try {
    return JSON.parse(newValue) as PomodoroState;
  } catch {
    return null;
  }
};

// ── Hook 本体 ──

export const usePomodoroHydration = ({
  state,
  isPaused,
  setState,
  setIsPaused,
  setShowCompletionModal,
  onVisibilityZeroRef,
}: UsePomodoroHydrationParams): { isHydrated: boolean } => {
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  // 1. localStorage から状態を復元
  useEffect(() => {
    let cancelled = false;
    Promise.resolve(loadState()).then((saved) => {
      if (cancelled) return;
      if (saved) {
        restoreState(saved, setState, setShowCompletionModal);
      }
      setIsHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. 状態変更の永続化（ハイドレーション前はスキップ）
  useEffect(() => {
    if (!isHydrated) return;
    saveState(state);
  }, [state, isHydrated]);

  // 3. タブ復帰時に残り時間を再計算
  // timeRemaining が 0 になった場合は onVisibilityZeroRef コールバックで通知を発火する
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible" || isPaused) return;
      setState((prev) => {
        const next = recalculateOnVisible(prev);
        // prev > 0 → next === 0: タブ非表示中にゼロに到達した
        if (prev.timeRemaining > 0 && next.timeRemaining === 0) {
          queueMicrotask(() => {
            onVisibilityZeroRef.current?.(prev.status, prev.taskId, prev.sessionCount);
          });
        }
        return next;
      });
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [isPaused, setState, onVisibilityZeroRef]);

  // 4. 複数タブ間での状態同期
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;

      // 他タブで状態が削除された → リセット
      if (!e.newValue) {
        setState(initialState);
        setIsPaused(false);
        setShowCompletionModal(false);
        return;
      }

      const synced = parseStorageEvent(e.newValue);
      if (!synced) return;

      const remaining = recalculateTimeRemaining(synced);

      // 他タブで完了済み（WORKING かつ残り0）の状態は同期しない
      // → 同期するとモーダル＋花吹雪が再トリガーされるため
      if (synced.status === POMODORO_STATUS.WORKING && remaining <= 0) {
        return;
      }

      setState((prev) => {
        // 自タブが IDLE（リセット済み）なら他タブからの同期を無視
        if (prev.status === POMODORO_STATUS.IDLE && synced.status !== POMODORO_STATUS.IDLE) {
          return prev;
        }
        return { ...synced, timeRemaining: Math.max(0, remaining) };
      });
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [setState, setIsPaused, setShowCompletionModal]);

  return { isHydrated };
};
