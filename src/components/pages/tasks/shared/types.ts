export type TaskStatus = "todo" | "done";
export type TaskPriority = "high";

export type TaskGoal = {
  id: string;
  name: string;
  color: string | null;
};

// 週間目標バナー（Issue #416）の進捗 1 件分。Phase4 はモック、Phase5 で API 集計に置き換え。
export type WeeklyGoalProgress = {
  id: string;
  name: string;
  color: string | null;
  // 数値目標（週の目標 pomo 数）。null = 数値目標なし（手動チェック型ゴール）
  targetPomodoros: number | null;
  donePomodoros: number;
  isAchieved: boolean;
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
