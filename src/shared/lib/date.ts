// --- 曜日ラベル ---

export const DAY_LABELS_JA: Record<number, string> = {
  0: "日",
  1: "月",
  2: "火",
  3: "水",
  4: "木",
  5: "金",
  6: "土",
};

export const DAY_LABELS_EN: Record<number, string> = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};

// --- フォーマット関数 ---

/** Date → "2025-04-28" */
export const toDateString = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

/** "2025-04-28" → "2025/4/28" */
export const formatDate = (dateStr: string): string => {
  const [y, m, d] = dateStr.slice(0, 10).split("-");
  return `${y}/${m}/${d}`;
};

/** "2025-04-28" → "2025/4/28（月）" */
export const formatDateWithDay = (dateStr: string): string => {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}（${DAY_LABELS_JA[d.getDay()]}）`;
};

/** "2025-04-28" → "4/28（月）" */
export const formatShortDateWithDay = (dateStr: string): string => {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}（${DAY_LABELS_JA[d.getDay()]}）`;
};

/** "2025-04-28" → "4月" */
export const getMonthLabel = (dateStr: string): string => {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}月`;
};

/** 93 → "1h 33m" （分は0埋め2桁） */
export const formatMinutes = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
};

/** 93 → "1時間33分" */
export const formatMinutesJa = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}分`;
  return m === 0 ? `${h}時間` : `${h}時間${m}分`;
};

/** 1500 → "25:00" */
export const formatSeconds = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

/** "14:30:00" → "14:30" */
export const formatTimeString = (timeStr: string): string => {
  return timeStr.slice(0, 5);
};

// --- 日付計算 ---

/** 週の月曜日を取得（月曜始まり・ローカルTZ） */
export const getMonday = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

/** 週の月曜日を取得（月曜始まり・UTC） */
export const getMondayUTC = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

/** 週の日曜日を取得（日曜始まり・UTC） */
export const getSundayUTC = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getUTCDay();
  d.setUTCDate(d.getUTCDate() - day);
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

/** Date → "YYYY-MM-DD"（UTC ベース） */
export const toDateStringUTC = (date: Date): string => {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

/** 指定日数を加算した Date を返す（UTC・時刻成分は保持。負値で過去に遡れる） */
export const addDaysUTC = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
};

/** 週の終了境界（開始日=Sunday UTC から土曜 23:59:59.999 UTC）を返す。期間クエリの上限に使う */
export const getWeekEndUTC = (weekStart: Date): Date => {
  const end = new Date(weekStart);
  end.setUTCDate(end.getUTCDate() + 6);
  end.setUTCHours(23, 59, 59, 999);
  return end;
};

// --- JST (UTC+9) 変換 ---

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** UTC の Date を JST として扱った Date を返す（内部用） */
const toJSTDate = (date: Date): Date => {
  return new Date(date.getTime() + JST_OFFSET_MS);
};

/** Date → "YYYY-MM-DD"（JST ベース） */
export const toDateStringJST = (date: Date): string => {
  const jst = toJSTDate(date);
  const y = jst.getUTCFullYear();
  const m = String(jst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(jst.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

/** 今日の 00:00:00 を JST 基準で取得（UTC の Date として返す） */
export const getTodayJST = (): Date => {
  const now = new Date();
  const jst = toJSTDate(now);
  jst.setUTCHours(0, 0, 0, 0);
  // JST 0:00 を UTC に戻す
  return new Date(jst.getTime() - JST_OFFSET_MS);
};

/** 週の月曜日を取得（月曜始まり・JST） */
export const getMondayJST = (date: Date): Date => {
  const jst = toJSTDate(date);
  const day = jst.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  jst.setUTCDate(jst.getUTCDate() + diff);
  jst.setUTCHours(0, 0, 0, 0);
  // JST 0:00 を UTC に戻す
  return new Date(jst.getTime() - JST_OFFSET_MS);
};

/** 同日判定 */
export const isSameDay = (a: Date, b: Date): boolean => {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
};

/** ISO文字列 → "YYYY-MM-DD" 抽出 */
export const extractDateStr = (isoStr: string | null | undefined): string | undefined => {
  return isoStr?.slice(0, 10);
};

/** 土日判定 */
export const isWeekend = (dayOfWeek: number): boolean => {
  return dayOfWeek === 0 || dayOfWeek === 6;
};

/** 英語ラベルの日曜判定 */
export const isSunday = (dayLabel: string): boolean => {
  return dayLabel === DAY_LABELS_EN[0];
};
