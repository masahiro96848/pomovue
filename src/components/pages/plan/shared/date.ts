// 計画ボードで使う純粋な日付ユーティリティ（ローカルタイム基準）。

/** "YYYY-MM-DD" 形式の日付文字列に N 日加算する */
export const addDaysToDateString = (dateStr: string, days: number): string => {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = (d.getMonth() + 1).toString().padStart(2, "0");
  const dd = d.getDate().toString().padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

/** 月曜始まりの「その週」の範囲を返す（"YYYY-MM-DD"） */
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

/** "YYYY-MM-DD" → "M/D（曜）" 形式 */
export const formatShortDayLabel = (dateStr: string): string => {
  const d = new Date(`${dateStr}T00:00:00`);
  const dayNames = ["日", "月", "火", "水", "木", "金", "土"];
  return `${d.getMonth() + 1}/${d.getDate()}（${dayNames[d.getDay()] ?? ""}）`;
};
