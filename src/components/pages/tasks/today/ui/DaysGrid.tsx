import { useNowMinute } from "../hooks/useNowMinute";

import { DayEventsColumn } from "./DayEventsColumn";
import { TimeColumn } from "./TimeColumn";

import { formatShortDayLabel } from "../../shared/lib/time-grid";

import type { CalendarTask } from "../../shared/types";

type Props = {
  dates: string[];
  todayStr: string;
  scheduledTasks: CalendarTask[];
  onTaskClick: (task: CalendarTask) => void;
  onClickSlot: (dateStr: string, startHourMinute: string) => void;
};

const tasksOfDate = (tasks: CalendarTask[], dateStr: string): CalendarTask[] =>
  tasks.filter((task) => (task.scheduledDate ?? task.scheduledStartTime?.slice(0, 10)) === dateStr);

export const DaysGrid = ({ dates, todayStr, scheduledTasks, onTaskClick, onClickSlot }: Props) => {
  const now = useNowMinute();
  const showDayHeader = dates.length > 1;
  const gridTemplateColumns = `56px repeat(${dates.length}, minmax(0, 1fr))`;

  return (
    <div className="bg-card relative">
      {showDayHeader && (
        <div
          className="border-border bg-card sticky top-0 z-30 grid border-b"
          style={{ gridTemplateColumns }}
        >
          <div />
          {dates.map((dateStr) => (
            <div
              key={dateStr}
              className="border-border text-foreground border-l py-1.5 text-center text-xs font-bold"
            >
              {formatShortDayLabel(dateStr)}
            </div>
          ))}
        </div>
      )}

      <div className="grid" style={{ gridTemplateColumns }}>
        <TimeColumn />
        {dates.map((dateStr) => (
          <DayEventsColumn
            key={dateStr}
            dateStr={dateStr}
            scheduledTasks={tasksOfDate(scheduledTasks, dateStr)}
            now={now}
            showNowLine={dateStr === todayStr}
            onTaskClick={onTaskClick}
            onClickSlot={onClickSlot}
          />
        ))}
      </div>
    </div>
  );
};
