import { toast } from "sonner";

import { SHORT_BREAK_MINUTES, WORK_MINUTES } from "../constants/pomodoro-settings";
import { POMODORO_STATUS } from "../context/PomodoroContext";

import type { PomodoroState } from "../context/PomodoroContext";

export const STORAGE_KEY = "pomovue:pomodoro";

const WORK_DURATION = WORK_MINUTES * 60;
const SHORT_BREAK_DURATION = SHORT_BREAK_MINUTES * 60;

/** 保存された totalDuration が現在の設定値と一致するか検証する */
const isValidDuration = (state: PomodoroState): boolean => {
  if (state.status === POMODORO_STATUS.WORKING) {
    return state.totalDuration === WORK_DURATION;
  }
  if (state.status === POMODORO_STATUS.BREAK) {
    return state.totalDuration === SHORT_BREAK_DURATION;
  }
  return true;
};

export const loadState = (): PomodoroState | null => {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as PomodoroState;
    if (!isValidDuration(parsed)) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    // localStorage 破損時にユーザーへ通知し、破損データを削除
    localStorage.removeItem(STORAGE_KEY);
    toast.error("タイマーの保存データが破損していたためリセットしました", {
      duration: 5000,
    });
    return null;
  }
};

export const saveState = (state: PomodoroState): void => {
  if (typeof window === "undefined") return;
  if (state.status === POMODORO_STATUS.IDLE) {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
};

/** アクティブなポモドーロのタスク ID を返す（なければ null） */
export const getActivePomodoroTaskId = (): string | null => {
  const state = loadState();
  if (!state || state.status === POMODORO_STATUS.IDLE) return null;
  return state.taskId;
};

/** アクティブなポモドーロのゴール ID を返す（なければ null） */
export const getActivePomodoroGoalId = (): string | null => {
  const state = loadState();
  if (!state || state.status === POMODORO_STATUS.IDLE) return null;
  return state.goalId;
};

export const recalculateTimeRemaining = (state: PomodoroState): number => {
  if (!state.startedAt) return state.timeRemaining;
  const elapsed = Math.floor((Date.now() - new Date(state.startedAt).getTime()) / 1000);
  return Math.max(0, state.totalDuration - elapsed);
};
