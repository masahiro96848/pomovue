import { cn } from "@shared/lib/utils";

import { SectionCard } from "./SectionCard";

import type { components } from "@external/api-client/generated/types";

type DayOfWeekStat = components["schemas"]["WeekStats"]["byDayOfWeek"][number];

type DailyPomodoroSectionProps = {
  byDayOfWeek: DayOfWeekStat[];
};

const MIN_BAR_HEIGHT_RATIO = 0.04;

export const DailyPomodoroSection = ({ byDayOfWeek }: DailyPomodoroSectionProps) => {
  const isEmpty = byDayOfWeek.every((d) => d.count === 0);
  const max = Math.max(1, ...byDayOfWeek.map((d) => d.count));

  return (
    <SectionCard title="曜日別ポモドーロ数">
      {isEmpty ? (
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      ) : (
        <div className="flex flex-col gap-3">
          <div
            className="grid h-32 items-end gap-2 sm:h-40"
            style={{ gridTemplateColumns: `repeat(${byDayOfWeek.length}, minmax(0, 1fr))` }}
          >
            {byDayOfWeek.map((d) => {
              const ratio = d.count / max;
              const heightPct = Math.max(MIN_BAR_HEIGHT_RATIO, ratio) * 100;
              return (
                <div
                  key={d.day}
                  className="relative flex h-full flex-col items-center justify-end gap-1"
                  title={`${d.day} — ${d.count} 回`}
                >
                  <span
                    className={cn(
                      "text-sm font-semibold tabular-nums",
                      d.count === 0 ? "text-muted-foreground/40" : "text-foreground",
                    )}
                  >
                    {d.count}
                  </span>
                  <div
                    className={cn(
                      "w-full rounded-md transition-opacity hover:opacity-80",
                      d.count === 0 ? "bg-muted" : "bg-primary",
                    )}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              );
            })}
          </div>

          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${byDayOfWeek.length}, minmax(0, 1fr))` }}
          >
            {byDayOfWeek.map((d) => (
              <span key={d.day} className="text-muted-foreground text-center text-xs font-medium">
                {d.day}
              </span>
            ))}
          </div>
        </div>
      )}
    </SectionCard>
  );
};
