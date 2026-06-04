export type TaskStatus = "todo" | "done";
export type TaskPriority = "high";

export type TaskGoal = {
  id: string;
  name: string;
  color: string | null;
};

// カレンダー表示に必要な集計値（ゴール / 完了 pomo 数 / 合計分）を含んだ Task。
// Phase5 で /api/tasks/kanban の生成型に整合させる。
export type CalendarTask = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority | null;
  goalId: string | null;
  scheduledDate: string | null;
  scheduledStartTime: string | null;
  scheduledEndTime: string | null;
  estimatedPomodoros: number | null;
  addedToTodayAt: string | null;
  goal: TaskGoal | null;
  pomodoroCount: number;
  totalMinutes: number;
};
