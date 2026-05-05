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

// --- タスク優先度 ---
export const TASK_PRIORITY = {
  HIGH: "high",
} as const;

// --- タスクステータス ---
export const TASK_STATUS = {
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  DONE: "done",
} as const;
