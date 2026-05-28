import { SNAP_HEIGHT_PX, TIME_GRID } from "../constants/time-grid";

/** ピクセル offset を SNAP_MINUTES 単位の "HH:MM" にスナップする */
export const snapPxToHourMinute = (offsetY: number): string => {
  const snapIndex = Math.max(0, Math.round(offsetY / SNAP_HEIGHT_PX));
  const totalMinutes = snapIndex * TIME_GRID.SNAP_MINUTES + TIME_GRID.START_HOUR * 60;
  const clamped = Math.min(totalMinutes, TIME_GRID.END_HOUR * 60);
  const hh = Math.floor(clamped / 60)
    .toString()
    .padStart(2, "0");
  const mm = (clamped % 60).toString().padStart(2, "0");
  return `${hh}:${mm}`;
};
