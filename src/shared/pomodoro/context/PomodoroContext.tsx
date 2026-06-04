import { createContext } from "react";

import type { components } from "@external/api-client/generated/types";

type FocusLevel = components["schemas"]["FocusLevel"];

export const POMODORO_STATUS = {
  IDLE: "idle",
  WORKING: "working",
  BREAK: "break",
} as const;

export type Status = (typeof POMODORO_STATUS)[keyof typeof POMODORO_STATUS];

export type InterruptionReason = "external" | "self" | "meeting" | "other";

export type PomodoroState = {
  status: Status;
  taskId: string | null;
  taskTitle: string;
  goalId: string | null;
  goalColor: string | null;
  timeRemaining: number;
  totalDuration: number;
  sessionCount: number;
  startedAt: string | null;
};

export type PomodoroTask = {
  id: string;
  title: string;
  goalId: string | null;
  goalColor: string | null;
};

export type PomodoroContextValue = {
  state: PomodoroState;
  isPaused: boolean;
  showCompletionModal: boolean;
  isLiveCompletion: boolean;
  showInterruptionModal: boolean;
  interruptedMinutes: number;
  todayPomodoroCount: number;
  autoRecordedEntryId: string | null;
  startPomodoro: (task: PomodoroTask) => void;
  pausePomodoro: () => void;
  resumePomodoro: () => void;
  stopPomodoro: () => void;
  stopBreak: () => void;
  updateFocusLevel: (focusLevel: FocusLevel, recoveryEntryId?: string | null) => void;
  dismissCompletionModal: () => void;
  confirmInterruption: (
    saveEntry: boolean,
    reason: InterruptionReason | null,
    focusLevel: FocusLevel,
  ) => Promise<void>;
  dismissInterruptionModal: () => void;
  onSessionComplete: (callback: () => void) => () => void;
  startBreak: () => void;
};

export const initialState: PomodoroState = {
  status: POMODORO_STATUS.IDLE,
  taskId: null,
  taskTitle: "",
  goalId: null,
  goalColor: null,
  timeRemaining: 0,
  totalDuration: 0,
  sessionCount: 0,
  startedAt: null,
};

export const PomodoroContext = createContext<PomodoroContextValue | null>(null);
