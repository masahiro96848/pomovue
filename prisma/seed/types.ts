import type {
  FocusLevel,
  GoalStatus,
  InterruptionReason,
  TaskPriority,
  TaskStatus,
} from "../../src/generated/prisma/client";

export type { FocusLevel };

// ---------- ゴール ----------

export type GoalDef = {
  name: string;
  description: string;
  color: string;
  status: GoalStatus;
};

// ---------- マイルストーン ----------

export type MilestoneDef = {
  goalName: string;
  title: string;
  startDate: Date;
  endDate: Date;
};

// ---------- タスク ----------

export type TaskDef = {
  goalName: string;
  title: string;
  status: TaskStatus;
  priority?: TaskPriority;
  scheduledDate?: Date;
  estimatedPomodoros?: number;
};

// ---------- TimeEntry ----------

export type TimeEntryDef = {
  taskId: string;
  startedAt: Date;
  endedAt: Date;
  durationMinutes: number;
  focusLevel: FocusLevel;
  sessionType: "pomodoro" | "manual";
  completed: boolean;
  interruptionReason: InterruptionReason | null;
};

// ---------- WeeklyReview ----------

export type WeeklyReviewDef = {
  weekStartDate: Date;
  completedTaskCount: number;
  achievement?: string | null;
  improvement?: string | null;
  nextAction?: string | null;
  memo?: string | null;
};

// ---------- ペルソナ ----------

export type PersonaDef = {
  email: string;
  password: string;
  name: string;
  label: string;
};
