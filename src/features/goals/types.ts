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
