import { cn } from "@shared/lib/utils";

import type { CalendarTask } from "../../shared/types";

type Props = {
  dateStr: string;
  dayOfMonth: number;
  tasks: CalendarTask[];
  isToday: boolean;
  isCurrentMonth: boolean;
  isWeekend: boolean;
};

const MAX_VISIBLE = 3;

export const DayCell = ({ dayOfMonth, tasks, isToday, isCurrentMonth, isWeekend }: Props) => {
  const visible = tasks.slice(0, MAX_VISIBLE);
  const hiddenCount = tasks.length - visible.length;

  return (
    <div
      className={cn(
        "border-border flex min-h-0 flex-col gap-1 border-r border-b p-1.5 last:border-r-0",
        !isCurrentMonth && "bg-muted/30",
        isWeekend && isCurrentMonth && "bg-muted/10",
      )}
    >
      <div className="flex items-center justify-between">
        <span
          className={cn(
            "text-xs font-semibold tabular-nums",
            isToday &&
              "bg-primary text-primary-foreground flex size-5 items-center justify-center rounded-full",
            !isToday && !isCurrentMonth && "text-muted-foreground/50",
            !isToday && isCurrentMonth && "text-foreground",
          )}
        >
          {dayOfMonth}
        </span>
        {tasks.length > 0 && (
          <span className="text-muted-foreground text-[10px] font-semibold tabular-nums">
            {tasks.length}
          </span>
        )}
      </div>

      <div className="flex min-h-0 flex-col gap-0.5 overflow-hidden">
        {visible.map((task) => (
          <div
            key={task.id}
            title={task.title}
            className={cn(
              "flex items-center gap-1 rounded px-1 py-0.5 text-[10px] leading-tight",
              "bg-muted/60",
              task.status === "done" && "opacity-50",
            )}
          >
            <span
              className="inline-block size-1.5 flex-shrink-0 rounded-full"
              style={{ backgroundColor: task.goal?.color ?? "var(--color-muted-foreground)" }}
            />
            <span
              className={cn(
                "min-w-0 flex-1 truncate font-medium",
                task.status === "done" && "line-through",
              )}
            >
              {task.title}
            </span>
          </div>
        ))}
        {hiddenCount > 0 && (
          <span className="text-muted-foreground px-1 text-[10px] font-medium">
            ほか {hiddenCount} 件
          </span>
        )}
      </div>
    </div>
  );
};
