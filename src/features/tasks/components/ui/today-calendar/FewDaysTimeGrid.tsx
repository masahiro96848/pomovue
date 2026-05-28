"use client";

import { cn } from "@shared/lib/utils";

import { useNowMinute } from "../../../hooks/useNowMinute";
import { formatShortDayLabel } from "../../../lib/time-grid";

import { DayEventsColumn } from "./DayEventsColumn";
import { TimeColumn } from "./TimeColumn";

import type { KanbanTask } from "@features/tasks/types/kanban";

export type CalendarDay = {
  dateStr: string;
  tasks: KanbanTask[];
  isToday: boolean;
};

type Props = {
  days: CalendarDay[];
  onTaskClick: (task: KanbanTask) => void;
  onClickSlot: (dateStr: string, startHourMinute: string) => void;
};

export const FewDaysTimeGrid = ({ days, onTaskClick, onClickSlot }: Props) => {
  const now = useNowMinute();
  const gridTemplate = `56px repeat(${days.length}, minmax(0, 1fr))`;

  return (
    <div className="bg-card relative">
      <div
        className="border-border bg-card sticky top-0 z-30 grid border-b"
        style={{ gridTemplateColumns: gridTemplate }}
      >
        <div />
        {days.map((day) => (
          <div
            key={day.dateStr}
            className={cn(
              "border-border border-l py-2 text-center text-[11px] font-bold sm:text-xs",
              day.isToday ? "text-primary" : "text-muted-foreground",
            )}
          >
            {formatShortDayLabel(day.dateStr)}
            {day.isToday && (
              <span className="ml-1 hidden text-[10px] font-extrabold sm:inline">TODAY</span>
            )}
          </div>
        ))}
      </div>

      <div className="grid" style={{ gridTemplateColumns: gridTemplate }}>
        <TimeColumn />
        {days.map((day) => (
          <DayEventsColumn
            key={day.dateStr}
            dateStr={day.dateStr}
            scheduledTasks={day.tasks}
            now={now}
            showNowLine={day.isToday}
            onTaskClick={onTaskClick}
            onClickSlot={onClickSlot}
          />
        ))}
      </div>
    </div>
  );
};
