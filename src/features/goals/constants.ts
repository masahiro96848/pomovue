// --- ゴールステータス ---
export const GOAL_STATUS = {
  ACTIVE: "active",
  COMPLETED: "completed",
  ARCHIVED: "archived",
} as const;

// --- マイルストーンステータス ---
export const MILESTONE_STATUS = {
  OPEN: "open",
  CLOSED: "closed",
} as const;

// --- タスクステータス ---
export const TASK_STATUS = {
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  DONE: "done",
} as const;
