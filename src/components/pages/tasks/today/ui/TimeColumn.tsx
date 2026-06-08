import { useMemo } from "react";

import { HOUR_HEIGHT_PX, TIME_GRID, TOTAL_HOURS } from "../../shared/constants/time-grid";
import { formatHourMinute, getTopPxFromStartTime, isNowVisible } from "../../shared/lib/time-grid";

type Props = {
  /** 今日が表示範囲に含まれる場合のみ現在時刻マーカーを出す。含まれなければ null */
  now: Date | null;
};

export const TimeColumn = ({ now }: Props) => {
  const hourLabels = useMemo(
    () => Array.from({ length: TOTAL_HOURS }, (_, i) => `${TIME_GRID.START_HOUR + i}:00`),
    [],
  );

  return (
    <div className="bg-card relative">
      {hourLabels.map((label) => (
        <div
          key={label}
          className="text-muted-foreground pt-1 pr-2.5 text-right text-[11px] tabular-nums"
          style={{ height: `${HOUR_HEIGHT_PX}px` }}
        >
          {label}
        </div>
      ))}

      {now && isNowVisible(now) && (
        <span
          className="bg-primary text-primary-foreground absolute right-1 z-20 -translate-y-1/2 rounded px-1 py-0.5 text-[10px] font-bold tabular-nums shadow-sm"
          style={{ top: `${getTopPxFromStartTime(now)}px` }}
        >
          {formatHourMinute(now)}
        </span>
      )}
    </div>
  );
};
