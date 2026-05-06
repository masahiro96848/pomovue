"use client";

import { createContext } from "react";

import type { FocusLevel } from "@external/dto/time-entry/time-entry.dto";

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
  startPomodoro: (task: PomodoroTask) => void;
  pausePomodoro: () => void;
  resumePomodoro: () => void;
  skipBreak: () => void;
  stopPomodoro: () => void;
  completeSession: (focusLevel: FocusLevel | null) => void;
  dismissCompletionModal: () => void;
  confirmInterruption: (
    saveEntry: boolean,
    reason: InterruptionReason | null,
    focusLevel: FocusLevel,
  ) => void;
  dismissInterruptionModal: () => void;
  onSessionComplete: (callback: () => void) => () => void;
  startBreak: () => void;
  extendBreak: () => void;
  shortenBreak: () => void;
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
