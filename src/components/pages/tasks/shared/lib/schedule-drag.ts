import { TIME_GRID } from "../constants/time-grid";

import { snapPxToHourMinute } from "./snap-time";
import { getTopPxFromStartTime } from "./time-grid";

import type { CalendarTask } from "../types";

const DAY_START_MIN = TIME_GRID.START_HOUR * 60;
const DAY_END_MIN = TIME_GRID.END_HOUR * 60;
// 終端ちょうど（24:00）は Date が翌日 00:00 に巻き戻り表示が壊れるため、23:59 を上限にする
const SERIALIZE_MAX_MIN = DAY_END_MIN - 1;

const minutesOfIso = (iso: string): number => {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
};

const hourMinuteToMinutes = (hourMinute: string): number => {
  const [hh, mm] = hourMinute.split(":");
  return Number(hh) * 60 + Number(mm);
};

/** 0:00 起点の経過分から、その日の ISO 文字列（"YYYY-MM-DDTHH:MM:00"）を組み立てる */
const minutesToIso = (dateStr: string, minutes: number): string => {
  const clamped = Math.max(DAY_START_MIN, Math.min(minutes, SERIALIZE_MAX_MIN));
  const hh = Math.floor(clamped / 60)
    .toString()
    .padStart(2, "0");
  const mm = (clamped % 60).toString().padStart(2, "0");
  return `${dateStr}T${hh}:${mm}:00`;
};

/**
 * ドラッグ量（px）から移動後の開始/終了時刻を再計算する。
 * - 開始は SNAP_MINUTES 単位にスナップ、長さ（duration）は維持
 * - ブロック全体がグリッド範囲内（START_HOUR〜END_HOUR）に収まるようクランプ
 */
export const getMovedSchedule = (
  task: CalendarTask,
  deltaY: number,
): { startTime: string | null; endTime: string | null } => {
  if (!task.scheduledStartTime) {
    return { startTime: task.scheduledStartTime, endTime: task.scheduledEndTime };
  }

  const dateStr = task.scheduledStartTime.slice(0, 10);
  const oldStartMin = minutesOfIso(task.scheduledStartTime);
  const oldEndMin = task.scheduledEndTime
    ? minutesOfIso(task.scheduledEndTime)
    : oldStartMin + TIME_GRID.SLOT_MINUTES;
  const durationMin = Math.max(oldEndMin - oldStartMin, TIME_GRID.SLOT_MINUTES);

  const oldTopPx = getTopPxFromStartTime(task.scheduledStartTime);
  const snappedStartMin = hourMinuteToMinutes(snapPxToHourMinute(oldTopPx + deltaY));
  const startMin = Math.min(Math.max(snappedStartMin, DAY_START_MIN), DAY_END_MIN - durationMin);

  return {
    startTime: minutesToIso(dateStr, startMin),
    endTime: task.scheduledEndTime ? minutesToIso(dateStr, startMin + durationMin) : null,
  };
};

/**
 * ドラッグ量（px）からリサイズ後の終了時刻を再計算する。
 * - 終了は SNAP_MINUTES 単位にスナップ
 * - 最小でも開始 + SNAP_MINUTES を保ち、END_HOUR を超えない
 */
export const getResizedEndTime = (task: CalendarTask, deltaY: number): string | null => {
  if (!task.scheduledStartTime || !task.scheduledEndTime) return task.scheduledEndTime;

  const dateStr = task.scheduledEndTime.slice(0, 10);
  const startMin = minutesOfIso(task.scheduledStartTime);
  const oldEndTopPx = getTopPxFromStartTime(task.scheduledEndTime);
  const snappedEndMin = hourMinuteToMinutes(snapPxToHourMinute(oldEndTopPx + deltaY));
  const endMin = Math.min(Math.max(snappedEndMin, startMin + TIME_GRID.SNAP_MINUTES), DAY_END_MIN);

  return minutesToIso(dateStr, endMin);
};
