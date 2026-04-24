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
  goalId: string;
  milestoneId: string | null;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "done";
  priority: "low" | "medium" | "high" | null;
  category: string | null;
  deadline: string | null;
  createdAt: string;
  updatedAt: string;
};
