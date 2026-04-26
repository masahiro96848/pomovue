import type { Task } from "@features/goals/detail/types/task";

export type DashboardViewMode = "board" | "calendar";

export type DashboardTask = Task & {
  goal: { id: string; name: string; color: string | null } | null;
  pomodoroCount: number;
};

export type KanbanColumnId =
  | "today"
  | "done"
  | "unassigned"
  | "mon"
  | "tue"
  | "wed"
  | "thu"
  | "fri"
  | "sat"
  | "sun"
  | "next_week";
