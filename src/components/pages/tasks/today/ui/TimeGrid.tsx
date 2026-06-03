import { useNowMinute } from "../hooks/useNowMinute";

import { DayEventsColumn } from "./DayEventsColumn";
import { TimeColumn } from "./TimeColumn";

import type { CalendarTask } from "../../shared/types";

type Props = {
  dateStr: string;
  scheduledTasks: CalendarTask[];
  onTaskClick: (task: CalendarTask) => void;
  onClickSlot: (dateStr: string, startHourMinute: string) => void;
};

export const TimeGrid = ({ dateStr, scheduledTasks, onTaskClick, onClickSlot }: Props) => {
  const now = useNowMinute();

  return (
    <div className="bg-card relative">
      <div className="grid grid-cols-[56px_1fr]">
        <TimeColumn />
        <DayEventsColumn
          dateStr={dateStr}
          scheduledTasks={scheduledTasks}
          now={now}
          showNowLine
          onTaskClick={onTaskClick}
          onClickSlot={onClickSlot}
        />
      </div>
    </div>
  );
};
