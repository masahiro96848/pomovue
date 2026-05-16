"use client";

import * as Sentry from "@sentry/nextjs";
import { useCallback, useRef } from "react";

import { WORK_MINUTES } from "../../constants/pomodoro-settings";
import { POMODORO_STATUS } from "../../context/PomodoroContext";
import { createTimeEntryMutation } from "../mutation/createTimeEntryMutation";
import { updateTimeEntryMutation } from "../mutation/updateTimeEntryMutation";

import type { FocusLevel } from "@external/dto/time-entry/time-entry.dto";

import type { PomodoroState } from "../../context/PomodoroContext";

// ────────────────────────────────────────
// usePomodoroSession
//
// ポモドーロの作業セッション完了処理を担当する。
//
// - 25分経過で TimeEntry を自動作成（focusLevel: null）
// - 完了モーダルで集中度を後から PATCH
// - セッション完了後の状態遷移（IDLE へ）
// - 休憩が先に開始された場合の競合防止ガード
// ────────────────────────────────────────

const WORK_DURATION = WORK_MINUTES * 60;

/**
 * セッション完了時の状態遷移。
 * startBreak が先に呼ばれて BREAK 状態になっている場合は
 * sessionCount のみ更新し、status を IDLE に上書きしない。
 */
export const buildCompletedState = (
  prev: PomodoroState,
  newSessionCount: number,
): PomodoroState => {
  if (prev.status === POMODORO_STATUS.BREAK) {
    return { ...prev, sessionCount: newSessionCount };
  }
  return {
    ...prev,
    status: POMODORO_STATUS.IDLE as typeof POMODORO_STATUS.IDLE,
    timeRemaining: 0,
    totalDuration: 0,
    sessionCount: newSessionCount,
    startedAt: null,
  };
};

type UsePomodoroSessionParams = {
  setState: React.Dispatch<React.SetStateAction<PomodoroState>>;
  setTodayPomodoroCount: React.Dispatch<React.SetStateAction<number>>;
  setAutoRecordedEntryId: React.Dispatch<React.SetStateAction<string | null>>;
  onSessionCompleteListeners: React.RefObject<Set<() => void>>;
};

type UsePomodoroSessionReturn = {
  sessionStartRef: React.RefObject<string | null>;
  autoRecord: (taskId: string, sessionCount: number) => Promise<void>;
  updateFocusLevel: (focusLevel: FocusLevel) => Promise<void>;
  resetAutoRecordRef: () => void;
};

export const usePomodoroSession = ({
  setState,
  setTodayPomodoroCount,
  setAutoRecordedEntryId,
  onSessionCompleteListeners,
}: UsePomodoroSessionParams): UsePomodoroSessionReturn => {
  const sessionStartRef = useRef<string | null>(null);
  const autoRecordedEntryIdRef = useRef<string | null>(null);

  // 新しいセッション開始時に autoRecordedEntryIdRef をリセットする
  const resetAutoRecordRef = useCallback((): void => {
    autoRecordedEntryIdRef.current = null;
  }, []);

  // 25分経過時に自動記録（focusLevel: null）
  // taskId と sessionCount は引数で受け取る（stale closure 回避）
  const autoRecord = useCallback(
    async (taskId: string, sessionCount: number) => {
      // 二重記録防止
      if (autoRecordedEntryIdRef.current) return;

      const newCount = sessionCount + 1;
      const startedAt =
        sessionStartRef.current ?? new Date(Date.now() - WORK_DURATION * 1000).toISOString();

      const entryId = await createTimeEntryMutation({
        taskId,
        startedAt,
        endedAt: new Date().toISOString(),
        durationMinutes: WORK_MINUTES,
        focusLevel: null,
        sessionType: "pomodoro",
        completed: true,
      });
      autoRecordedEntryIdRef.current = entryId;
      setAutoRecordedEntryId(entryId);
      onSessionCompleteListeners.current.forEach((cb) => cb());

      setTodayPomodoroCount((prev) => prev + 1);
      setState((prev) => buildCompletedState(prev, newCount));
      sessionStartRef.current = null;
    },
    [setState, setTodayPomodoroCount, setAutoRecordedEntryId, onSessionCompleteListeners],
  );

  // 集中度を後から PATCH
  // autoRecord 経由は Ref、Recovery 経由は State に entryId が入るため両方参照する
  const updateFocusLevel = useCallback(
    async (focusLevel: FocusLevel, recoveryEntryId?: string | null) => {
      const entryId = recoveryEntryId ?? autoRecordedEntryIdRef.current;
      if (!entryId) return;
      try {
        await updateTimeEntryMutation(entryId, { focusLevel });
      } catch (error) {
        Sentry.captureException(error);
      }
    },
    [],
  );

  return { sessionStartRef, autoRecord, updateFocusLevel, resetAutoRecordRef };
};
