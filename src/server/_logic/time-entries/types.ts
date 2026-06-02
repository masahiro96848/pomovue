export type FocusLevel = "high" | "medium" | "low";
export type SessionType = "pomodoro" | "manual";
export type InterruptionReason = "external" | "self" | "meeting" | "other";

export type TimeEntryFilters = {
  taskId?: string;
  sessionType?: SessionType;
  completed?: boolean;
  from?: string; // startedAt の下限（ISO 日時）
  to?: string; // startedAt の上限（ISO 日時）
};

export type CreateTimeEntryInput = {
  taskId: string;
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  focusLevel?: FocusLevel | null;
  sessionType: SessionType;
  completed?: boolean;
  interruptionReason?: InterruptionReason | null;
};

// 集中度のみ更新可能。値で更新 / null でクリア。
export type UpdateTimeEntryInput = {
  focusLevel: FocusLevel | null;
};
