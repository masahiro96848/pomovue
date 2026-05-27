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
  tasks: GoalTreeTask[];
};
