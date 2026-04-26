"use client";

import { createContext, useCallback, useEffect, useRef, useState } from "react";

import { loadPomodoroSettings } from "./constants/pomodoro-settings";
import { createTimeEntry } from "./hooks/mutation/useCreateTimeEntry";

import type { CreateTimeEntryInput } from "@external/dto/time-entry/time-entry.dto";

function getSettings() {
  const s = loadPomodoroSettings();
  return {
    WORK_DURATION: s.workMinutes * 60,
    SHORT_BREAK_DURATION: s.shortBreakMinutes * 60,
    LONG_BREAK_DURATION: s.longBreakMinutes * 60,
    SESSIONS_BEFORE_LONG_BREAK: s.sessionsBeforeLongBreak,
    workMinutes: s.workMinutes,
  };
}
const STORAGE_KEY = "pomovue:pomodoro";

type Status = "idle" | "working" | "short_break" | "long_break";

type InterruptionReason = "external" | "self" | "meeting" | "other";

type PomodoroState = {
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

type PomodoroTask = {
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
  confirmInterruption: (saveEntry: boolean, reason: InterruptionReason | null) => void;
  dismissInterruptionModal: () => void;
  onSessionComplete: (callback: () => void) => () => void;
  extendBreak: () => void;
  shortenBreak: () => void;
};

const initialState: PomodoroState = {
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

function loadState(): PomodoroState | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    return JSON.parse(stored) as PomodoroState;
  } catch {
    return null;
  }
}

function saveState(state: PomodoroState) {
  if (typeof window === "undefined") return;
  if (state.status === "idle") {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
}

function recalculateTimeRemaining(state: PomodoroState): number {
  if (!state.startedAt) return state.timeRemaining;
  const elapsed = Math.floor((Date.now() - new Date(state.startedAt).getTime()) / 1000);
  return Math.max(0, state.totalDuration - elapsed);
}

export function PomodoroProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PomodoroState>(initialState);
  const [isPaused, setIsPaused] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  // Restore state from localStorage after hydration
  useEffect(() => {
    let cancelled = false;
    Promise.resolve(loadState()).then((saved) => {
      if (cancelled) return;
      if (saved && saved.status !== "idle") {
        const remaining = recalculateTimeRemaining(saved);
        if (remaining > 0) {
          setState({ ...saved, timeRemaining: remaining });
        } else if (saved.status === "working") {
          setState({ ...saved, timeRemaining: 0 });
          setShowCompletionModal(true);
        }
      }
      setIsHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const [todayPomodoroCount, setTodayPomodoroCount] = useState(0);
  const [showInterruptionModal, setShowInterruptionModal] = useState(false);
  const [interruptedMinutes, setInterruptedMinutes] = useState(0);
  const interruptionStateRef = useRef<{
    taskId: string;
    goalId: string | null;
    startedAt: string;
    durationMinutes: number;
  } | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionStartRef = useRef<string | null>(null);
  const sessionCompleteListenersRef = useRef<Set<() => void>>(new Set());

  // Persist state changes (skip before hydration to avoid overwriting localStorage)
  useEffect(() => {
    if (!isHydrated) return;
    saveState(state);
  }, [state, isHydrated]);

  // Recalculate on tab focus
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && !isPaused) {
        setState((prev) => {
          if (prev.status === "idle" || !prev.startedAt) return prev;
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
  }, [isPaused]);

  // Ref to track pending zero-transition, checked in interval
  const pendingZeroRef = useRef(false);

  // Timer interval — handles countdown and zero-transition
  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (state.status === "idle" || isPaused) return;

    // Check for pending zero on initial mount (restored state with timeRemaining=0)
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

      // Handle zero-transition outside of setState
      if (pendingZeroRef.current) {
        pendingZeroRef.current = false;
        setState((prev) => {
          if (prev.timeRemaining !== 0 || prev.status === "idle") return prev;

          if (prev.status === "working") {
            setShowCompletionModal(true);
            return prev;
          }

          if (prev.status === "short_break" || prev.status === "long_break") {
            const { WORK_DURATION } = getSettings();
            const now = new Date().toISOString();
            sessionStartRef.current = now;
            return {
              ...prev,
              status: "working",
              timeRemaining: WORK_DURATION,
              totalDuration: WORK_DURATION,
              startedAt: now,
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
  }, [state.status, isPaused]); // eslint-disable-line react-hooks/exhaustive-deps

  const startPomodoro = useCallback((task: PomodoroTask) => {
    const { WORK_DURATION } = getSettings();
    const now = new Date().toISOString();
    sessionStartRef.current = now;
    setState({
      status: "working",
      taskId: task.id,
      taskTitle: task.title,
      goalId: task.goalId,
      goalColor: task.goalColor,
      timeRemaining: WORK_DURATION,
      totalDuration: WORK_DURATION,
      sessionCount: 0,
      startedAt: now,
    });
    setIsPaused(false);
    setShowCompletionModal(false);
  }, []);

  const pausePomodoro = useCallback(() => {
    setIsPaused(true);
    setState((prev) => ({ ...prev, startedAt: null }));
  }, []);

  const resumePomodoro = useCallback(() => {
    const now = new Date();
    const resumeAt = new Date(now.getTime() - (state.totalDuration - state.timeRemaining) * 1000);
    setState((prev) => ({ ...prev, startedAt: resumeAt.toISOString() }));
    setIsPaused(false);
  }, [state.totalDuration, state.timeRemaining]);

  const skipBreak = useCallback(() => {
    if (state.status !== "short_break" && state.status !== "long_break") return;
    const { WORK_DURATION } = getSettings();
    const now = new Date().toISOString();
    sessionStartRef.current = now;
    setState((prev) => ({
      ...prev,
      status: "working",
      timeRemaining: WORK_DURATION,
      totalDuration: WORK_DURATION,
      startedAt: now,
    }));
  }, [state.status]);

  const extendBreak = useCallback(() => {
    if (state.status !== "short_break" && state.status !== "long_break") return;
    const extension = 5 * 60;
    setState((prev) => ({
      ...prev,
      timeRemaining: prev.timeRemaining + extension,
      totalDuration: prev.totalDuration + extension,
    }));
  }, [state.status]);

  const shortenBreak = useCallback(() => {
    if (state.status !== "short_break" && state.status !== "long_break") return;
    const reduction = 2 * 60;
    setState((prev) => ({
      ...prev,
      timeRemaining: Math.max(60, prev.timeRemaining - reduction),
      totalDuration: Math.max(60, prev.totalDuration - reduction),
    }));
  }, [state.status]);

  const stopPomodoro = useCallback(() => {
    if (state.status === "working") {
      const elapsedSeconds = state.totalDuration - state.timeRemaining;
      const minutes = Math.max(1, Math.round(elapsedSeconds / 60));
      const startedAt =
        sessionStartRef.current ?? new Date(Date.now() - elapsedSeconds * 1000).toISOString();

      if (state.taskId) {
        interruptionStateRef.current = {
          taskId: state.taskId,
          goalId: state.goalId,
          startedAt,
          durationMinutes: minutes,
        };
      }

      setInterruptedMinutes(minutes);
      setShowInterruptionModal(true);

      // Reset timer state but keep modal open
      setState(initialState);
      setIsPaused(false);
      setShowCompletionModal(false);
      sessionStartRef.current = null;
      return;
    }

    // 休憩中の停止は従来通り即リセット
    setState(initialState);
    setIsPaused(false);
    setShowCompletionModal(false);
    sessionStartRef.current = null;
  }, [state.status, state.totalDuration, state.timeRemaining, state.taskId, state.goalId]);

  const confirmInterruption = useCallback(
    async (saveEntry: boolean, reason: InterruptionReason | null) => {
      if (saveEntry && interruptionStateRef.current) {
        const { taskId, goalId, startedAt, durationMinutes } = interruptionStateRef.current;
        const endedAt = new Date().toISOString();

        const entry: CreateTimeEntryInput = {
          taskId,
          goalId: goalId ?? undefined,
          startedAt,
          endedAt,
          durationMinutes,
          focusLevel: "low",
          sessionType: "pomodoro",
          completed: false,
          interruptionReason: reason,
        };
        try {
          await createTimeEntry(entry);
          sessionCompleteListenersRef.current.forEach((cb) => cb());
        } catch {
          // Silently fail
        }
      }

      interruptionStateRef.current = null;
      setShowInterruptionModal(false);
      setInterruptedMinutes(0);
    },
    [],
  );

  const dismissInterruptionModal = useCallback(() => {
    interruptionStateRef.current = null;
    setShowInterruptionModal(false);
    setInterruptedMinutes(0);
  }, []);

  const completeSession = useCallback(
    async (focusLevel: "high" | "medium" | "low") => {
      const newCount = state.sessionCount + 1;
      const endedAt = new Date().toISOString();
      const { WORK_DURATION, workMinutes } = getSettings();
      const startedAt =
        sessionStartRef.current ?? new Date(Date.now() - WORK_DURATION * 1000).toISOString();

      // Create time entry
      if (state.taskId) {
        const entry: CreateTimeEntryInput = {
          taskId: state.taskId,
          goalId: state.goalId ?? undefined,
          startedAt,
          endedAt,
          durationMinutes: workMinutes,
          focusLevel,
          sessionType: "pomodoro",
          completed: true,
        };
        try {
          await createTimeEntry(entry);
          // Notify listeners (e.g. dashboard) to refresh data
          sessionCompleteListenersRef.current.forEach((cb) => cb());
        } catch {
          // Silently fail — user can see it in the UI later
        }
      }

      setShowCompletionModal(false);
      setTodayPomodoroCount((prev) => prev + 1);

      // Determine next break
      const { SHORT_BREAK_DURATION, LONG_BREAK_DURATION, SESSIONS_BEFORE_LONG_BREAK } =
        getSettings();
      const isLongBreak = newCount >= SESSIONS_BEFORE_LONG_BREAK;
      const breakDuration = isLongBreak ? LONG_BREAK_DURATION : SHORT_BREAK_DURATION;
      const breakStatus: Status = isLongBreak ? "long_break" : "short_break";
      const now = new Date().toISOString();

      setState((prev) => ({
        ...prev,
        status: breakStatus,
        timeRemaining: breakDuration,
        totalDuration: breakDuration,
        sessionCount: isLongBreak ? 0 : newCount,
        startedAt: now,
      }));
      sessionStartRef.current = null;
    },
    [state.sessionCount, state.taskId, state.goalId],
  );

  const dismissCompletionModal = useCallback(() => {
    setShowCompletionModal(false);
  }, []);

  const onSessionComplete = useCallback((callback: () => void) => {
    sessionCompleteListenersRef.current.add(callback);
    return () => {
      sessionCompleteListenersRef.current.delete(callback);
    };
  }, []);

  return (
    <PomodoroContext.Provider
      value={{
        state,
        isPaused,
        showCompletionModal,
        showInterruptionModal,
        interruptedMinutes,
        todayPomodoroCount,
        startPomodoro,
        pausePomodoro,
        resumePomodoro,
        skipBreak,
        stopPomodoro,
        completeSession,
        dismissCompletionModal,
        confirmInterruption,
        dismissInterruptionModal,
        onSessionComplete,
        extendBreak,
        shortenBreak,
      }}
    >
      {children}
    </PomodoroContext.Provider>
  );
}
