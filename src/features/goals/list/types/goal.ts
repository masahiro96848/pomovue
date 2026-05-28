export type GoalStatus = "active" | "completed" | "archived";

export type Goal = {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  status: GoalStatus;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
};

/** ゴール一覧のカードに表示する集計値 */
export type GoalStats = {
  /** 今週（月曜〜次月曜 JST）の完了ポモドーロ数 */
  weeklyPomodoroCount: number;
  /** 全期間の完了ポモドーロ数 */
  cumulativePomodoroCount: number;
  /** 全期間の作業時間（分） */
  cumulativeWorkMinutes: number;
  /** 未完了タスク数 */
  todoTaskCount: number;
};

export type GoalWithStats = Goal & { stats: GoalStats };
