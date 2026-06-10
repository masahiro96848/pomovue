import { useDroppable } from "@dnd-kit/core";
import { PiWarningBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { PlanTaskCard } from "./PlanTaskCard";

import type { PlanDayDropData } from "../shared/dnd";
import type { PlanTask } from "../shared/task";

type Props = {
  dateStr: string;
  dayLabel: string;
  dayOfMonth: number;
  tasks: PlanTask[];
  load: number;
  capacity: number;
  isToday: boolean;
  isWeekend: boolean;
};

export const DayColumn = ({
  dateStr,
  dayLabel,
  dayOfMonth,
  tasks,
  load,
  capacity,
  isToday,
  isWeekend,
}: Props) => {
  const dropData: PlanDayDropData = { kind: "plan-day", dateStr };
  const { setNodeRef, isOver } = useDroppable({ id: `plan-day-${dateStr}`, data: dropData });

  const isOverloaded = load > capacity;
  const fillRatio = capacity > 0 ? Math.min(load / capacity, 1) : 0;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "border-border flex min-h-0 flex-col border-r transition-colors last:border-r-0",
        isWeekend && "bg-muted/30",
        isOver && "bg-primary/5 ring-primary/40 ring-2 ring-inset",
      )}
    >
      <div className="border-border flex items-center justify-between border-b px-2 py-1.5">
        <div className="flex items-baseline gap-1">
          <span
            className={cn("text-xs font-bold", isToday ? "text-primary" : "text-muted-foreground")}
          >
            {dayLabel}
          </span>
          <span className={cn("text-sm font-bold tabular-nums", isToday && "text-primary")}>
            {dayOfMonth}
          </span>
        </div>
        <span
          className={cn(
            "flex items-center gap-0.5 text-[10px] font-semibold tabular-nums",
            isOverloaded ? "text-red-600" : "text-muted-foreground",
          )}
        >
          {isOverloaded && <PiWarningBold className="size-3" />}
          {load}/{capacity}🍅
        </span>
      </div>

      <div className="bg-muted h-1 w-full">
        <div
          className={cn("h-full transition-all", isOverloaded ? "bg-red-500" : "bg-primary")}
          style={{ width: `${fillRatio * 100}%` }}
        />
      </div>

      <div className="flex min-h-24 flex-1 flex-col gap-1 overflow-y-auto p-1.5">
        {tasks.map((task) => (
          <PlanTaskCard
            key={task.id}
            task={task}
            idPrefix={`day-${dateStr}`}
            showDone
            disableDrag={task.isTimeBlocked}
          />
        ))}
      </div>
    </div>
  );
};
