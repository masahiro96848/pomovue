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
