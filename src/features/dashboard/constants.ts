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

// --- 曜日ラベル ---
export const DAY_LABELS_EN: Record<number, string> = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};

export const DAY_LABELS_JA: Record<number, string> = {
  0: "日",
  1: "月",
  2: "火",
  3: "水",
  4: "木",
  5: "金",
  6: "土",
};

// --- 日付ユーティリティ ---
export function extractDateStr(isoStr: string | null | undefined): string | undefined {
  return isoStr?.slice(0, 10);
}

export function isWeekend(dayOfWeek: number): boolean {
  return dayOfWeek === 0 || dayOfWeek === 6;
}

export function isSunday(dayLabel: string): boolean {
  return dayLabel === DAY_LABELS_EN[0];
}
