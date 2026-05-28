export type WeeklyTrendBucket = {
  /** 月曜起点の週開始日（YYYY-MM-DD） */
  weekStart: string;
  pomodoroCount: number;
};

export type GoalDetailStats = {
  cumulativePomodoroCount: number;
  cumulativeWorkMinutes: number;
  weeklyPomodoroCount: number;
  todoTaskCount: number;
  doneTaskCount: number;
  weeklyTrend: WeeklyTrendBucket[];
};
