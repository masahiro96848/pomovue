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

const RING_RADIUS = 10;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

// 負荷/容量のミニリングゲージ。満杯に近づくほど埋まり、超過で赤に振り切れる
const LoadRing = ({ load, capacity }: { load: number; capacity: number }) => {
  const isOverloaded = load > capacity;
  const fillRatio = capacity > 0 ? Math.min(load / capacity, 1) : 0;

  return (
    <span className="flex items-center gap-1.5">
      {isOverloaded && <PiWarningBold className="size-3.5 text-red-600" />}
      <span
        className={cn(
          "text-[11px] font-bold tabular-nums",
          isOverloaded ? "text-red-600" : "text-muted-foreground",
        )}
      >
        {load}/{capacity}
      </span>
      <svg width="22" height="22" viewBox="0 0 24 24" className="-rotate-90" aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="3.5"
          className="stroke-muted"
        />
        <circle
          cx="12"
          cy="12"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={`${fillRatio * RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
          className={cn("transition-all", isOverloaded ? "stroke-red-500" : "stroke-primary")}
        />
      </svg>
    </span>
  );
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

  return (
    <div
      ref={setNodeRef}
      data-date={dateStr}
      className={cn(
        "border-border flex min-h-0 flex-col border-r transition-colors last:border-r-0",
        isWeekend && "bg-muted/30",
        isOverloaded && "bg-red-50/40 dark:bg-red-500/5",
        isOver && "bg-primary/5 ring-primary/40 ring-2 ring-inset",
      )}
    >
      <div
        className={cn(
          "border-border flex items-center justify-between border-b px-2 py-1.5",
          isToday && "bg-primary/10",
          isOverloaded && "border-b-red-200 dark:border-b-red-500/30",
        )}
      >
        <div className="flex items-center gap-1">
          <span
            className={cn("text-xs font-bold", isToday ? "text-primary" : "text-muted-foreground")}
          >
            {dayLabel}
          </span>
          <span
            className={cn(
              "text-sm font-bold tabular-nums",
              isToday &&
                "bg-primary text-primary-foreground flex size-5 items-center justify-center rounded-full text-xs",
            )}
          >
            {dayOfMonth}
          </span>
        </div>
        <LoadRing load={load} capacity={capacity} />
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
        {tasks.length === 0 && (
          <p className="text-muted-foreground/50 pt-3 text-center text-[10px] font-medium select-none">
            ここにドロップ
          </p>
        )}
      </div>
    </div>
  );
};
