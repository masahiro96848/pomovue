"use client";

import { useDroppable } from "@dnd-kit/core";
import { useMemo } from "react";

import { cn } from "@shared/lib/utils";

import { HOUR_HEIGHT_PX, TOTAL_HOURS } from "../../../constants/time-grid";
import { assignTaskColumns } from "../../../lib/overlap-layout";
import { snapPxToHourMinute } from "../../../lib/snap-time";

import { NowLine } from "./NowLine";
import { TaskBlock } from "./TaskBlock";

import type { KanbanTask } from "@features/tasks/types/kanban";

type Props = {
  dateStr: string;
  scheduledTasks: KanbanTask[];
  now: Date;
  showNowLine: boolean;
  onTaskClick: (task: KanbanTask) => void;
  onClickSlot: (dateStr: string, startHourMinute: string) => void;
};

export type DayDroppableData = {
  kind: "day-column";
  dateStr: string;
};

export const DayEventsColumn = ({
  dateStr,
  scheduledTasks,
  now,
  showNowLine,
  onTaskClick,
  onClickSlot,
}: Props) => {
  const hourBlocks = useMemo(() => Array.from({ length: TOTAL_HOURS }), []);
  const placedTasks = useMemo(() => assignTaskColumns(scheduledTasks), [scheduledTasks]);

  const droppableData: DayDroppableData = { kind: "day-column", dateStr };
  const { setNodeRef, isOver } = useDroppable({
    id: `day-${dateStr}`,
    data: droppableData,
  });

  const handleClick = (event: React.MouseEvent<HTMLDivElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect();
    const y = event.clientY - rect.top;
    onClickSlot(dateStr, snapPxToHourMinute(y));
  };

  return (
    <div
      ref={setNodeRef}
      data-day-id={dateStr}
      className={cn(
        "border-border relative cursor-pointer border-l transition-colors",
        isOver && "bg-primary/5",
      )}
      onClick={handleClick}
      role="presentation"
    >
      {hourBlocks.map((_, index) => (
        <div
          key={index}
          className="border-border/50 hover:bg-primary/5 border-b transition-colors"
          style={{ height: `${HOUR_HEIGHT_PX}px` }}
        />
      ))}

      {placedTasks.map(({ task, col, cols }) => (
        <TaskBlock key={task.id} task={task} col={col} cols={cols} onClick={onTaskClick} />
      ))}

      {showNowLine && <NowLine now={now} />}
    </div>
  );
};
