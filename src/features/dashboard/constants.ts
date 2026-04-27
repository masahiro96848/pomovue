// --- タスクステータス ---
export const TASK_STATUS = {
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  DONE: "done",
} as const;

// --- ドロップゾーンID ---
export const DROP_ID = {
  TODAY: "col:today",
  DONE: "col:done",
  dayPrefix: "day:",
} as const;

// --- デフォルトカラー ---
export const DEFAULT_GOAL_COLOR = "#94a3b8";

// --- ダッシュボード設定 ---
export const DASHBOARD = {
  FUTURE_DAYS: 3,
} as const;

// --- D&Dセンサー設定 ---
export const DRAG_SENSOR = {
  POINTER_DISTANCE: 5,
  TOUCH_DELAY: 200,
  TOUCH_TOLERANCE: 5,
} as const;
