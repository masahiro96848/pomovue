"use client";

import { createContext } from "react";

export type Status = "idle" | "working" | "short_break" | "long_break";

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
  showInterruptionModal: boolean;
  interruptedMinutes: number;
  todayPomodoroCount: number;
  startPomodoro: (task: PomodoroTask) => void;
  pausePomodoro: () => void;
  resumePomodoro: () => void;
  skipBreak: () => void;
  stopPomodoro: () => void;
  completeSession: (focusLevel: "high" | "medium" | "low") => void;
  dismissCompletionModal: () => void;
  confirmInterruption: (
    saveEntry: boolean,
    reason: InterruptionReason | null,
    focusLevel: "high" | "medium" | "low",
  ) => void;
  dismissInterruptionModal: () => void;
  onSessionComplete: (callback: () => void) => () => void;
  startBreak: () => void;
  extendBreak: () => void;
  shortenBreak: () => void;
};

export const initialState: PomodoroState = {
  status: "idle",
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
