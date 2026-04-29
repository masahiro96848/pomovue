// --- ドロップゾーンID ---
export const DROP_ID = {
  TODAY: "col:today",
  DONE: "col:done",
  dayPrefix: "day:",
} as const;

// --- D&Dセンサー設定 ---
export const DRAG_SENSOR = {
  POINTER_DISTANCE: 5,
  TOUCH_DELAY: 200,
  TOUCH_TOLERANCE: 5,
} as const;
