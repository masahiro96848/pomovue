export type Goal = {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  status: "active" | "completed" | "archived";
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Milestone = {
  id: string;
  goalId: string;
  title: string;
  description: string | null;
  status: "open" | "closed";
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Task = {
  id: string;
  goalId: string | null;
  milestoneId: string | null;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "done";
  priority: "low" | "medium" | "high" | null;
  category: string | null;
  deadline: string | null;
  scheduledDate: string | null;
  scheduledStartTime: string | null;
  scheduledEndTime: string | null;
  estimatedPomodoros: number | null;
  addedToTodayAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
