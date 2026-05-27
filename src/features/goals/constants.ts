// --- ゴールステータス ---
export const GOAL_STATUS = {
  ACTIVE: "active",
  COMPLETED: "completed",
  ARCHIVED: "archived",
} as const;

// --- タスク優先度 ---
export const TASK_PRIORITY = {
  HIGH: "high",
} as const;

// --- タスクステータス ---
export const TASK_STATUS = {
  TODO: "todo",
  DONE: "done",
} as const;
