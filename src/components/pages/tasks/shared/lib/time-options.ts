import { TIME_GRID } from "../constants/time-grid";

export type TimeOption = { value: string; label: string };

/** SLOT_MINUTES 刻みの時刻選択肢 (00:00 〜 23:45) */
const TIME_SLOTS: TimeOption[] = (() => {
  const slotsPerDay = (24 * 60) / TIME_GRID.SLOT_MINUTES;
  return Array.from({ length: slotsPerDay }, (_, i) => {
    const total = i * TIME_GRID.SLOT_MINUTES;
    const hh = Math.floor(total / 60)
      .toString()
      .padStart(2, "0");
    const mm = (total % 60).toString().padStart(2, "0");
    const value = `${hh}:${mm}`;
    return { value, label: value };
  });
})();

/** 「未設定」を先頭に含む時刻選択肢（予定解除に使用） */
export const TIME_OPTIONS: TimeOption[] = [{ value: "", label: "—" }, ...TIME_SLOTS];

/** ISO 文字列から "HH:MM" を抽出。null や不正な値は空文字 */
export const extractHourMinute = (iso: string | null): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
};

/** "HH:MM" に分を加算した "HH:MM" を返す（日跨ぎは 24 時間で剰余） */
export const addMinutesToHourMinute = (hm: string, minutes: number): string => {
  const [h = "0", m = "0"] = hm.split(":");
  const total = Number(h) * 60 + Number(m) + minutes;
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${hh.toString().padStart(2, "0")}:${mm.toString().padStart(2, "0")}`;
};

/**
 * YYYY-MM-DD + HH:MM（ローカル時刻）から API 契約に合う ISO タイムスタンプ（TZ 付き）を作る。
 * サーバの isoTimestamp 検証と timestamp_ms 保存に合わせ、ローカル時刻を絶対時刻へ変換する。
 * 表示側は new Date(iso).getHours() でローカルへ戻すため往復でズレない。入力が欠けていれば null。
 */
export const buildLocalIso = (dateStr: string, hourMinute: string): string | null => {
  if (!dateStr || !hourMinute) return null;
  const date = new Date(`${dateStr}T${hourMinute}:00`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
};

const MINUTES_PER_POMODORO = 30;

/** 開始/終了の "HH:MM" から推定ポモ数（30 分 = 1 pomo）。範囲が無効なら null */
export const computeEstimatedPomodoros = (startHM: string, endHM: string): number | null => {
  if (!startHM || !endHM) return null;
  const [sh = "0", sm = "0"] = startHM.split(":");
  const [eh = "0", em = "0"] = endHM.split(":");
  const duration = Number(eh) * 60 + Number(em) - (Number(sh) * 60 + Number(sm));
  if (duration <= 0) return null;
  return Math.ceil(duration / MINUTES_PER_POMODORO);
};
