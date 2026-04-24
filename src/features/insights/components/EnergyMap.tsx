import { cn } from "@lib/utils";

import type { EnergyMapCell } from "../types";

type EnergyMapProps = {
  data: EnergyMapCell[];
};

const DAY_LABELS = ["月", "火", "水", "木", "金", "土", "日"];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // 月曜始まり
const HOURS = Array.from({ length: 15 }, (_, i) => i + 6); // 6:00 〜 20:00

function getIntensity(count: number, maxCount: number): string {
  if (count === 0) return "bg-slate-100";
  const ratio = count / maxCount;
  if (ratio > 0.75) return "bg-red-500";
  if (ratio > 0.5) return "bg-red-400";
  if (ratio > 0.25) return "bg-red-300";
  return "bg-red-200";
}

export function EnergyMap({ data }: EnergyMapProps) {
  const cellMap = new Map<string, number>();
  let maxCount = 0;
  for (const cell of data) {
    const key = `${cell.day}-${cell.hour}`;
    cellMap.set(key, cell.count);
    if (cell.count > maxCount) maxCount = cell.count;
  }

  if (data.length === 0) {
    return <p className="text-muted-foreground py-8 text-center text-sm">データがありません</p>;
  }

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[480px]">
        {/* ヘッダー（時間帯） */}
        <div className="mb-1 flex items-center gap-0.5">
          <div className="w-8 shrink-0" />
          {HOURS.map((hour) => (
            <div
              key={hour}
              className="text-muted-foreground flex-1 text-center text-[10px] tabular-nums"
            >
              {hour}
            </div>
          ))}
        </div>

        {/* 行（曜日） */}
        {DAY_ORDER.map((dayIndex) => (
          <div key={dayIndex} className="mb-0.5 flex items-center gap-0.5">
            <div className="text-muted-foreground w-8 shrink-0 text-right text-xs font-medium">
              {DAY_LABELS[DAY_ORDER.indexOf(dayIndex)]}
            </div>
            {HOURS.map((hour) => {
              const count = cellMap.get(`${dayIndex}-${hour}`) ?? 0;
              return (
                <div
                  key={hour}
                  className={cn(
                    "aspect-square flex-1 rounded-sm transition-colors",
                    getIntensity(count, maxCount),
                  )}
                  title={`${DAY_LABELS[DAY_ORDER.indexOf(dayIndex)]}曜 ${hour}:00 — ${count} ポモドーロ`}
                />
              );
            })}
          </div>
        ))}

        {/* 凡例 */}
        <div className="mt-3 flex items-center justify-end gap-1.5">
          <span className="text-muted-foreground text-[10px]">少</span>
          <div className="size-3 rounded-sm bg-slate-100" />
          <div className="size-3 rounded-sm bg-red-200" />
          <div className="size-3 rounded-sm bg-red-300" />
          <div className="size-3 rounded-sm bg-red-400" />
          <div className="size-3 rounded-sm bg-red-500" />
          <span className="text-muted-foreground text-[10px]">多</span>
        </div>
      </div>
    </div>
  );
}
