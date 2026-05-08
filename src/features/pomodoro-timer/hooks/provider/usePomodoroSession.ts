"use client";

import { useCallback, useRef } from "react";

import { WORK_MINUTES } from "../../constants/pomodoro-settings";
import { POMODORO_STATUS } from "../../context/PomodoroContext";
import { createTimeEntryMutation } from "../mutation/createTimeEntryMutation";

import type { CreateTimeEntryInput, FocusLevel } from "@external/dto/time-entry/time-entry.dto";
import type { PomodoroState } from "../../context/PomodoroContext";

// ────────────────────────────────────────
// usePomodoroSession
//
// ポモドーロの作業セッション完了処理を担当する。
//
// - 集中度の記録と TimeEntry の保存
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
  state: PomodoroState;
  setState: React.Dispatch<React.SetStateAction<PomodoroState>>;
  setTodayPomodoroCount: React.Dispatch<React.SetStateAction<number>>;
  onSessionCompleteListeners: React.RefObject<Set<() => void>>;
};

type UsePomodoroSessionReturn = {
  sessionStartRef: React.RefObject<string | null>;
  completeSession: (focusLevel: FocusLevel | null) => Promise<void>;
};

export const usePomodoroSession = ({
  state,
  setState,
  setTodayPomodoroCount,
  onSessionCompleteListeners,
}: UsePomodoroSessionParams): UsePomodoroSessionReturn => {
  const sessionStartRef = useRef<string | null>(null);

  const completeSession = useCallback(
    async (focusLevel: FocusLevel | null) => {
      const newCount = state.sessionCount + 1;
      const startedAt =
        sessionStartRef.current ?? new Date(Date.now() - WORK_DURATION * 1000).toISOString();

      if (state.taskId) {
        const entry: CreateTimeEntryInput = {
          taskId: state.taskId,
          startedAt,
          endedAt: new Date().toISOString(),
          durationMinutes: WORK_MINUTES,
          focusLevel,
          sessionType: "pomodoro",
          completed: true,
        };
        await createTimeEntryMutation(entry);
        onSessionCompleteListeners.current.forEach((cb) => cb());
      }

      setTodayPomodoroCount((prev) => prev + 1);
      setState((prev) => buildCompletedState(prev, newCount));
      sessionStartRef.current = null;
    },
    [state.sessionCount, state.taskId, setState, setTodayPomodoroCount, onSessionCompleteListeners],
  );

  return { sessionStartRef, completeSession };
};
