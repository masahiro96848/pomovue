"use client";

import { useMemo } from "react";

import { HOUR_HEIGHT_PX, TIME_GRID, TOTAL_HOURS } from "../../../constants/time-grid";

export const TimeColumn = () => {
  const hourLabels = useMemo(
    () => Array.from({ length: TOTAL_HOURS }, (_, i) => `${TIME_GRID.START_HOUR + i}:00`),
    [],
  );

  return (
    <div className="bg-card">
      {hourLabels.map((label) => (
        <div
          key={label}
          className="text-muted-foreground pt-1 pr-2.5 text-right text-[11px] tabular-nums"
          style={{ height: `${HOUR_HEIGHT_PX}px` }}
        >
          {label}
        </div>
      ))}
    </div>
  );
};
