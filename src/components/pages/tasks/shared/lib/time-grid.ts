import {
  CALENDAR_VIEW_MODE,
  FEW_DAYS_COUNT,
  TIME_GRID,
  type CalendarViewMode,
} from "../constants/time-grid";

/** ISO 文字列 or Date から、その日の 00:00 起点の経過分を返す */
const minutesFromMidnight = (input: string | Date): number => {
  const d = typeof input === "string" ? new Date(input) : input;
  return d.getHours() * 60 + d.getMinutes();
};

/** 開始時刻のグリッド上の top（px）— START_HOUR を 0 とした位置 */
export const getTopPxFromStartTime = (startTime: string | Date): number => {
  const minutes = minutesFromMidnight(startTime);
  const offset = minutes - TIME_GRID.START_HOUR * 60;
  return (offset / TIME_GRID.SLOT_MINUTES) * TIME_GRID.SLOT_HEIGHT_PX;
};

/** 開始 / 終了から高さ（px）— 終了が無い場合は 1 スロット分 */
export const getHeightPxFromRange = (
  startTime: string | Date,
  endTime: string | Date | null,
): number => {
  const start = minutesFromMidnight(startTime);
  const end = endTime ? minutesFromMidnight(endTime) : start + TIME_GRID.SLOT_MINUTES;
  const durationMinutes = Math.max(end - start, TIME_GRID.SLOT_MINUTES);
  return (durationMinutes / TIME_GRID.SLOT_MINUTES) * TIME_GRID.SLOT_HEIGHT_PX;
};

/** "HH:MM" 表記でフォーマット */
export const formatHourMinute = (input: string | Date): string => {
  const d = typeof input === "string" ? new Date(input) : input;
  const hh = d.getHours().toString().padStart(2, "0");
  const mm = d.getMinutes().toString().padStart(2, "0");
  return `${hh}:${mm}`;
};

/** 現在時刻が表示範囲（START_HOUR〜END_HOUR）内かどうか */
export const isNowVisible = (now: Date): boolean => {
  const hour = now.getHours();
  return hour >= TIME_GRID.START_HOUR && hour < TIME_GRID.END_HOUR;
};

/** 現在時刻にスクロールする際の top（px）— 4 スロットぶん上にオフセット */
export const getInitialScrollTopPx = (now: Date): number => {
  const nowTop = getTopPxFromStartTime(now);
  return Math.max(nowTop - TIME_GRID.SLOT_HEIGHT_PX * 4, 0);
};

/** "YYYY-MM-DD" 形式の日付文字列に N 日加算する */
export const addDaysToDateString = (dateStr: string, days: number): string => {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = (d.getMonth() + 1).toString().padStart(2, "0");
  const dd = d.getDate().toString().padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

/** 月曜始まりの「今週」の範囲を返す（"YYYY-MM-DD"） */
export const getWeekRange = (today: Date): { weekStart: string; weekEnd: string } => {
  const day = today.getDay();
  const mondayOffset = day === 0 ? 6 : day - 1;
  const monday = new Date(today);
  monday.setDate(today.getDate() - mondayOffset);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const fmt = (d: Date): string => {
    const yyyy = d.getFullYear();
    const mm = (d.getMonth() + 1).toString().padStart(2, "0");
    const dd = d.getDate().toString().padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };
  return { weekStart: fmt(monday), weekEnd: fmt(sunday) };
};

/** 表示モードと起点日から、グリッドに並べる日付配列を返す（Today=1 日 / 3 日=連続 3 日） */
export const getVisibleDates = (viewMode: CalendarViewMode, anchorDate: string): string[] => {
  if (viewMode === CALENDAR_VIEW_MODE.TODAY) return [anchorDate];
  return Array.from({ length: FEW_DAYS_COUNT }, (_, i) => addDaysToDateString(anchorDate, i));
};

/** 表示モードでの前後ナビゲーションの移動日数（Today=1 / 3 日=3 日まとめて） */
export const getNavStepDays = (viewMode: CalendarViewMode): number =>
  viewMode === CALENDAR_VIEW_MODE.TODAY ? 1 : FEW_DAYS_COUNT;

/** "YYYY-MM-DD" → "M/D（曜）" 形式 */
export const formatShortDayLabel = (dateStr: string): string => {
  const d = new Date(`${dateStr}T00:00:00`);
  const dayNames = ["日", "月", "火", "水", "木", "金", "土"];
  return `${d.getMonth() + 1}/${d.getDate()}（${dayNames[d.getDay()] ?? ""}）`;
};

/** カレンダーヘッダーの日付レンジラベル（Today なら 1 日、3 日なら範囲表示） */
export const buildRangeLabel = (
  viewMode: CalendarViewMode,
  visibleDateStrings: string[],
): string => {
  if (viewMode === CALENDAR_VIEW_MODE.TODAY) {
    return formatShortDayLabel(visibleDateStrings[0] ?? "");
  }
  const first = visibleDateStrings[0];
  const last = visibleDateStrings[visibleDateStrings.length - 1];
  if (!first || !last) return "";
  return `${formatShortDayLabel(first)} – ${formatShortDayLabel(last)}`;
};
