import { addDaysToDateString } from "../../shared/lib/time-grid";

// 月表示グリッド用の純粋ユーティリティ（日曜始まり・6 週 42 セル固定で高さを安定させる）。

/** Date → その月の 1 日の "YYYY-MM-DD"（月アンカー） */
export const getMonthAnchor = (date: Date): string => {
  const yyyy = date.getFullYear();
  const mm = (date.getMonth() + 1).toString().padStart(2, "0");
  return `${yyyy}-${mm}-01`;
};

/** 月アンカー（"YYYY-MM-01"）に N ヶ月加算した月アンカーを返す */
export const addMonths = (monthAnchor: string, delta: number): string => {
  const [year, month] = monthAnchor.split("-").map(Number);
  const base = new Date(year ?? 1970, (month ?? 1) - 1 + delta, 1);
  return getMonthAnchor(base);
};

/** 月アンカーから、グリッドに並べる 42 日（日曜始まり・前後の月を含む）を返す */
export const buildMonthGrid = (monthAnchor: string): string[] => {
  const first = new Date(`${monthAnchor}T00:00:00`);
  const startOffset = first.getDay(); // 0=日
  const gridStart = addDaysToDateString(monthAnchor, -startOffset);
  return Array.from({ length: 42 }, (_, i) => addDaysToDateString(gridStart, i));
};

/** "YYYY-MM-01" → "YYYY年 M月" */
export const formatMonthLabel = (monthAnchor: string): string => {
  const [year, month] = monthAnchor.split("-").map(Number);
  return `${year}年 ${month}月`;
};

/** "YYYY-MM-DD" が月アンカーと同じ月か（前後月セルの淡色表示判定） */
export const isSameMonth = (dateStr: string, monthAnchor: string): boolean =>
  dateStr.slice(0, 7) === monthAnchor.slice(0, 7);
