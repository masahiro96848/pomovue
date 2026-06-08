import type { CalendarTask } from "../types";

const MINUTES_PER_POMODORO = 30;
const MS_PER_MINUTE = 60 * 1000;
const DEFAULT_DURATION_MS = MINUTES_PER_POMODORO * MS_PER_MINUTE;

export type Schedule = {
  scheduledDate: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
};

/**
 * カレンダー内移動: ドロップ先の日付・開始時刻へ移し、長さ（duration）は維持する。
 * 終了が無いタスクには既定長（1 ポモ = 30 分）を充てる。
 */
export const buildMovedSchedule = (
  task: CalendarTask,
  dateStr: string,
  startHourMinute: string,
): Schedule => {
  const oldStart = task.scheduledStartTime ? new Date(task.scheduledStartTime) : null;
  const oldEnd = task.scheduledEndTime ? new Date(task.scheduledEndTime) : null;
  const durationMs =
    oldStart && oldEnd ? oldEnd.getTime() - oldStart.getTime() : DEFAULT_DURATION_MS;

  const start = new Date(`${dateStr}T${startHourMinute}:00`);
  const end = new Date(start.getTime() + durationMs);

  return {
    scheduledDate: dateStr,
    scheduledStartTime: start.toISOString(),
    scheduledEndTime: end.toISOString(),
  };
};

/**
 * リサイズ: 終了時刻のみ変更する。最小でも開始 + 1 ポモ（30 分）の長さを確保する。
 * 開始 / 日付が無い場合は変更しない。
 */
export const buildResizedEndTime = (task: CalendarTask, endHourMinute: string): string | null => {
  if (!task.scheduledStartTime || !task.scheduledDate) return task.scheduledEndTime;

  const dateStr = task.scheduledDate.slice(0, 10);
  const start = new Date(task.scheduledStartTime);
  const newEnd = new Date(`${dateStr}T${endHourMinute}:00`);
  const minEnd = new Date(start.getTime() + DEFAULT_DURATION_MS);
  const effectiveEnd = newEnd < minEnd ? minEnd : newEnd;

  return effectiveEnd.toISOString();
};

/**
 * インボックス → カレンダー: ドロップ位置から開始時刻を決め、推定ポモ数で長さを算出する。
 * 推定が無ければ 1 ポモ（30 分）を充てる。
 */
export const buildScheduleFromInbox = (
  dateStr: string,
  startHourMinute: string,
  estimatedPomodoros: number | null,
): Schedule => {
  const durationMinutes =
    estimatedPomodoros && estimatedPomodoros > 0
      ? estimatedPomodoros * MINUTES_PER_POMODORO
      : MINUTES_PER_POMODORO;

  const start = new Date(`${dateStr}T${startHourMinute}:00`);
  const end = new Date(start.getTime() + durationMinutes * MS_PER_MINUTE);

  return {
    scheduledDate: dateStr,
    scheduledStartTime: start.toISOString(),
    scheduledEndTime: end.toISOString(),
  };
};
