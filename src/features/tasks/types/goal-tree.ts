export type GoalTreeTask = {
  id: string;
  title: string;
  priority: "high" | null;
  scheduledDate: string | null;
};

export type GoalTreeItem = {
  id: string;
  name: string;
  color: string | null;
  startDate: string | null;
  endDate: string | null;
  /**
   * このゴールに紐づくタスク。
   * Commit 2 で API レスポンスを `tasks` にリネームする予定。それまで API の `unassignedTasks`
   * を引き続き使用する（milestone に紐づくタスクは API 側で除外される予定だが、Commit 1
   * の時点では API がまだ milestone ネストを返すため、unassignedTasks のみを参照する）。
   */
  unassignedTasks: GoalTreeTask[];
};
