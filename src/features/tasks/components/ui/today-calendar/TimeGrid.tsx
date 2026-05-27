"use client";

import { useNowMinute } from "../../../hooks/useNowMinute";

import { DayEventsColumn } from "./DayEventsColumn";
import { TimeColumn } from "./TimeColumn";

import type { KanbanTask } from "@features/tasks/types/kanban";

type Props = {
  dateStr: string;
  scheduledTasks: KanbanTask[];
  onTaskClick: (task: KanbanTask) => void;
  onClickSlot: (dateStr: string, startHourMinute: string) => void;
  onMoveTask: (taskId: string, dateStr: string, startHourMinute: string) => void;
};

export const TimeGrid = ({
  dateStr,
  scheduledTasks,
  onTaskClick,
  onClickSlot,
  onMoveTask,
}: Props) => {
  const now = useNowMinute();

  return (
    <div className="bg-card relative">
      <div className="grid" style={{ gridTemplateColumns: "56px 1fr" }}>
        <TimeColumn />
        <DayEventsColumn
          dateStr={dateStr}
          scheduledTasks={scheduledTasks}
          now={now}
          showNowLine
          onTaskClick={onTaskClick}
          onClickSlot={onClickSlot}
          onMoveTask={onMoveTask}
        />
      </div>
    </div>
  );
};
