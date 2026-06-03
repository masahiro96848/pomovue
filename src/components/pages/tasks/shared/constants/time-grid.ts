export const TIME_GRID = {
  START_HOUR: 4,
  END_HOUR: 24,
  SLOT_MINUTES: 30,
  SLOT_HEIGHT_PX: 24,
  /** ドラッグ&ドロップ時の開始時刻スナップ粒度（分） */
  SNAP_MINUTES: 15,
} as const;

export const TOTAL_HOURS = TIME_GRID.END_HOUR - TIME_GRID.START_HOUR;
export const TOTAL_SLOTS = TOTAL_HOURS * (60 / TIME_GRID.SLOT_MINUTES);
export const HOUR_HEIGHT_PX = TIME_GRID.SLOT_HEIGHT_PX * (60 / TIME_GRID.SLOT_MINUTES);
/** スナップ粒度 1 単位の高さ（px）— 15 分 = SLOT_HEIGHT * (15/30) */
export const SNAP_HEIGHT_PX =
  (TIME_GRID.SNAP_MINUTES / TIME_GRID.SLOT_MINUTES) * TIME_GRID.SLOT_HEIGHT_PX;

export const CALENDAR_VIEW_MODE = {
  TODAY: "today",
  FEW_DAYS: "few-days",
} as const;

export type CalendarViewMode = (typeof CALENDAR_VIEW_MODE)[keyof typeof CALENDAR_VIEW_MODE];

export const FEW_DAYS_COUNT = 3;
