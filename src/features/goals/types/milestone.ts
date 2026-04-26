export type MilestoneStatus = "open" | "closed";

export type Milestone = {
  id: string;
  goalId: string;
  title: string;
  description: string | null;
  status: MilestoneStatus;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
};
