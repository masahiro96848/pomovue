// --- カンバンカラムID ---
export const COLUMN_ID = {
  TODAY: "today",
  DONE: "done",
  UNASSIGNED: "unassigned",
  NEXT_WEEK: "next_week",
  MON: "mon",
  TUE: "tue",
  WED: "wed",
  THU: "thu",
  FRI: "fri",
  SAT: "sat",
  SUN: "sun",
} as const;

/** 月〜日の曜日カラムID（順序付き） */
export const DAY_COLUMN_IDS = [
  COLUMN_ID.MON,
  COLUMN_ID.TUE,
  COLUMN_ID.WED,
  COLUMN_ID.THU,
  COLUMN_ID.FRI,
  COLUMN_ID.SAT,
  COLUMN_ID.SUN,
] as const;

/** 曜日カラムの日本語ラベル */
export const DAY_COLUMN_LABELS: Record<string, string> = {
  [COLUMN_ID.MON]: "月",
  [COLUMN_ID.TUE]: "火",
  [COLUMN_ID.WED]: "水",
  [COLUMN_ID.THU]: "木",
  [COLUMN_ID.FRI]: "金",
  [COLUMN_ID.SAT]: "土",
  [COLUMN_ID.SUN]: "日",
};
