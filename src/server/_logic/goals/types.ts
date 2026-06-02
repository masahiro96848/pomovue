export type GoalStatus = "active" | "completed" | "archived";

export type CreateGoalInput = {
  name: string;
  description?: string;
  color?: string;
  startDate?: string;
  endDate?: string;
};

export type UpdateGoalInput = Partial<CreateGoalInput> & { status?: GoalStatus };
