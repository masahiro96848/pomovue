import type { Task } from "@features/goals/detail/types/task";

import type { COLUMN_ID } from "../constants";

export type DashboardViewMode = "board" | "calendar";

export type DashboardTask = Task & {
  goal: { id: string; name: string; color: string | null } | null;
  pomodoroCount: number;
};

export type KanbanColumnId = (typeof COLUMN_ID)[keyof typeof COLUMN_ID];
