"use client";

import { formatHourMinute, getTopPxFromStartTime, isNowVisible } from "../../../lib/time-grid";

type Props = {
  now: Date;
};

export const NowLine = ({ now }: Props) => {
  if (!isNowVisible(now)) return null;

  const top = getTopPxFromStartTime(now);

  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-20 border-t-2 border-red-500"
      style={{ top: `${top}px` }}
    >
      <span className="absolute -top-[5px] -left-[5px] block size-2.5 rounded-full bg-red-500" />
      <span className="bg-card absolute -top-2.5 right-2 rounded px-1.5 text-[10px] font-bold text-red-500 tabular-nums">
        {formatHourMinute(now)}
      </span>
    </div>
  );
};
