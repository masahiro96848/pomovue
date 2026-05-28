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

// ---------- タスク ----------

export type TaskDef = {
  goalName: string;
  title: string;
  status: TaskStatus;
  priority?: TaskPriority;
  scheduledDate?: Date;
  scheduledStartTime?: Date;
  scheduledEndTime?: Date;
  estimatedPomodoros?: number;
};

/** カレンダー上のスケジュールヒント（dayOffset=0 は今日, JST 基準） */
export type ScheduleHint = {
  /** 0=今日, 1=明日, 2=明後日 */
  dayOffset: number;
  startHour: number;
  startMin?: number;
  durationMinutes: number;
};

/** スケジュール付きタスク定義（カレンダーに配置される） */
export type ScheduledTaskDef = Omit<
  TaskDef,
  "scheduledDate" | "scheduledStartTime" | "scheduledEndTime"
> & {
  schedule: ScheduleHint;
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
