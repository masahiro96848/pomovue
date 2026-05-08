import type { Task } from "@features/goals/detail/types/task";

import type { COLUMN_ID } from "../constants";

export type KanbanViewMode = "board" | "calendar";

export type KanbanTask = Task & {
  goal: { id: string; name: string; color: string | null } | null;
  pomodoroCount: number;
  totalMinutes: number;
};

export type KanbanColumnId = (typeof COLUMN_ID)[keyof typeof COLUMN_ID];
