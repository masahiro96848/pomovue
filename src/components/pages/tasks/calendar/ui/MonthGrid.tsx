import { cn } from "@shared/lib/utils";

import { isSameMonth } from "../shared/month-grid";

import { DayCell } from "./DayCell";

import type { CalendarTask } from "../../shared/types";

type Props = {
  monthAnchor: string;
  gridDates: string[];
  tasksByDate: Record<string, CalendarTask[]>;
  todayStr: string;
  onOpenTask: (task: CalendarTask) => void;
  onOpenDay: (dateStr: string) => void;
};

const WEEKDAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"];

export const MonthGrid = ({
  monthAnchor,
  gridDates,
  tasksByDate,
  todayStr,
  onOpenTask,
  onOpenDay,
}: Props) => {
  return (
    <div className="border-border flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
      <div className="border-border grid grid-cols-7 border-b">
        {WEEKDAY_LABELS.map((label, index) => (
          <div
            key={label}
            className={cn(
              "px-2 py-1.5 text-center text-xs font-bold",
              index === 0 && "text-red-500",
              index === 6 && "text-blue-500",
              index !== 0 && index !== 6 && "text-muted-foreground",
            )}
          >
            {label}
          </div>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6">
        {gridDates.map((dateStr) => {
          const dow = new Date(`${dateStr}T00:00:00`).getDay();
          return (
            <DayCell
              key={dateStr}
              dateStr={dateStr}
              dayOfMonth={Number(dateStr.slice(8, 10))}
              tasks={tasksByDate[dateStr] ?? []}
              isToday={dateStr === todayStr}
              isCurrentMonth={isSameMonth(dateStr, monthAnchor)}
              isWeekend={dow === 0 || dow === 6}
              onOpenTask={onOpenTask}
              onOpenDay={onOpenDay}
            />
          );
        })}
      </div>
    </div>
  );
};
