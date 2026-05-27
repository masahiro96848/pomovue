export type SessionType = "pomodoro" | "manual";

export type FocusLevel = "high" | "medium" | "low";

export type InterruptionReason = "external" | "self" | "meeting" | "other";

export type TaskHistoryEntry = {
  id: string;
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  sessionType: SessionType;
  completed: boolean;
  focusLevel: FocusLevel | null;
  interruptionReason: InterruptionReason | null;
};
